import { targetFrames13 } from './timeline13.js'

// Only a menu rehearsal can call demoReport. Imported timelines never inherit the example channels.
export function profile13(g) {
  if (g.tag === 'MOBA') return 'moba'
  if (['战术竞技', '竞技射击', '动作竞技', '格斗'].includes(g.tag)) return 'fps'
  if (['合作冒险', '休闲益智'].includes(g.tag) && g.cap > 1) return 'party'
  return 'story'
}
export const charts13 = {
  fps: ['帧率', 'FPS', '#66baff'],
  ms: ['帧时间', 'ms', '#70decc'],
  maxMs: ['最长帧', 'ms', '#fbbd78'],
  ping: ['网络延迟', 'ms', '#7edcca'],
  gpu: ['GPU 负载', '%', '#a996ff'],
  cpu: ['CPU 负载', '%', '#66baff'],
  gpuTemp: ['显卡温度', '°C', '#fdb37c'],
  cpuTemp: ['处理器温度', '°C', '#f89c83'],
}
export const focus13 = { fps: 'fps', moba: 'ping', story: 'gpu', party: 'fps' }
export const scenes13 = ['delta', 'val', 'cs2', 'lol', 'dota', 'steam2358720', 'steam1426210']
export function clock13(time) {
  const s = Math.max(0, Math.floor(time))
  return [s >= 3600 ? Math.floor(s / 3600) : null, Math.floor(s / 60) % 60, s % 60]
    .filter((n) => n !== null)
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
export const length13 = (x) => (x.demo ? x.replaySeconds : x.seconds)
export const avg13 = (points, k) =>
  Math.round(points.reduce((sum, p) => sum + p[k] * (p.end - p.t), 0) / (points.at(-1).end - points[0].t))
export function demoReport(g, seconds = 0, end = Date.now()) {
  const mode = profile13(g)
  const baseline =
    { val: 256, cs2: 242, delta: 154, lol: 195, dota: 158 }[g.id] ||
    { fps: 148, party: 90, moba: 175, story: 74 }[mode]
  const salt = g.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0) + (end % 103)
  const points = [],
    slowEvents = []
  const samples = []
  // Seed each example so a given report is repeatable across tab switches.
  let state = salt
  const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  const drops = Array.from({ length: mode === 'fps' ? 4 : 3 }, (_, k) => ({
    at: 9 + 32 * k + Math.floor(random() * 25),
    width: 1 + random() * 3,
    depth: 0.45 + random() * 0.62,
  }))
  let load = 0,
    net = 0
  for (let i = 0; i < 140; i++) {
    load = load * 0.84 + (random() - 0.5) * 0.08
    net = net * 0.74 + (random() - 0.5) * 7
    const wave = load + (random() - 0.5) * (mode === 'party' ? 0.022 : 0.055)
    const drop = drops.reduce((v, x) => v + x.depth * Math.max(0, 1 - Math.abs(i - x.at) / x.width), 0)
    const t = i * 3,
      end = t + 3
    const frames = Math.round(baseline * 3 * (1 + wave - drop * (mode === 'party' ? 0.12 : 0.38)))
    const slow = drops.some((x) => x.at === i) && mode !== 'party',
      maxMs = slow ? 58 + ((salt + i) % 67) : Math.round(4500 / frames)
    const regular = (3000 - maxMs) / (frames - 1)
    const p = {
      t,
      end,
      fps: Math.round(frames / 3),
      ms: Math.round(300000 / frames) / 100,
      maxMs,
      frames,
      slowFrames: Number(slow),
      ping: Math.round(24 + net + random() * 3 + (mode === 'moba' ? drop * 53 : random() * 5)),
      gpu: Math.min(100, Math.round((mode === 'story' ? 91 : 72) + load * 80 + random() * 6 - 10 * drop)),
      cpu: Math.round(46 + wave * 72 + random() * 8 + 22 * drop),
      gpuTemp: Math.round(52 + 20 * (1 - Math.exp(-i / 34)) + wave * 16),
      cpuTemp: Math.round(49 + 14 * (1 - Math.exp(-i / 21)) + wave * 27 + 4 * drop),
    }
    points.push(p)
    if (slow) slowEvents.push({ t, end: t + maxMs / 1000, ms: maxMs, frame: samples.length + 1 })
    samples.push(maxMs, ...Array(frames - 1).fill(regular))
  }
  const tail = samples.sort((a, b) => b - a).slice(0, Math.ceil(samples.length * 0.01))
  return {
    game: g.id,
    source: 'demo',
    demo: true,
    seconds,
    endedAt: end,
    replaySeconds: 420,
    points,
    slowEvents,
    frames: samples.length,
    targetFrames: targetFrames13(samples),
    slowFrames: slowEvents.length,
    low1: Math.round((1000 * tail.length) / tail.reduce((a, b) => a + b)),
    fps: Math.round(samples.length / 420),
    resolution: mode === 'story' ? '1440p' : '1080p',
    quality: mode === 'story' ? '高画质' : '均衡',
    scene: g.modes[0],
  }
}
export function metrics13(r, game) {
  const kind = profile13(game),
    rows = r.points
  const time = ['采样时长', clock13(length13(r)), '']
  const fps = ['平均帧率', r.fps, 'FPS']
  const low = ['1% Low', r.low1, 'FPS']
  if (kind === 'party')
    return [time, ['游玩模式', r.scene, ''], r.demo ? ['组队体验', Math.min(2, game.cap), '人'] : fps]
  if (kind === 'story') return [['画质', r.quality, ''], ['分辨率', r.resolution, ''], fps]
  if (kind === 'moba' && Number.isFinite(rows?.[0]?.ping))
    return [
      ['平均延迟', avg13(rows, 'ping'), 'ms'],
      ['峰值延迟', Math.max(...rows.map((x) => x.ping)), 'ms'],
      low,
    ]
  return [fps, low, r.slowFrames == null ? time : ['慢帧 ≥ 50 ms', r.slowFrames, '帧']]
}
export function imported13(item) {
  const { recordedAt, ...rest } = item
  return { ...rest, endedAt: recordedAt, recordedAt, demo: false, source: 'import' }
}
export function reportTarget13(entry, preference, kind) {
  const hz = Number.parseInt(preference?.[2], 10)
  if (Number.isFinite(hz) && Number.isFinite(entry.targetFrames?.[hz])) return hz
  return kind === 'fps' ? 144 : 60
}

