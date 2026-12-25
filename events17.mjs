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
        const paid = attempts.filter((r) => r.credit)
        const mine = signedIn && paid.find((r) => r.account === account)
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
        const best = new Map()
        for (const r of attempts)
          if (!best.has(r.account) || best.get(r.account).score < r.score) best.set(r.account, r)
        const ranked = [...best.values()]
          .filter((r) => e.rule !== 'penta' || r.score > 0)
          .sort((a, b) => b.score - a.score || a.at - b.at)
        const index = ranked.findIndex((r) => signedIn && r.account === account)
        const rows = !e.board
          ? []
          : ranked
              .map((r, i) => ({
                rank: i + 1,
                score: r.score,
                me: i === index,
                label: i === index ? '我' : '玩家 ' + String(r.alias).padStart(2, '0'),
              }))
              .filter((r) => r.rank <= 5 || r.me)
        list.push({
          ...fields,
          remaining: e.limit - paid.length,
          paid: paid.length,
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
    const list = structuredClone(events)
    const current = list.find((e) => e.id === a.id)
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
      const score = replay(current, a)
      const prior = current.attempts.find((r) => r.account === account)
      const paid = current.attempts.filter((r) => r.credit)
      const earned = paid.some((r) => r.account === account)
      const full = paid.length >= current.limit
      const credit = score >= current.target && !full && !earned ? current.cents : 0
      const alias = prior?.alias || new Set(current.attempts.map((r) => r.account)).size + 1
      current.attempts.push({ id: a.match, at: now, account, alias, kills, deaths, penta, score, credit })
      result = { score, credit, earned, full }
    }
    commit(list)
    return snapshot()
  }
}
