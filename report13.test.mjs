import { test } from 'node:test'
import assert from 'node:assert/strict'
import { games, catalog } from './src/data.js'
import { parseTimeline13 } from './src/timeline13.js'
import {
  profile13,
  demoReport,
  metrics13,
  relevant13,
  reportTarget13,
  length13,
  imported13,
  scenes13,
  clock13,
} from './src/reportData13.js'

test('四类会话的摘要各有侧重', () => {
  for (const [game, kind, title] of [
    ['delta', 'fps', '平均帧率'],
    ['lol', 'moba', '平均延迟'],
    ['steam2358720', 'story', '画质'],
    ['steam1426210', 'party', '采样时长'],
  ]) {
    const g = games[game]
    assert.equal(profile13(g), kind)
    const s = demoReport(g, 9, 234)
    assert.equal(metrics13(s, g)[0][0], title)
    assert.equal(length13(s), 420)
    assert.equal(s.seconds, 9)
    assert.equal(s.demo, true)
    assert.equal(s.source, 'demo')
  }
  assert.equal(new Set(catalog.map(profile13)).size, 4)
})
test('回放分段覆盖一致，慢帧可定位', () => {
  for (const id of scenes13) {
    const r = demoReport(games[id], 24, 345)
    assert.equal(r.points.at(-1).end, length13(r))
    assert.equal(
      r.points.reduce((v, x) => v + x.frames, 0),
      r.frames,
    )
    for (const p of r.points) assert([p.gpu, p.cpu].every((v) => v >= 0 && v <= 100))
    for (const e of r.slowEvents)
      assert(r.points.some((x) => x.t <= e.t && x.end >= e.end && x.maxMs === e.ms))
  }
})
test('原始 CSV 没有温度、网络或游戏账号信息，绝不补全', () => {
  const stats = parseTimeline13(
    ['Application,MsBetweenPresents', ...Array(200).fill('fixture.exe,10')].join('\n'),
  )
  const r = imported13({ ...stats, game: 'lol', recordedAt: 560 })
  assert.equal(r.source, 'import')
  assert.equal(r.endedAt, 560)
  assert.equal(r.demo, false)
  assert.equal(length13(r), 2)
  assert.equal(r.fps, 100)
  assert.equal(metrics13(r, games.lol)[0][0], '平均帧率')
  for (const p of r.points) for (const k of ['ping', 'cpu', 'gpu', 'gpuTemp']) assert(!Object.hasOwn(p, k))
})
test('趋势按游戏、来源、场景、画质和分辨率分组', () => {
  const x = { demo: false, game: 'delta', scene: '场景', resolution: '1080p', quality: '低', endedAt: 2 }
  const older = { ...x, endedAt: 1 }
  const all = [
    x,
    older,
    ...Object.entries({ game: 'val', demo: true, scene: '夜景', resolution: '1440p', quality: '高' }).map(
      ([k, v]) => ({ ...x, [k]: v }),
    ),
  ]
  assert.deepEqual(relevant13(all, x), [older, x])
  assert.equal(clock13(3601), '01:00:01')
})

test('退游曲线优先采用已保存且该报告支持的目标帧率', () => {
  const run = { targetFrames: { 60: 180, 144: 40, 240: 0 } }
  assert.equal(reportTarget13(run, ['1440p', '性能', '240 FPS'], 'fps'), 240)
  assert.equal(reportTarget13(run, ['1440p', '性能', '165 FPS'], 'fps'), 144)
  assert.equal(reportTarget13(run, undefined, 'story'), 60)
  assert.equal(reportTarget13(run, ['1080p', '均衡', '144 FPS'], 'moba'), 144)
})
test('帧率趋势只比较同来源、同进程、同字段的报告，忽略大小写', () => {
  const x = {
    game: 'delta',
    scene: '场景',
    resolution: '1080p',
    quality: '低',
    demo: false,
    source: 'import',
    process: 'Game.exe',
    metric: 'MsBetweenPresents',
    endedAt: 2,
  }
  const older = { ...x, process: 'game.EXE', metric: 'msbetweenpresents', endedAt: 1 }
  const all = [
    x,
    older,
    { ...x, metric: 'FrameTime' },
    { ...x, process: 'launcher.exe' },
    { ...x, source: 'demo' },
  ]
  assert.deepEqual(relevant13(all, x), [older, x])
})

import { replayFocus16 } from './src/reportData13.js'
test('V16 同一份回放驱动四类摘要，帧时间按总时长与帧数计算，导入记录不生成演示数据', () => {
  for (const [id, channel] of [
    ['delta', 'fps'],
    ['lol', 'ping'],
    ['steam1091500', 'gpu'],
    ['steam1426210', 'ms'],
  ]) {
    const g = games[id]
    const r = demoReport(g, 18, 200)
    const focus = replayFocus16(r, g)
    assert.equal(focus.key, channel)
    assert.equal(focus.value, r.points[focus.i][channel])
    assert.equal(focus.stats[2][1], (420000 / r.frames).toFixed(2))
    assert.equal(replayFocus16({ ...r, demo: false }, g), null)
  }
})
