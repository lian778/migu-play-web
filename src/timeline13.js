import { parseCaptureSeries } from './capture12.js'

// The chart follows valid frame intervals. Loading screens, pauses and menus are not inferred.
// A long frame stays intact. Its midpoint chooses the bucket so no fake frames fill empty periods.
const maxPoints = 360
const maxEvents = 12
const slowThresholdMs = 50
const seconds = (ms) => Number((ms / 1000).toFixed(6))

// Count raw frames before compression. Time-bucket averages can hide short spikes.
export function targetFrames13(intervals) {
  const result = {}
  for (const hz of [60, 90, 120, 144, 165, 180, 240, 360]) {
    const limit = 1000 / hz
    let count = 0
    for (const ms of intervals) if (ms <= limit) count++
    result[hz] = count
  }
  return result
}

export function parseTimeline13(text) {
  const { stats, times, total } = parseCaptureSeries(text)
  const points = []
  const slowEvents = []
  let slowFrames = 0
  let elapsed = 0
  let bucket = -1
  let span

  function flush() {
    if (!span) return
    const fps = (1000 * span.frames) / span.duration
    if (!Number.isFinite(fps)) throw new Error('帧时间超出范围，请检查 CSV 的毫秒单位。')
    points.push({
      t: seconds(span.start),
      end: seconds(elapsed),
      fps: Number(fps.toFixed(1)),
      ms: Number((span.duration / span.frames).toFixed(3)),
      maxMs: span.maxMs,
      frames: span.frames,
      slowFrames: span.slowFrames,
    })
  }

  for (let i = 0; i < times.length; i++) {
    const ms = times[i]
    const index =
      times.length <= maxPoints
        ? i
        : Math.min(maxPoints - 1, Math.floor(((elapsed + ms / 2) / total) * maxPoints))
    if (index !== bucket) {
      flush()
      bucket = index
      span = { start: elapsed, duration: 0, frames: 0, maxMs: 0, slowFrames: 0 }
    }
    span.duration += ms
    span.frames++
    span.maxMs = Math.max(span.maxMs, ms)
    if (ms >= slowThresholdMs) {
      slowFrames++
      span.slowFrames++
      if (slowEvents.length < maxEvents || ms > slowEvents.at(-1).ms) {
        const item = { t: seconds(elapsed), end: seconds(elapsed + ms), ms, frame: i + 1 }
        const pos = slowEvents.findIndex((event) => event.ms < ms)
        if (pos < 0) slowEvents.push(item)
        else slowEvents.splice(pos, 0, item)
        if (slowEvents.length > maxEvents) slowEvents.pop()
      }
    }
    elapsed += ms
  }
  flush()
  slowEvents.sort((a, b) => a.frame - b.frame)
  return { ...stats, points, slowFrames, slowThresholdMs, slowEvents, targetFrames: targetFrames13(times) }
}
