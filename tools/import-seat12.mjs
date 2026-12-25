// Local, operator-initiated offline ingest. No game, recorder, web service or shell is launched.
import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import { dirname, extname, join, resolve } from 'node:path'
import { lstat, mkdir, open, readFile, rename, unlink } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { parseCapture } from '../src/capture12.js'
import {
  checkCaptureFields,
  checkSeatResult,
  latestSeatResults,
  loadSeatFile,
  readMachine,
  seatFileName,
} from '../machine12.mjs'

const usage = `单次导入
  node tools/import-seat12.mjs --game delta --resolution 1080p --quality 高 --scene 烽火地带 --csv "D:\\Bench\\delta.csv" --confirm-local
批量导入
  node tools/import-seat12.mjs --batch "D:\\Bench\\captures.json" --confirm-local
请先用 --check 代替 --confirm-local 检查每段数据。--confirm-local 表示已核实所有 CSV 均为本机当前硬件录制，进程、游戏、分辨率、画质和场景对应。仅允许在录制的 Windows 机位写入。`
const fields = ['game', 'resolution', 'quality', 'scene', 'csv']
const options = {
  ...Object.fromEntries([...fields, 'batch'].map((field) => [field, { type: 'string' }])),
  'confirm-local': { type: 'boolean' },
  check: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
}
const maxRecordsBytes = 8 * 1024 * 1024

async function localFile(base, path, extension, maxBytes) {
  if (typeof path !== 'string' || !path.trim() || extname(path).toLowerCase() !== extension)
    throw new Error('请选择本地 ' + extension + ' 文件。')
  const file = resolve(base, path)
  if (/^[\\/]{2}/.test(file) || /[\x00-\x1f]/.test(path)) throw new Error('请使用本地文件路径。')
  const info = await lstat(file)
  if (!info.isFile() || info.size <= 0 || info.size > maxBytes)
    throw new Error('请使用有效的本地普通文件，单份 CSV 不超过 32 MB，清单不超过 256 KB。')
  const text = await readFile(file, 'utf8')
  if (text.includes('\uFFFD')) throw new Error('请用 UTF-8 编码保存清单及 CSV。')
  return { file, text, recordedAt: Math.trunc(info.mtimeMs) }
}

async function store(dataDir, additions) {
  await mkdir(dataDir, { recursive: true, mode: 0o700 })
  const output = join(dataDir, seatFileName)
  const temp = output + '.tmp'
  // Acquire before reading, so two CLI runs cannot overwrite each other's changes.
  const lock = await open(temp, 'wx', 0o600)
  try {
    const previous = await loadSeatFile(dataDir)
    for (const row of previous) checkSeatResult(row)
    const results = latestSeatResults([...previous, ...additions])
    const json = JSON.stringify({ version: 1, results })
    if (Buffer.byteLength(json) > maxRecordsBytes) throw new Error('机位记录超过 8 MB，请先归档旧记录。')
    await lock.writeFile(json, 'utf8')
    await lock.sync()
    await lock.close()
    await rename(temp, output)
    const saved = additions.filter((row) => results.includes(row)).length
    console.log('已写入 ' + saved + ' 条，跳过旧记录或重复条件 ' + (additions.length - saved) + ' 条。')
  } catch (e) {
    await lock.close().catch(() => {})
    await unlink(temp).catch(() => {})
    throw e
  }
}

async function main() {
  const { values: args } = parseArgs({ options, strict: true, allowPositionals: false })
  if (args.help) return console.log(usage)
  if (!!args.check === !!args['confirm-local'])
    throw new Error('请选择 --check 或 --confirm-local。\n' + usage)
  let base = process.cwd()
  let items = [args]
  if (args.batch !== undefined) {
    if (fields.some((k) => args[k] !== undefined))
      throw new Error('使用清单时，游戏、画质等参数需写在清单内。')
    const manifest = await localFile(base, args.batch, '.json', 256 * 1024)
    base = dirname(manifest.file)
    items = JSON.parse(manifest.text.replace(/^\uFEFF/, ''))
    if (!Array.isArray(items) || !items.length || items.length > 64)
      throw new Error('批量清单需包含 1 至 64 条记录。')
  }
  if (!args.check && process.platform !== 'win32')
    throw new Error('仅可在录制此 CSV 的 Windows 机位导入。其他系统可用 --check 校验文件。')
  const machine = args.check ? null : await readMachine()
  const additions = []
  const seen = new Set()
  for (const [index, item] of items.entries()) {
    try {
      if (fields.some((k) => typeof item?.[k] !== 'string' || !item[k].trim()))
        throw new Error('请填写 game、resolution、quality、scene、csv 五项。')
      const { game, resolution, quality, scene, csv } = item
      const { text, recordedAt } = await localFile(base, csv, '.csv', 32 * 1024 * 1024)
      const hash = createHash('sha256').update(text).digest('hex')
      if (seen.has(hash)) throw new Error('同一份 CSV 重复使用，请为每项设置独立录制。')
      seen.add(hash)
      const row = { game, resolution, quality, scene, recordedAt, machine, ...parseCapture(text) }
      if (args.check) checkCaptureFields(row)
      else checkSeatResult(row)
      additions.push(row)
      console.log(
        [
          game,
          resolution,
          quality,
          scene,
          row.process,
          row.metric,
          row.frames + ' 帧',
          row.seconds + ' 秒',
          '均值 ' + row.fps + ' FPS',
          '慢 1% ' + row.low1 + ' FPS',
          '忽略 ' + row.skipped + ' 行',
        ].join(' · '),
      )
    } catch (e) {
      throw new Error('第 ' + (index + 1) + ' 项，' + e.message)
    }
  }
  if (args.check) return console.log('校验通过。仅校验文件与字段，未写入机位数据。')
  const folder = process.env.MIGU_DATA_DIR || fileURLToPath(new URL('../.data/', import.meta.url))
  await store(resolve(folder), additions)
}
main().catch((e) => {
  const message = e.code === 'EEXIST' ? '有导入任务在进行，或上次写入意外中断，请核对临时文件。' : e.message
  console.error('未导入。' + message.replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? '\n' : ' ')))
  process.exitCode = 1
})
