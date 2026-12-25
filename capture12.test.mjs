import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, rm, writeFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { readMachine, readSeatResults, seatFileName } from './machine12.mjs'
import { parseCapture } from './src/capture12.js'

// Artificial inputs are for parser tests only. No fixture is bundled in the game menu.
const repeat = (line, count = 100) => Array(count).fill(line)
const header = 'Application,ProcessID,SwapChainAddress,msBetweenPresents'
const makeCsv = (last) => [header, ...repeat('test.exe,42,0xFF,10'), last].join('\r\n')

test('提交帧率按总用时计算，最慢 1% 按帧数向上取整，保留卡顿', () => {
  const result = parseCapture(makeCsv('test.exe,42,0xFF,110'))
  assert.deepEqual(result, {
    fps: 91,
    low1: 16.7,
    seconds: 1.11,
    frames: 101,
    process: 'test.exe',
    metric: 'msBetweenPresents',
    skipped: 0,
  })
})

test('支持 BOM、带引号路径、区域性 CSV，忽略无效输入，不泄露文件路径', () => {
  const result = parseCapture(
    [
      '\uFEFF"Application";"FrameTime"',
      ...repeat('"C:\\private;path\\one,test.exe";8,5'),
      'a.exe;NA',
      'a.exe;0',
      'a.exe;-2',
      'a.exe;Infinity',
      'a.exe;0x10',
      'a.exe;12;13',
    ].join('\n'),
  )
  assert.equal(result.process, 'one,test.exe')
  assert.equal(result.frames, 100)
  assert.equal(result.fps, 117.6)
  assert.equal(result.low1, 117.6)
  assert.equal(result.skipped, 6)
})

test('选定一条数据列，不用其他指标补空，不接受汇总表或时间戳', () => {
  const result = parseCapture(
    [
      'Application,MsBetweenAppStart,MsBetweenPresents',
      ...repeat('fixture.exe,20,10'),
      'fixture.exe,10,NA',
    ].join('\n'),
  )
  assert.equal(result.metric, 'MsBetweenPresents')
  assert.equal(result.fps, 100)
  assert.equal(result.skipped, 1)
  assert.equal(parseCapture(['Application,MsBetweenAppStart', ...repeat('test.exe,20')].join('\n')).fps, 50)
  assert.throws(() => parseCapture('Application,TimeInMs,AverageFPS\nfoo,200,20'), /帧时间/)
  assert.throws(() => parseCapture('Application,FrameTime,FrameTime\ntest.exe,10,15'), /重复列/)
  assert.throws(() => parseCapture([header, ...repeat('test.exe,1,x,10', 99)].join('\n')), /100/)
})

test('拒绝混进程、同名不同 PID 和多条交换链', () => {
  assert.throws(() => parseCapture(makeCsv('other.exe,42,0xFF,10')), /多个进程/)
  assert.throws(() => parseCapture(makeCsv('test.exe,13,0xFF,10')), /多个进程/)
  assert.throws(() => parseCapture(makeCsv('test.exe,42,0xAF,10')), /交换链/)
})

test('硬件读取只返回必要配置', async () => {
  const info = await readMachine()
  assert.deepEqual(Object.keys(info).sort(), ['cpu', 'gpu', 'memoryGB', 'platform'])
  assert.ok(info.platform && info.memoryGB > 0)
  assert.ok(!info.gpu || typeof info.gpu === 'string')
})

const machine = { cpu: 'Fixture CPU', gpu: 'Fixture GPU', platform: 'Windows', memoryGB: 16 }
const sample = {
  game: 'delta',
  quality: '高',
  scene: '测试场景',
  resolution: '1080p',
  recordedAt: 100000,
  machine,
  ...parseCapture(makeCsv('test.exe,42,0xFF,110')),
}
async function tempFolder(t) {
  const folder = await mkdtemp(join(tmpdir(), 'migu-v12-parser-'))
  t.after(() => rm(folder, { recursive: true, force: true }))
  return folder
}

test('本机读取按硬件、平台和游戏匹配，仅返回有效的最新 24 条', async (t) => {
  const folder = await tempFolder(t)
  const file = join(folder, seatFileName)
  const get = () => readSeatResults(folder, 'delta', machine)
  assert.deepEqual(await get(), [])
  await writeFile(file, '{')
  assert.deepEqual(await get(), [])
  const invalid = [
    null,
    { fps: 123 },
    { low1: 300 },
    { process: 'dwm.exe' },
    { game: 'lol' },
    { metric: 'TimeInSeconds' },
    { machine: { ...machine, memoryGB: 8 } },
    { machine: { ...machine, platform: 'macOS' } },
    { machine: { ...machine, cpu: null } },
    { machine: { ...machine, gpu: 'Other GPU' } },
    { scene: '\0' },
    { quality: ' ' },
    { resolution: '8K' },
    { recordedAt: Date.now() + 1e6 },
  ].map((diff, i) => diff && { ...sample, scene: '错误' + i, ...diff })
  const older = { ...sample, recordedAt: 99990 }
  await writeFile(
    file,
    JSON.stringify({ version: 1, results: [...invalid, { ...sample, untrusted: 'extra' }, older] }),
  )
  assert.deepEqual(await get(), [sample])
  assert.deepEqual(await readSeatResults(folder, 'delta', { ...machine, platform: 'macOS' }), [])
  assert.deepEqual(await readSeatResults(folder, 'delta', { ...machine, cpu: null }), [])
  const others = Array.from({ length: 26 }, (_, index) => ({
    ...sample,
    quality: '测试' + index,
    recordedAt: 100100 + index,
  }))
  await writeFile(file, JSON.stringify({ version: 1, results: others }))
  assert.deepEqual(await get(), others.reverse().slice(0, 24))
})

test('离线校验支持相对路径清单，拒绝重复使用 CSV，未确认或非 Windows 均不写盘', async (t) => {
  const folder = await tempFolder(t)
  const csv = 'fixture.csv'
  const batch = join(folder, 'batch.json')
  const item = { game: 'delta', quality: '高', scene: '测试', resolution: '1080p', csv }
  await writeFile(join(folder, csv), makeCsv('test.exe,42,0xFF,110'))
  await writeFile(batch, JSON.stringify([item]))
  const run = (...args) =>
    spawnSync(process.execPath, ['tools/import-seat12.mjs', '--batch', batch, ...args], {
      encoding: 'utf8',
      env: { ...process.env, MIGU_DATA_DIR: folder },
    })
  assert.equal(run('--check').status, 0)
  assert.equal(run().status, 1)
  if (process.platform !== 'win32') assert.equal(run('--confirm-local').status, 1)
  await writeFile(batch, JSON.stringify([item, { ...item, quality: '低' }]))
  assert.equal(run('--check').status, 1)
  assert.deepEqual((await readdir(folder)).sort(), ['batch.json', csv])
})