const field = (s) =>
  String(s || '')
    .trim()
    .toLowerCase()
export function relevant13(all, entry) {
  return all
    .filter(
      (x) =>
        x.game === entry.game &&
        x.demo === entry.demo &&
        x.source === entry.source &&
        field(x.process) === field(entry.process) &&
        field(x.metric) === field(entry.metric) &&
        x.resolution === entry.resolution &&
        x.quality === entry.quality &&
        x.scene === entry.scene,
    )
    .sort((a, b) => a.endedAt - b.endedAt)
}

// The preview, recap and history all read one sample. Real imports never take this path.
export function replayFocus16(r, game) {
  if (!r.demo || !r.points?.length) return null
  const type = profile13(game)
  const [key, caption, unit, low] = {
    fps: ['fps', '最低帧率区间', 'FPS', true],
    moba: ['ping', '延迟峰值', 'ms'],
    story: ['gpu', '显卡负载峰值', '%'],
    party: ['ms', '最长平均帧时间', 'ms'],
  }[type]
  const i = r.points.reduce(
    (best, p, i) => ((low ? p[key] < r.points[best][key] : p[key] > r.points[best][key]) ? i : best),
    0,
  )
  const headline = {
    fps: ['慢帧 ≥ 50 ms', r.slowFrames, '帧'],
    moba: ['平均延迟', avg13(r.points, 'ping'), 'ms'],
    story: ['平均 GPU 负载', avg13(r.points, 'gpu'), '%'],
    party: ['慢帧 ≥ 50 ms', r.slowFrames, '帧'],
  }[type]
  return {
    key,
    i,
    caption,
    unit,
    value: r.points[i][key],
    stats: [
      ['平均帧率', r.fps, 'FPS'],
      ['1% Low', r.low1, 'FPS'],
      ['平均帧时间', ((1000 * r.replaySeconds) / r.frames).toFixed(2), 'ms'],
      headline,
    ],
  }
}
