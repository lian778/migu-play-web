import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { parseCapture } from './src/capture12.js'
import { parseTimeline13 } from './src/timeline13.js'
import { recorderArgs13, target13 } from './tools/capture-session13.mjs'

// Synthetic micro-captures for tests only. No results are stored in the menu.
const csv = (times) =>
  [
    'Application,ProcessID,SwapChainAddress,MsBetweenPresents',
    ...times.map((ms) => 'test.exe,42,0xff,' + ms),
  ].join('\n')
const repeat = (n = 100, ms = 10) => Array(n).fill(ms)
test('保留原解析结果，时序按有效帧先后排列且跳过空帧', () => {
  const text = csv([...repeat(), 0, 'NA', 90, 10, 50, 2])
  const { points, slowFrames, slowEvents, slowThresholdMs, targetFrames, ...stats } = parseTimeline13(text)
  assert.deepEqual(stats, parseCapture(text))
  assert.equal(points.length, 104)
  assert.equal(targetFrames[60], 102)
  assert.equal(targetFrames[240], 1)
  assert.equal(slowThresholdMs, 50)
  assert.equal(points[0].t, 0)
  assert.deepEqual(points[100], { t: 1, end: 1.09, ms: 90, maxMs: 90, frames: 1, fps: 11.1, slowFrames: 1 })
  assert.equal(slowFrames, 2)
  assert.deepEqual(slowEvents, [
    { t: 1, end: 1.09, ms: 90, frame: 101 },
    { t: 1.1, end: 1.15, ms: 50, frame: 103 },
  ])
})
test('按时间降采样，长帧只记录一次，帧数、总用时、最慢帧守恒', () => {
  const data = parseTimeline13(csv([...repeat(9000), 15000, ...repeat(7000, 20)]))
  const points = data.points
  assert(points.length <= 360 && points.length > 300)
  assert.equal(points[0].t, 0)
  assert.equal(points.at(-1).end, 245)
  assert.equal(
    points.reduce((sum, x) => sum + x.frames, 0),
    16001,
  )
  assert.equal(
    points.reduce((sum, x) => sum + x.slowFrames, 0),
    1,
  )
  assert.equal(Math.max(...points.map((x) => x.maxMs)), 15000)
  assert.equal(data.slowEvents[0].t, 90)
  for (let i = 1; i < points.length; i++) assert.equal(points[i].t, points[i - 1].end)
  for (const p of points) assert.equal(p.fps, Number((p.frames / (p.end - p.t)).toFixed(1)))
})
test('最慢十二帧按时间排序，同值优先保留较早记录', () => {
  const { slowFrames, slowEvents } = parseTimeline13(csv([...repeat(60, 50), 55, ...repeat(60, 60), 99]))
  assert.equal(slowFrames, 122)
  assert.equal(slowEvents.length, 12)
  assert.equal(slowEvents[0].frame, 62)
  assert.equal(slowEvents[10].frame, 72)
  assert.equal(slowEvents[11].ms, 99)
})
test('未通过 V12 单进程、单交换链和样本数校验时不生成曲线', () => {
  assert.throws(() => parseTimeline13(csv(repeat(99))), /100/)
  assert.throws(() => parseTimeline13(csv(repeat()).replace('0xff', '0x00')), /交换链/)
  assert.throws(() => parseTimeline13(csv(repeat()).replace('42', '2')), /进程/)
})
test('录制选项仅限数字 PID，唯一 ETW 会话，进程退出或到时结束，不提权', () => {
  for (const v of ['0', '1;echo', '4294967296', '-1', '+2', '1.5']) assert.throws(() => target13(v), /PID/)
  for (const v of ['0', '14401', '-1', '1.2']) assert.throws(() => target13('1', v), /秒/)
  const file = 'C:\\Bench Folder\\frames.csv'
  const args = recorderArgs13(target13('1234'), file)
  assert.deepEqual(args.slice(0, 6), [
    '--process_id',
    '1234',
    '--terminate_on_proc_exit',
    '--timed',
    '3600',
    '--terminate_after_timed',
  ])
  assert.equal(args[6], '--session_name')
  assert.notEqual(args[7], recorderArgs13(target13('1234'), file)[7])
  assert.deepEqual(args.slice(8), [
    '--v1_metrics',
    '--no_track_input',
    '--no_console_stats',
    '--output_file',
    file,
  ])
})
test('本机允许查帮助，其他平台拒绝录制', () => {
  const run = (...args) =>
    spawnSync(process.execPath, ['tools/capture-session13.mjs', ...args], { encoding: 'utf8' })
  const help = run('--help')
  assert.equal(help.status, 0)
  assert.match(help.stdout, /--pid/)
  if (process.platform !== 'win32') assert.match(run('--pid', '1').stderr, /仅限 Windows/)
})

test('目标帧率按原始逐帧计算，分段均值不会掩盖慢帧', () => {
  const r = parseTimeline13(csv([...repeat(600, 4), ...repeat(600, 8), ...repeat(300, 18)]))
  assert.ok(r.points.length <= 360)
  assert.equal(r.targetFrames[60], 1200)
  assert.equal(r.targetFrames[144], 600)
  assert.equal(r.targetFrames[240], 600)
  assert.equal(r.targetFrames[360], 0)
})
