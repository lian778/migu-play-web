// Manual Windows pilot. Requires a separately installed PresentMon console binary.
// https://github.com/GameTechDev/PresentMon/blob/v2.3.1/README-ConsoleApplication.md#command-line-options
import { execFileSync, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { lstat, mkdtemp, readFile } from 'node:fs/promises'
import { join, resolve, win32 } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { parseTimeline13 } from '../src/timeline13.js'

const help = String.raw`Windows 退游采集验证 · 先运行游戏，在任务管理器「详细信息」中核对游戏主进程 PID。
node tools/capture-session13.mjs --presentmon "D:\Tools\PresentMon-2.3.1-x64.exe" --pid 1234 --out "D:\Bench" [--seconds 3600]
请指定已存在的本地目录。确认后按 PID 采集，退出进程或到时停止。默认上限 3600 秒，可选 1 至 14400 秒。原始 CSV 仅保存在指定目录。`

export function target13(pid, seconds = '3600') {
  if (!/^[1-9]\d{0,9}$/.test(pid) || +pid > 4294967295) throw new Error('请核对游戏 PID。')
  if (!/^[1-9]\d{0,4}$/.test(seconds) || +seconds > 14400)
    throw new Error('采集时长上限须为 1 至 14400 的整数秒。')
  return { pid, seconds }
}

export function recorderArgs13(target, file) {
  const { pid, seconds } = target13(target.pid, target.seconds)
  return [
    '--process_id',
    pid,
    '--terminate_on_proc_exit',
    '--timed',
    seconds,
    '--terminate_after_timed',
    '--session_name',
    'migu-' + randomUUID(),
    '--v1_metrics',
    '--no_track_input',
    '--no_console_stats',
    '--output_file',
    file,
  ]
}

function inspect(pid) {
  target13(pid)
  const exe = join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  const script = [
    "$ErrorActionPreference='Stop'",
    '[Console]::OutputEncoding=[System.Text.Encoding]::UTF8',
    '$p=Get-Process -Id ' + pid,
    '[pscustomobject]@{name=$p.ProcessName; start=$p.StartTime.ToUniversalTime().Ticks.ToString()} | ConvertTo-Json -Compress',
  ].join('; ')
  try {
    const raw = execFileSync(exe, ['-NoProfile', '-NonInteractive', '-Command', script], {
      encoding: 'utf8',
      timeout: 6000,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const { name, start } = JSON.parse(raw.trim())
    if (!name || !start || /[\x00-\x1f]/.test(name)) throw new Error()
    return { name, start }
  } catch {
    throw new Error('未能核对进程及启动时间。请确认游戏仍在运行，且当前账户有读取权限。')
  }
}

async function main() {
  const { values: args } = parseArgs({
    options: {
      presentmon: { type: 'string' },
      pid: { type: 'string' },
      out: { type: 'string' },
      seconds: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (args.help) return console.log(help)
  if (process.platform !== 'win32') throw new Error('仅限 Windows 机位。\n' + help)
  const target = target13(args.pid, args.seconds)
  if (!args.presentmon || !args.out) throw new Error(help)
  const binary = resolve(args.presentmon),
    folder = resolve(args.out)
  if ([binary, folder].some((p) => !/^[A-Za-z]:[\\/]/.test(p) || /[\x00-\x1f:]/.test(p.slice(2))))
    throw new Error('请使用本机磁盘路径。')
  if (
    !/^PresentMon(?:-\d+(?:\.\d+){1,3})?(?:-(?:x64|x86|arm64))?\.exe$/i.test(win32.basename(binary)) ||
    !(await lstat(binary)).isFile()
  )
    throw new Error('请选择已安装的 Intel PresentMon 控制台程序。')
  if (!(await lstat(folder)).isDirectory()) throw new Error('输出目录不可用。')
  const before = inspect(target.pid)
  if (
    /^(?:system|dwm|explorer|steam|steamwebhelper|chrome|msedge|firefox|presentbench|presentmon.*|presenter)$/i.test(
      before.name,
    )
  )
    throw new Error('请改用游戏主进程 PID。')
  console.log(
    '录制进程 ' +
      before.name +
      '.exe · PID ' +
      target.pid +
      ' · 最长 ' +
      target.seconds +
      ' 秒\n采集工具 ' +
      binary +
      '\nCSV 输出目录 ' +
      folder,
  )
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    if (
      (
        await rl.question('请确认这是本机目标游戏和可信工具。输入目标 PID 后按回车开始，直接回车取消。')
      ).trim() !== target.pid
    )
      return console.log('已取消。')
  } finally {
    rl.close()
  }
  const after = inspect(target.pid)
  if (after.start !== before.start || after.name !== before.name) throw new Error('进程已变化，未开始采集。')
  const file = join(await mkdtemp(join(folder, 'migu-')), 'frames.csv')
  console.log('正在采集，游戏退出或达到时间上限后停止。原始文件 ' + file)
  const run = spawnSync(binary, recorderArgs13(target, file), { stdio: 'inherit', shell: false })
  if (run.error) throw run.error
  if (run.status !== 0) throw new Error('PresentMon 未正常结束。请检查工具版本、采集权限和控制台消息。')
  const info = await lstat(file).catch(() => null)
  if (!info?.isFile() || !info.size) throw new Error('未生成有效 CSV。请确认进程仍在提交游戏画面。')
  if (info.size > 32 * 1024 * 1024)
    throw new Error('完整 CSV 已保留，超过菜单单次导入的 32 MB 上限。请使用较短的 --seconds 录制代表性场景。')
  const report = parseTimeline13(await readFile(file, 'utf8'))
  if (report.process.toLowerCase() !== before.name.toLowerCase() + '.exe')
    throw new Error('采样进程名与目标不符，请核对后再使用。')
  console.log(
    report.process +
      ' · 有效采样 ' +
      report.seconds +
      ' 秒 · 平均 ' +
      report.fps +
      ' FPS · 1% Low ' +
      report.low1 +
      ' FPS · ≥50 ms ' +
      report.slowFrames +
      ' 帧',
  )
  console.log('请在菜单中核对游戏、场景和画质后导入 CSV。数据未自动入库。')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
}
