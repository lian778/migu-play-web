// https://github.com/GameTechDev/PresentMon/blob/main/README-ConsoleApplication.md#csv-columns
// https://github.com/GameTechDev/PresentMon/blob/main/README-CaptureApplication.md#metric-and-csv-column-definitions
// A capture uses a single metric throughout. FrameTime in older v2 files corresponds to
// MsBetweenAppStart. Neither CPU nor Present intervals measure display refreshes.
const metrics = ['msbetweenpresents', 'frametime', 'msbetweenappstart']

// PresentMon writes one record per line. Support paths with commas and CSV escaped quotes.
function fields(line, separator) {
  if (!line.includes('"')) return line.split(separator)
  const result = []
  let text = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        text += '"'
        i++
      } else quoted = !quoted
    } else if (char === separator && !quoted) {
      result.push(text)
      text = ''
    } else text += char
  }
  if (quoted) throw new Error('CSV 引号不完整，请重新导出原始逐帧文件。')
  result.push(text)
  return result
}

export function parseCapture(text) {
  return readCapture(text, false)
}

// Only the interactive report needs time order. Keep the existing summary API unchanged.
export function parseCaptureSeries(text) {
  return readCapture(text, true)
}

function readCapture(text, keepOrder) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('请选择有记录的 PresentMon 逐帧 CSV。')
  if (text.includes('\0')) throw new Error('请选择 UTF-8 编码的 PresentMon CSV。')
  const lines = text.trim().split(/\r\n?|\n/)
  const first = lines[0]
  const separator = first.includes('\t') ? '\t' : first.includes(';') ? ';' : ','
  const header = fields(first, separator).map((v) => v.trim())
  const keys = header.map((v) => v.toLowerCase())
  const column = metrics.map((m) => keys.indexOf(m)).find((n) => n >= 0)
  if (column === undefined)
    throw new Error('缺少帧时间列，请选择 PresentMon 逐帧 CSV。汇总文件（-stats.csv）无法计算慢帧。')
  const app = keys.indexOf('application')
  if (app < 0) throw new Error('缺少 Application 列，无法确认游戏进程。')
  const pid = keys.indexOf('processid')
  const chain = keys.indexOf('swapchainaddress')
  for (const index of [column, app, pid, chain]) {
    if (index >= 0 && keys.lastIndexOf(keys[index]) !== index)
      throw new Error('CSV 含重复列，请选择未合并的逐帧文件。')
  }

  const times = []
  let total = 0
  let skipped = 0
  let source
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    const row = fields(line, separator)
    if (row.length !== header.length) {
      skipped++
      continue
    }
    const raw = row[column].trim().replace(',', '.')
    const ms = Number(raw)
    if (!/^\+?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) || !Number.isFinite(ms) || ms <= 0) {
      skipped++
      continue
    }
    const name = row[app].trim()
    const id = row[pid]?.trim()
    const swap = row[chain]?.trim().toLowerCase()
    if (!name || (pid >= 0 && !id) || (chain >= 0 && !swap)) {
      skipped++
      continue
    }
    if (!source) source = { name, id, swap }
    if (name.toLowerCase() !== source.name.toLowerCase() || id !== source.id)
      throw new Error('该文件包含多个进程。请在 PresentMon 中只录制目标游戏，或按进程分开导出。')
    if (swap !== source.swap)
      throw new Error('该文件包含多个交换链。请按 SwapChainAddress 筛选同一条游戏画面记录。')
    times.push(ms)
    total += ms
  }

  const frames = times.length
  if (frames < 100) throw new Error('有效帧少于 100，无法计算最慢 1%。请延长采集时间。')
  // Divide by accumulated frame time, never take the arithmetic mean of per-frame FPS.
  // Slowest 1% uses the longest ceil(N/100) intervals. Preserve all positive stalls.
  const count = Math.ceil(frames / 100)
  const ranked = keepOrder ? times.slice() : times
  ranked.sort((a, b) => b - a)
  const slow = ranked.slice(0, count).reduce((a, b) => a + b, 0)
  const fps = (1000 * frames) / total
  if (!Number.isFinite(fps) || !Number.isFinite(total) || total / 1000 < 0.0005)
    throw new Error('帧时间超出范围，请检查 CSV 的毫秒单位。')
  const stats = {
    fps: Number(fps.toFixed(1)),
    low1: Number(((1000 * count) / slow).toFixed(1)),
    seconds: Number((total / 1000).toFixed(3)),
    frames,
    process: source.name.split(/[\\/]/).at(-1),
    metric: header[column],
    skipped,
  }
  return keepOrder ? { stats, times, total } : stats
}
