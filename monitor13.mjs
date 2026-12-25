// Read-only, local monitor. No command, device name or path comes from the HTTP client.
import { cpus, freemem, totalmem, platform, release, arch } from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
const run = promisify(execFile)
const options = { timeout: 5200, maxBuffer: 2 * 1024 * 1024, windowsHide: true }
const line = (v) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, 140)
const unique = (rows) => Array.from(new Set(rows.map(line).filter(Boolean))).slice(0, 8)
const round = (n) => Math.round(n * 10) / 10
const os = platform()
const gb = 2 ** 30
const psExe = join(
  process.env.SystemRoot || 'C:\\Windows',
  'System32',
  'WindowsPowerShell',
  'v1.0',
  'powershell.exe',
)
async function powershell(script) {
  const { stdout } = await run(
    psExe,
    [
      '-NoLogo',
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      '[Console]::OutputEncoding=[Text.Encoding]::UTF8; $ErrorActionPreference="SilentlyContinue"; ' + script,
    ],
    options,
  )
  return JSON.parse(stdout.trim())
}

export function cpuUsage13(start, finish) {
  if (!start.length || start.length !== finish.length) return null
  let idle = 0,
    total = 0
  for (const [i, c] of finish.entries()) {
    for (const k of ['user', 'nice', 'sys', 'idle', 'irq']) {
      const delta = c.times[k] - start[i].times[k]
      if (!Number.isFinite(delta) || delta < 0) return null
      total += delta
      if (k === 'idle') idle += delta
    }
  }
  return total ? round(100 * (1 - idle / total)) : null
}
export function macInventory13(info) {
  const graphics = info.SPDisplaysDataType || []
  const displays = []
  for (const card of graphics)
    for (const d of card.spdisplays_ndrvs || []) {
      if (d.spdisplays_online === 'spdisplays_no') continue
      const pixels = line(d._spdisplays_pixels).match(/(\d+)\s*[x×]\s*(\d+)/)
      const rate = line(d._spdisplays_resolution).match(/@\s*(\d+(?:\.\d+)?)\s*Hz/i)
      displays.push(
        [line(d._name), pixels && pixels[1] + ' × ' + pixels[2], rate && Number(rate[1]) + ' Hz']
          .filter(Boolean)
          .join(' · '),
      )
    }
  return {
    gpu: unique(graphics.map((card) => card.sppci_model || card._name)).join(' / ') || null,
    displays,
    storage: unique((info.SPNVMeDataType || []).flatMap((group) => (group._items || []).map((x) => x._name))),
  }
}
export function windowsInventory13(info) {
  const graphics = info.gpus || []
  const displays = []
  for (const g of graphics) {
    if (g.CurrentHorizontalResolution > 0 && g.CurrentVerticalResolution > 0) {
      displays.push(
        [
          line(g.Name),
          g.CurrentHorizontalResolution + ' × ' + g.CurrentVerticalResolution,
          g.CurrentRefreshRate > 1 && g.CurrentRefreshRate + ' Hz',
        ]
          .filter(Boolean)
          .join(' · '),
      )
    }
  }
  return {
    os: line(info.os) || null,
    board: line(info.board) || null,
    storage: unique(info.storage || []),
    gpu: unique(graphics.map((g) => g.Name)).join(' / ') || null,
    displays,
    driver: unique(graphics.map((g) => g.DriverVersion)).join(' / ') || null,
  }
}
async function inventory() {
  const platform = { darwin: 'macOS', win32: 'Windows', linux: 'Linux' }[os] || os
  const cores = cpus()
  const base = {
    platform,
    cpu: line(cores[0]?.model) || null,
    threads: cores.length,
    arch: arch(),
    memoryGB: round(totalmem() / gb),
    gpu: null,
    os: platform + ' ' + release(),
    displays: [],
    storage: [],
  }
  if (os === 'darwin') {
    const [info, version] = await Promise.all([
      run('/usr/sbin/system_profiler', ['SPDisplaysDataType', 'SPNVMeDataType', '-json'], options)
        .then((r) => macInventory13(JSON.parse(r.stdout)))
        .catch(() => ({})),
      run('/usr/bin/sw_vers', ['-productVersion'], options)
        .then((r) => 'macOS ' + line(r.stdout))
        .catch(() => base.os),
    ])
    return { ...base, ...info, os: version }
  }
  if (os === 'win32') {
    try {
      const info = windowsInventory13(
        await powershell(`
        $a=@{gpus=@(Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion,CurrentHorizontalResolution,CurrentVerticalResolution,CurrentRefreshRate)
          board=(Get-CimInstance Win32_BaseBoard | Select-Object -First 1 -ExpandProperty Product)
          storage=@(Get-CimInstance Win32_DiskDrive | Select-Object -ExpandProperty Model)
          os=(Get-CimInstance Win32_OperatingSystem | ForEach-Object { $_.Caption + " · " + $_.Version }) }
        ConvertTo-Json -Compress -Depth 4 -InputObject $a
      `),
      )
      return { ...base, ...info, os: info.os || base.os }
    } catch {
      /* core OS fields still work without CIM */
    }
  }
  return base
}

