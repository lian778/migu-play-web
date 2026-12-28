import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { score18 as replay } from './src/eventScore18.js'

const day = 86400000,
  offset = 8 * 3600000
const midnightAfter = (now, days) => (Math.floor((now + offset) / day) + days) * day - offset
const supported = ['lol', 'val', 'delta', 'cs2', 'dota', 'pubg', 'apex', 'naraka']
const pentas = ['lol', 'val', 'dota']
const samples = [
  ['lol', 'penta', 1, 1000],
  ['val', 'kills', 20, 500],
  ['delta', 'kd', 2, 800],
]
function seed(now) {
  return samples.map(([game, rule, target, cents]) => ({
    id: randomUUID(),
    version: 1,
    game,
    rule,
    target,
    cents,
    active: true,
    limit: 30,
    board: true,
    start: now,
    end: midnightAfter(now, 7),
    attempts: [],
  }))
}
const inPeriod = (e, now) => e.start <= now && now < e.end
const open = (e, now) => inPeriod(e, now) && e.active

// Resolve exact ties the same way as the original stable sort (first participant first).
const compare = (a, b) => b.score - a.score || a.at - b.at || a.alias - b.alias
const qualifies = (e, r) => !!r && (e.rule !== 'penta' || r.score > 0)
const label = (r) => '玩家 ' + String(r.alias).padStart(2, '0')

// Every change commits a new event object. Reuse its index across player polls.
// Never infer a historical rank from today's leaderboard. Reconstruct missing
// fields on legacy receipts in submission order, then retain them on next write.
const indices = new WeakMap()
function standings(e) {
  if (indices.has(e)) return indices.get(e)
  const best = new Map(),
    winners = new Map(),
    byMember = new Map()
  const atSubmission = (entry) => {
    if (!e.board || !qualifies(e, entry)) return null
    let rank = 1
    for (const other of best.values())
      if (other.account !== entry.account && qualifies(e, other) && compare(other, entry) < 0) rank++
    return rank
  }
  for (const r of e.attempts) {
    const before = best.get(r.account)
    const after = before && before.score >= r.score ? before : r
    if (!Object.hasOwn(r, 'rankAfter')) {
      r.bestBefore = before?.score ?? null
      r.bestAfter = after.score
      r.rankBefore = atSubmission(before)
      r.rankAfter = after === before ? r.rankBefore : atSubmission(after)
    }
    best.set(r.account, after)
    if (r.credit) winners.set(r.account, r)
    if (!byMember.has(r.account)) byMember.set(r.account, [])
    byMember.get(r.account).push(r)
  }
  const ranked = [...best.values()].filter((r) => qualifies(e, r)).sort(compare)
  const places = new Map(ranked.map((r, i) => [r.account, i]))
  const result = { best, winners, byMember, ranked, places }
  indices.set(e, result)
  return result
}
function ownReceipt({ id, score, credit, rankBefore, rankAfter, bestBefore, bestAfter, at }) {
  return { id, score, credit, rankBefore, rankAfter, bestBefore, bestAfter, at }
}

