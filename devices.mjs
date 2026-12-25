import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
const run = promisify(execFile)
const options = { timeout: 4500, maxBuffer: 4 * 1024 * 1024, windowsHide: true }
export function macDevices(output) {
  const rows = []
  for (const block of output.split(/^\+-o /m)) {
    const info = Object.fromEntries(
      Array.from(block.matchAll(/^\s*"(PrimaryUsage|PrimaryUsagePage|Product)" = "?([^"\n]+)"?$/gm), (m) => [
        m[1],
        m[2],
      ]),
    )
    if (info.PrimaryUsagePage !== '1' || !['2', '6'].includes(info.PrimaryUsage)) continue
    rows.push({ keyboard: info.PrimaryUsage === '6', name: info.Product })
  }
  return rows
}
// No command arguments originate from an HTTP request. Only system-reported product names are returned.
export async function readDevices() {
  try {
    let rows = []
    if (process.platform === 'darwin') {
      const { stdout } = await run(
        '/usr/sbin/ioreg',
        ['-r', '-c', 'IOHIDDevice', '-l', '-w0', '-d1'],
        options,
      )
      rows = macDevices(stdout)
    } else if (process.platform === 'win32') {
      const cmd =
        '[Console]::OutputEncoding=[Text.Encoding]::UTF8; $r=@(); Get-CimInstance -ClassName Win32_Keyboard | ForEach-Object { $r+=@{keyboard=$true;name=$_.Name} }; Get-CimInstance -ClassName Win32_PointingDevice | ForEach-Object { $r+=@{keyboard=$false;name=$_.Name} }; ConvertTo-Json -InputObject $r -Compress'
      const { stdout } = await run(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-Command', cmd],
        options,
      )
      rows = JSON.parse(stdout)
    }
    const devices = rows.map((row) => ({
      type: row.keyboard ? '键盘' : '鼠标或触控板',
      name: String(row.name || '通用设备').slice(0, 72),
    }))
    return {
      devices: devices.filter(
        (d, i) => devices.findIndex((x) => x.type === d.type && x.name === d.name) === i,
      ),
    }
  } catch {
    return { devices: [] }
  }
}
