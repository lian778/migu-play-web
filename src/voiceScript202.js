// Same deterministic calculation on the page and in the local service. Match IDs,
// account names, free text, platform IDs and messages never cross the voice API.
import { hasStats19 } from './records19.js'
import { commentary202, spokenNumber202 } from './commentary202.js'
import { hours202 } from './hours202.js'
import { statAnswer202, isStatKind202 } from './statQuery202.js'

const exact = (obj, keys) =>
  !!obj &&
  typeof obj === 'object' &&
  !Array.isArray(obj) &&
  Object.keys(obj).length === keys.length &&
  keys.every((k) => Object.hasOwn(obj, k))
const whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max
const measure = (v) => Number.isFinite(v) && Math.abs(v) <= 1000000 && +v.toFixed(2) === v
function safeRow(r) {
  return (
    exact(r, ['kills', 'deaths', 'assists', 'score', 'extra', 'won', 'penta']) &&
    [r.kills, r.deaths, r.assists].every((v) => whole(v, 10000)) &&
    measure(r.score) &&
    measure(r.extra) &&
    typeof r.won === 'boolean' &&
    typeof r.penta === 'boolean'
  )
}

export function voiceScript202(packet) {
  if (!packet || typeof packet.kind !== 'string') return null
  const { id, kind, rows, other } = packet
  if (kind === 'library') {
    if (!exact(packet, ['kind', 'id', 'min', 'total', 'count', 'days', 'games'])) return null
    const { min, total, count, days, games } = packet
    return hours202({ id, min, total, count, days, games })
  }
  if (kind === 'time') {
    if (!exact(packet, ['kind', 'source', 'minutes']) || !whole(packet.minutes, 599999)) return null
    const lead = { session: '这次上机', sample: '按模拟记录算', imported: '按导入的记录算' }
    if (!Object.hasOwn(lead, packet.source) || typeof packet.source !== 'string') return null
    const h = Math.floor(packet.minutes / 60)
    const m = packet.minutes % 60
    const sentence = (n) =>
      lead[packet.source] +
      '，这款你玩了' +
      (!packet.minutes ? '不到一分钟' : (h ? n(h) + '小时' : '') + (m ? n(m) + '分钟' : '')) +
      (h > 1 && packet.source === 'session' ? '。眼睛歇会儿呗。' : '。')
    return { text: sentence(String), speech: sentence(spokenNumber202), tone: 'warm' }
  }
  if (typeof id !== 'string' || !hasStats19(id) || typeof other !== 'boolean') return null
  if (!Array.isArray(rows) || rows.length > 10 || !rows.every(safeRow)) return null
  if (isStatKind202(kind) && exact(packet, ['kind', 'id', 'rows', 'other'])) {
    if (!rows.length) return null
    return (
      statAnswer202(id, rows, kind, other) || {
        text: '这组战绩没法算这个指标。',
        speech: '这组战绩没法算这个指标。',
        tone: 'warm',
        unsupported: true,
      }
    )
  }
  if (
    !['roast', 'coach'].includes(kind) ||
    !exact(packet, ['kind', 'id', 'active', 'rows', 'other']) ||
    !safeRow(packet.active)
  )
    return null
  return commentary202(
    id,
    { ...packet.active, key: 0 },
    rows.map((r, i) => ({ ...r, key: i + 1 })),
    kind,
    other,
  )
}

function pick({ kills, deaths, assists, won, score, extra, penta }) {
  return { kills, deaths, assists, won, score, extra, penta: !!penta }
}

export function packet202(id, context, kind, scope = 'all') {
  const { active, rows, other = false } = context
  const current = active || rows?.[0]
  if (!current || !hasStats19(id)) return null
  if (isStatKind202(kind)) {
    const history = context.post ? [current, ...rows] : rows
    const selected = scope === 'current' ? [current] : history.slice(0, scope === 'all' ? 10 : scope)
    return { id, kind, other, rows: selected.map(pick) }
  }
  return { id, kind, other, active: pick(current), rows: rows.filter((r) => r.key !== current.key).map(pick) }
}

export function line202(packet) {
  const script = voiceScript202(packet)
  return script && { ...script, packet, key: 'live:' + JSON.stringify(packet) }
}
