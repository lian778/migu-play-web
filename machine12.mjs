import { lstat, readFile } from 'node:fs/promises'
import { games } from './src/data.js'
import { execFile } from 'node:child_process'
import { cpus, totalmem, platform as osPlatform } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const options = { timeout: 4500, maxBuffer: 1024 * 1024, windowsHide: true }
const model = (name) =>
  String(name || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 160) || null

// Only product names leave the probe. Never expose profiler output, device IDs or monitor details.
async function gpuNames(os) {
  if (os === 'darwin') {
    const { stdout } = await run('/usr/sbin/system_profiler', ['SPDisplaysDataType', '-json'], options)
    return JSON.parse(stdout).SPDisplaysDataType.map((gpu) => gpu.sppci_model || gpu._name)
  }
  if (os === 'win32') {
    const exe = join(
      process.env.SystemRoot || 'C:\\Windows',
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe',
    )
    const cmd = [
      '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
      '$names = @(Get-CimInstance -ClassName Win32_VideoController -Property Name | ForEach-Object { $_.Name })',
      'ConvertTo-Json -InputObject $names -Compress',
    ].join('; ')
    const { stdout } = await run(exe, ['-NoProfile', '-NonInteractive', '-Command', cmd], options)
    const names = JSON.parse(stdout.trim())
    return Array.isArray(names) ? names : []
  }
  return []
}

async function inspect() {
  const os = osPlatform()
  const platform = { darwin: 'macOS', win32: 'Windows', linux: 'Linux' }[os] || os
  const cpu = model(cpus()[0]?.model)
  const bytes = totalmem()
  const memoryGB = bytes > 0 ? Number((bytes / 1024 ** 3).toFixed(1)) : null
  // A host can have several adapters. Do not guess which one a particular game uses.
  const names = await gpuNames(os).catch(() => [])
  const gpu = [...new Set(names.map(model).filter(Boolean))].join(' / ') || null
  return { cpu, gpu, memoryGB, platform }
}

// Coalesce concurrent requests during navigation without retaining a hardware inventory.
let pending
export function readMachine() {
  pending ??= inspect().finally(() => {
    pending = null
  })
  return pending
}

// Only locally administered Windows measurements can enter the seat comparison.
// A CSV contains no trusted hardware identity, so provenance also requires the operator's confirmation.
function label(value, max) {
  return (
    typeof value === 'string' &&
    !!value &&
    value.length <= max * 2 &&
    value === value.trim() &&
    !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(value) &&
    [...value].length <= max
  )
}

function machineKey(machine) {
  if (machine?.platform !== 'Windows' || !Number.isFinite(machine.memoryGB) || machine.memoryGB <= 0)
    return null
  const names = [machine.cpu, machine.gpu]
  if (!names.every((name) => label(name, 500) && !/^(unknown|n\/?a|未识别|不可用|浏览器未提供)$/i.test(name)))
    return null
  return JSON.stringify([...names, machine.memoryGB, machine.platform])
}

export function checkSeatResult(row) {
  if (!machineKey(row?.machine)) throw new Error('需要完整的 Windows 机位硬件信息。')
  checkCaptureFields(row)
}

export function checkCaptureFields(row) {
  if (!label(row.game, 40) || !Object.hasOwn(games, row.game) || row.game === 'gta6')
    throw new Error('请使用实际游戏的菜单标识，概念演示不支持导入。')
  if (!['720p', '1080p', '1440p', '2160p'].includes(row.resolution))
    throw new Error('分辨率仅支持 720p、1080p、1440p 或 2160p。')
  if (!label(row.quality, 12) || !label(row.scene, 48))
    throw new Error('请填写原生画质档位（1 至 12 个字）与场景（1 至 48 个字）。')
  if (!Number.isSafeInteger(row.recordedAt) || row.recordedAt <= 0 || row.recordedAt > Date.now())
    throw new Error('原始 CSV 修改时间无效，请核对本机时钟和录制文件。')
  if (
    !label(row.process, 255) ||
    /[\\/:*?"<>|]/.test(row.process) ||
    !/\.exe$/i.test(row.process) ||
    /^(?:dwm|explorer|steam|steamwebhelper|chrome|msedge|firefox|presentbench|presentmon|presenter)\.exe$/i.test(
      row.process,
    )
  )
    throw new Error('未识别到有效的游戏进程，请只采集游戏主程序。')
  if (!label(row.metric, 32) || !/^(?:MsBetweenPresents|FrameTime|MsBetweenAppStart)$/i.test(row.metric))
    throw new Error('无法识别帧时间来源。')
  const { frames, skipped, fps, seconds, low1 } = row
  if (
    !Number.isSafeInteger(frames) ||
    frames < 100 ||
    !Number.isSafeInteger(skipped) ||
    skipped < 0 ||
    ![fps, low1, seconds].every((n) => Number.isFinite(n) && n > 0) ||
    low1 > fps ||
    // parseCapture stores seconds to 3 places and FPS to 1. Their rounding intervals must overlap.
    frames > (seconds + 0.000501) * (fps + 0.050001) ||
    frames < (seconds - 0.000501) * (fps - 0.050001)
  )
    throw new Error('帧率、有效时长和采样帧数不一致。')
}

export const seatFileName = 'seat-benchmarks.json'

export async function loadSeatFile(dataDir) {
  const file = join(dataDir, seatFileName)
  let info
  try {
    info = await lstat(file)
  } catch (e) {
    if (e.code === 'ENOENT') return []
    throw e
  }
  if (!info.isFile() || info.size > 8 * 1024 * 1024) throw new Error('机位记录文件格式或大小异常。')
  const snapshot = JSON.parse(await readFile(file, 'utf8'))
  if (snapshot?.version !== 1 || !Array.isArray(snapshot.results))
    throw new Error('机位记录格式不受支持，请先备份并检查原文件。')
  return snapshot.results
}

export function latestSeatResults(rows) {
  const latest = new Map()
  for (const row of rows) {
    const key = JSON.stringify([machineKey(row.machine), row.game, row.resolution, row.quality, row.scene])
    const previous = latest.get(key)
    if (!previous || previous.recordedAt <= row.recordedAt) latest.set(key, row)
  }
  return Array.from(latest.values()).sort((a, b) => b.recordedAt - a.recordedAt)
}

export async function readSeatResults(dataDir, gameId, machine) {
  const key = machineKey(machine)
  if (!key || !Object.hasOwn(games, gameId)) return []
  // An unreadable file or an individual invalid record must not break the game page.
  const rows = await loadSeatFile(dataDir).catch(() => [])
  const valid = []
  for (const row of rows) {
    if (row?.game !== gameId || machineKey(row.machine) !== key) continue
    try {
      checkSeatResult(row)
    } catch {
      continue
    }
    const {
      game,
      quality,
      resolution,
      scene,
      recordedAt,
      fps,
      low1,
      seconds,
      frames,
      process,
      metric,
      skipped,
    } = row
    const { cpu, gpu, memoryGB, platform } = machine
    valid.push({
      game,
      quality,
      resolution,
      scene,
      recordedAt,
      machine: { cpu, gpu, memoryGB, platform },
      fps,
      low1,
      seconds,
      frames,
      process,
      metric,
      skipped,
    })
  }
  return latestSeatResults(valid).slice(0, 24)
}