// Only accept device-specific channels from LibreHardwareMonitor. No drive, network or process identities.
const units = { Temperature: '°C', Load: '%', Power: 'W', Fan: 'RPM', SmallData: 'MB', Data: 'GB' }
export function sensorSnapshot13(rows) {
  const sensors = []
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r || !Object.hasOwn(units, r.SensorType) || !Number.isFinite(r.Value) || r.Value < 0) continue
    if (
      (r.SensorType === 'Load' && r.Value > 100) ||
      (r.SensorType === 'Temperature' && (r.Value <= 0 || r.Value > 155))
    )
      continue
    const id = line(
      r.Parent ||
        String(r.Identifier || '')
          .split('/')
          .slice(0, 3)
          .join('/'),
    ).toLowerCase()
    const group = /^\/(?:intel|amd)?cpu\/\d+$/.test(id)
      ? 'CPU'
      : /^\/gpu(?:-?(?:amd|intel|nvidia))?\/\d+$/.test(id)
        ? 'GPU'
        : null
    if (!group || !line(r.Name)) continue
    const type = r.SensorType,
      name = line(r.Name)
    if (type === 'Load' && (group === 'CPU' || !/(core|d3d 3d|gpu total|gpu memory)/i.test(name))) continue
    if ((type === 'SmallData' || type === 'Data') && (group !== 'GPU' || !/memory/i.test(name))) continue
    sensors.push({ group, device: id, name, type, value: round(r.Value), unit: units[type] })
  }
  // Never attribute temperature from one GPU to the load of a different adapter.
  const adapter =
    sensors.find((x) => x.group === 'GPU' && x.type === 'Temperature')?.device ||
    sensors.find((x) => x.group === 'GPU')?.device
  const pick = (group, type, match) => {
    const candidates = sensors.filter(
      (s) => s.group === group && s.type === type && (group !== 'GPU' || s.device === adapter),
    )
    return candidates.find((s) => match.test(s.name)) || (type === 'Temperature' ? candidates[0] : null)
  }
  const cpu = pick('CPU', 'Temperature', /package|tctl|tdie|cpu core average/i)
  const gpu = pick('GPU', 'Temperature', /^GPU Core$|GPU Package|GPU Temperature/i)
  const load = pick('GPU', 'Load', /GPU Core|D3D 3D|GPU Total/i)
  return {
    sensors,
    cpuTemp: cpu?.value ?? null,
    cpuSource: cpu?.name ?? null,
    gpuTemp: gpu?.value ?? null,
    gpuSource: gpu?.name ?? null,
    gpu: load?.value ?? null,
    gpuLoadSource: load?.name ?? null,
  }
}
let retryAt = 0
async function optionalSensors() {
  if (os !== 'win32' || Date.now() < retryAt) return sensorSnapshot13([])
  const rows = await powershell(String.raw`
    $r=@(Get-CimInstance -Namespace 'root\LibreHardwareMonitor' -ClassName Sensor -OperationTimeoutSec 2 | Where-Object { $_.Parent -match '^/(gpu|intelcpu|amdcpu|cpu)' } | Select-Object Parent,Name,SensorType,Value)
    ConvertTo-Json -Compress -Depth 3 -InputObject $r
  `).catch(() => [])
  const channels = sensorSnapshot13(rows)
  if (!channels.sensors.length) retryAt = Date.now() + 30000
  return channels
}
let info,
  refreshed = 0,
  previous,
  pending,
  last
async function collect() {
  const now = Date.now()
  const before = previous && now - previous.at < 6500 ? previous.cores : null
  const start = before || cpus()
  const [machine, sensors] = await Promise.all([
    !info || now - refreshed > 60000 ? inventory() : info,
    optionalSensors(),
    before ? null : delay(300),
  ])
  if (info !== machine) {
    info = machine
    refreshed = Date.now()
  }
  const at = Date.now(),
    end = cpus()
  previous = { at, cores: end }
  const free = freemem(),
    total = totalmem()
  last = {
    at,
    machine,
    cpu: cpuUsage13(start, end),
    memory: total > 0 ? round(100 * (1 - free / total)) : null,
    freeGB: Math.round((free / gb) * 100) / 100,
    ...sensors,
  }
  return last
}
export async function readMonitor13() {
  if (last && Date.now() - last.at < 1400) return last
  pending ??= collect().finally(() => {
    pending = null
  })
  return pending
}
