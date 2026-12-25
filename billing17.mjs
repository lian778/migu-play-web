import { mkdirSync, writeFileSync, readFileSync, renameSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { portable17 } from './src/profile17.js'

// Local stand-in for the billing system. Only the service assigns membership and observes seat transitions.
export function createBilling17({ dataDir, clock, check, keyOf }) {
  const dir = join(dataDir, 'billing17')
  const table = join(dir, 'sessions.json')
  const read = (file, d) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : d)
  let index = read(table, {})
  function write(file, obj) {
    mkdirSync(dir, { recursive: true })
    writeFileSync(file + '.tmp', JSON.stringify(obj), { mode: 0o600 })
    renameSync(file + '.tmp', file)
  }
  function bind(next) {
    write(table, next)
    index = next
  }
  function nextSeat(start = 1) {
    const taken = new Set(
      Object.values(index)
        .filter(Boolean)
        .map((v) => v.seat),
    )
    let seat = start
    while (taken.has(seat)) seat++
    return seat
  }
  function membership(key) {
    check(index[key] !== false, 401, '计费上机已结束')
    if (!index[key]) bind({ ...index, [key]: { mid: randomUUID(), seat: nextSeat() } })
    return index[key]
  }
  function leave(key) {
    if (index[key]) bind({ ...index, [key]: false })
  }
  function resume(key, body) {
    if (body?.type !== 'move' || typeof body.next !== 'string') return false
    return index[key] === false && index[keyOf(body.next)]?.movedFrom === key
  }
  function request(key, body) {
    const a = membership(key),
      file = join(dir, a.mid + '.json')
    const current = read(file, { prefs: {}, version: 0, updated: 0 })
    if (current.version === a.appliedThrough) current.prefs.nextImage = null
    if (!body)
      return {
        environment: a.environment || 'base',
        ...current,
        member: 'MG' + a.mid.slice(0, 6).toUpperCase(),
        seat: String(a.seat).padStart(2, '0'),
      }
    check(body.version === current.version, 409, '其他窗口已更新配置，请刷新后再保存')
    if (body.type === 'move') {
      const next = body.next ?? randomUUID()
      check(
        typeof next === 'string' &&
          /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(next) &&
          !Object.hasOwn(index, keyOf(next)),
        409,
        '机位状态已更新，请重试',
      )
      const seat = nextSeat((a.seat % 96) + 1)
      bind({
        ...index,
        [key]: false,
        [keyOf(next)]: {
          mid: a.mid,
          seat,
          movedFrom: key,
          environment: current.prefs.nextImage || 'base',
          appliedThrough: current.version,
        },
      })
      return { next }
    }
    check(body.type === 'update' && body.prefs && typeof body.prefs === 'object', 400, '未提供配置')
    const prefs = portable17(body.prefs)
    const updated = clock(),
      version = current.version + 1
    write(file, { prefs, updated, version })
    return { version, updated }
  }
  return {
    request,
    leave,
    resume,
    member: (key) => membership(key).mid,
    closed: (key) => index[key] === false,
  }
}