// 本店活动独立于包月合同。演示回执和模拟入账在同一个提交里落盘，正式接入必须改成可信战绩和计费系统的入账回执。
export function createEvents17({ dataDir, clock = Date.now, check }) {
  mkdirSync(dataDir, { recursive: true })
  const path = join(dataDir, 'events17.json')
  let events
  function commit(next) {
    const tmp = path + '.tmp'
    writeFileSync(tmp, JSON.stringify(next), { mode: 0o600 })
    renameSync(tmp, path)
    events = next
  }
  try {
    events = JSON.parse(readFileSync(path, 'utf8'))
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
    commit(seed(clock()))
  }

  return function operate(account, action, ops = false) {
    const now = clock()
    const a = action || {}
    const signedIn = typeof account === 'string' && account.length > 0 && !ops
    const admin = ['configure', 'toggle']
    const awards = []
    let result
    const snapshot = () => {
      const list = []
      for (const e of events) {
        const { attempts, ...fields } = e
        const { best, winners, byMember, ranked, places } = standings(e)
        const mine = signedIn && winners.get(account)
        if (mine)
          awards.push({
            event: e.id,
            game: e.game,
            rule: e.rule,
            target: e.target,
            cents: mine.credit,
            at: mine.at,
            id: mine.id,
          })
        if (!ops && !open(e, now)) continue
        const index = signedIn ? (places.get(account) ?? -1) : -1
        const ahead = e.board && index > 0 ? ranked[index - 1] : null
        const rows = []
        const addRow = (i) => {
          const r = ranked[i]
          rows.push({ rank: i + 1, score: r.score, me: i === index, label: i === index ? '我' : label(r) })
        }
        if (e.board) {
          for (let i = 0; i < Math.min(5, ranked.length); i++) addRow(i)
          if (index >= 5) addRow(index)
        }
        list.push({
          ...fields,
          remaining: e.limit - winners.size,
          paid: winners.size,
          ...(signedIn
            ? {
                myAttempts21: (byMember.get(account) || []).map(ownReceipt),
                ahead21: ahead ? { rank: index, score: ahead.score, label: label(ahead) } : null,
              }
            : {}),
          best: signedIn ? (best.get(account)?.score ?? null) : null,
          earned: !!mine,
          rows,
          count: ranked.length,
          ...(ops ? { receipts: attempts.length, expired: e.end <= now } : {}),
        })
      }
      awards.sort((a, b) => b.at - a.at)
      return { events: list, awards, signedIn, balance: awards.reduce((n, a) => n + a.cents, 0), now, result }
    }
    if (action == null) return snapshot()
    check(!a.store || a.store === 'migu 体验店', 403, '仅支持本店')
    check(admin.includes(a.type) || a.type === 'demoMatch', 400, '未知活动操作')
    check(!!ops === admin.includes(a.type), 403, '仅限对应入口使用')
    // Copy only the changed ledger so unaffected leaderboards stay indexed.
    const original = events.find((e) => e.id === a.id)
    const current = original && structuredClone(original)
    const list = events.map((e) => (e === original ? current : e))
    const available = (game, id) =>
      check(
        !list.some((e) => e.id !== id && e.game === game && open(e, now)),
        409,
        '同款游戏已有活动，请先暂停原活动',
      )
    if (a.type !== 'configure' || a.id) {
      check(!!current, 404, '活动已变更，请刷新')
      check(inPeriod(current, now), 409, '活动已结束')
      check(current.version === a.version, 409, '规则已变更，请重新查看活动')
    }
    if (a.type === 'configure') {
      const { game, rule, target, cents, limit, board, end } = a
      check(!current?.attempts.length, 409, '已有战绩，不能修改规则。请暂停后创建新活动')
      check(supported.includes(game), 400, '请选择支持的游戏')
      check(
        ['penta', 'kills', 'kd'].includes(rule) && (rule !== 'penta' || pentas.includes(game)),
        400,
        '游戏不支持此条件',
      )
      check(typeof board === 'boolean', 400, '请选择是否开启榜单')
      check(
        Number.isInteger(cents) && cents >= 100 && cents <= 100000 && cents % 100 === 0,
        400,
        '网费须为 1 至 1000 的整数元',
      )
      check(Number.isInteger(limit) && limit >= 1 && limit <= 1000, 400, '名额须为 1 至 1000 的整数')
      check(
        Number.isSafeInteger(end) &&
          end > now &&
          end <= midnightAfter(now, 366) &&
          (end + offset) % day === 0,
        400,
        '截止日请选择今天起一年以内',
      )
      check(
        rule === 'penta'
          ? target === 1
          : rule === 'kills'
            ? Number.isInteger(target) && target >= 1 && target <= 100
            : Number.isFinite(target) &&
              target >= 0.1 &&
              target <= 30 &&
              Number(target.toFixed(2)) === target,
        400,
        '达标值不在允许范围内',
      )
      const next = { game, rule, target, cents, limit, board, end }
      if (!current || current.active) available(game, current?.id)
      if (current) Object.assign(current, next, { version: current.version + 1 })
      else list.unshift({ ...next, id: randomUUID(), start: now, active: true, version: 1, attempts: [] })
    } else if (a.type === 'toggle') {
      check(typeof a.active === 'boolean', 400, '请指定活动状态')
      if (a.active) available(current.game, current.id)
      current.active = a.active
      current.version++
    } else {
      check(signedIn, 401, '请先完成计费绑定')
      check(open(current, now), 409, '活动已暂停')
      check(typeof a.match === 'string' && /^[\w-]{8,64}$/.test(a.match), 400, '缺少战绩回执')
      const { kills, deaths, penta } = a
      check(
        [kills, deaths].every((n) => Number.isInteger(n) && n >= 0 && n <= 200) &&
          typeof penta === 'boolean' &&
          (!penta || kills >= 5),
        400,
        '请核对单场战绩',
      )
      const seen = current.attempts.find((r) => r.account === account && r.id === a.match)
      if (seen) {
        check(
          seen.kills === kills && seen.deaths === deaths && seen.penta === penta,
          409,
          '这条回执已提交过其他战绩',
        )
        result = { score: seen.score, duplicate: true, credit: 0 }
        return snapshot()
      }
      check(
        !events.some(
          (e) =>
            e.game === current.game &&
            e.id !== current.id &&
            standings(e)
              .byMember.get(account)
              ?.some((r) => r.id === a.match),
        ),
        409,
        '这场对局已参加同款游戏的其他活动',
      )
      const score = replay(current, a)
      const { best, winners } = standings(original)
      const earned = winners.has(account)
      const full = winners.size >= current.limit
      const credit = score >= current.target && !full && !earned ? current.cents : 0
      const alias = best.get(account)?.alias || best.size + 1
      current.attempts.push({ id: a.match, at: now, account, alias, kills, deaths, penta, score, credit })
      standings(current) // stamp the new receipt before the atomic ledger write
      result = { score, credit, earned, full }
    }
    commit(list)
    return snapshot()
  }
}
