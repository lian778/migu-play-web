// 单店演练数据单独落盘，不接收游戏账号、真实单号或收款信息。
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

const min = 60_000,
  day = 1440 * min,
  zone = 480 * min
const store = 'migu 体验店'
const profiles = { lin: '01', chen: '02', new: '03', ning: '04', yu: '05' }
const key = (prefix) => prefix + '-' + randomUUID().slice(0, 12).replace('-', '').toUpperCase()
const tomorrow = (time) => Math.floor((time + zone) / day + 1) * day - zone
const initial = () => ({
  shift: 0,
  sessions: {},
  tickets: {},
  orders: [],
  config: {
    version: 1,
    open: true,
    capacity: 10,
    basis: 'match',
    cost: '本店',
    seats: '全店授权机位',
    start: 0,
    end: 0,
  },
})
const log = (order, time, label) => order.history.push({ time, label })
const used = (db) => db.orders.filter((x) => x.status !== 'void' || x.issuedAt != null).length
const accepting = (c, now) => c.open && (!c.start || c.start <= now) && (!c.end || now < c.end)
const publicOrder = ({ profile, session, ...rest }) => ({ ...rest, player: '访客 · ' + profiles[profile] })
const isOpen = (o) => ['issuing', 'pending'].includes(o.status) || o.review || o.redeemPending || o.ticket
const baseEligible = (o) => (o.basis === 'match' ? !!o.proof : !!o.redemption)
function summarize(rows) {
  const count = (fn) => rows.filter(fn).length
  return {
    joined: rows.length,
    qualified: count((o) => o.proof),
    issued: count((o) => o.coupon),
    redeemed: count((o) => o.redemption),
    void: count((o) => o.status === 'void'),
    review: count(isOpen),
    net: count((o) => baseEligible(o) && o.status !== 'void' && !o.review && !o.ticket),
  }
}

export function createPilot15({ dataDir, clock = Date.now, check }) {
  mkdirSync(dataDir, { recursive: true })
  const file = join(dataDir, 'pilot15.json')
  let db
  try {
    db = JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
    db = initial()
  }
  return function operate(owner, action, ops = false) {
    const a = action || {}
    const type = a.type
    const require = (condition, message) => check(condition, 409, message)
    check(
      typeof owner === 'string' && owner.length > 0 && !Object.hasOwn(Object.prototype, owner),
      401,
      '请重新打开菜单',
    )
    check(a.store === undefined || a.store === store, 403, '仅限本店操作')
    check(!action || typeof type === 'string', 400, '请选择演练操作')
    const staff = [
      'reset',
      'config',
      'toggle',
      'resend',
      'void',
      'resolve',
      'ticket',
      'checkMatch',
      'checkRedeem',
    ]
    if (type && !['advance', 'logout'].includes(type))
      check(!!ops === staff.includes(type), 403, '请使用对应的演练入口')
    const d = type === 'reset' ? initial() : structuredClone(db)
    const c = d.config
    let changed = !!type
    const realTime = clock()
    if (type === 'advance') {
      check(Number.isInteger(a.minutes) && a.minutes > 0 && a.minutes <= 43200, 400, '请选择 1 分钟至 30 天')
      // 玩家只可通过自己刚领到的券模拟次日到店。复查此前的时钟，避免双击或多窗口反复推进。
      if (!ops) {
        const coupon = d.orders.find((o) => o.id === a.id && o.profile === d.sessions[owner])
        check(
          a.minutes === 1440 &&
            coupon?.status === 'issued' &&
            coupon.coupon &&
            realTime + d.shift < coupon.usableAt,
          403,
          '请使用本人尚未生效的机时券演练次日到店',
        )
      }
      d.shift += a.minutes * min
    }
    const now = realTime + d.shift
    for (const row of d.orders) {
      if (row.status === 'joined' && now > row.deadline) {
        row.status = 'pending'
        row.waitedAt = row.deadline
        log(row, now, '报名时限已到，等待对局核查')
        changed = true
      }
      if (row.status === 'issued' && !row.redeemPending && now >= row.expiresAt) {
        row.status = 'expired'
        log(row, now, '机时券过期，保留已核验完局')
        changed = true
      }
    }
    if (type === 'logout') delete d.sessions[owner]
    if (type === 'identify') {
      check(typeof a.identity === 'string' && Object.hasOwn(profiles, a.identity), 400, '请选择演练身份')
      d.sessions[owner] = a.identity
    }
    const identity = ops ? null : d.sessions[owner] || null
    const eligible = identity ? identity !== 'new' : null
    let order = identity ? d.orders.find((o) => o.profile === identity) : null
    const issue = (o) => {
      if (o.coupon) return
      require(o.proof && o.status === 'issuing', '请先查询对局回执')
      const receipt = (d.tickets[o.id] ||= { time: now, id: key('C') })
      o.status = 'issued'
      o.issuedAt = receipt.time
      o.coupon = receipt.id
      o.usableAt = tomorrow(o.issuedAt)
      o.expiresAt = o.usableAt + 7 * day
      log(o, now, '已确认发券 · 本店下次上机 30 分钟')
    }
    const acknowledge = (o) => {
      if (o.redemption) return
      const receipt = d.tickets['use-' + o.id]
      require(o.status === 'issued' && receipt, '未找到抵扣记录')
      o.redemption = receipt.id
      o.redeemedAt = receipt.time
      o.redeemPending = false
      o.status = 'redeemed'
      log(o, now, '计费回执已确认 · 抵扣 30 分钟')
    }
    const cancel = (o, reason) => {
      o.status = 'void'
      o.voidAt = now
      o.reason = reason
      o.review = false
      o.ticket = null
      o.reversal = key('R')
      log(o, now, '已撤销 · ' + reason)
    }
    if (type === 'toggle') {
      check(typeof a.open === 'boolean', 400, '请选择营业状态')
      c.open = a.open
    } else if (type === 'config') {
      check(a.version === c.version, 409, '配置已变化，请刷新后再试')
      check(
        Number.isInteger(a.capacity) && a.capacity >= 1 && a.capacity <= 9999 && a.capacity >= used(d),
        409,
        '总份数不足或小于已承诺份数',
      )
      check(
        ['match', 'coupon'].includes(a.basis) &&
          ['本店', '活动方'].includes(a.cost) &&
          ['全店授权机位', '电竞区授权机位'].includes(a.seats),
        400,
        '请检查适用范围',
      )
      check(
        [a.start, a.end].every((v) => Number.isSafeInteger(v) && v >= 0 && v < 8640000000000000) &&
          (!a.end || a.start < a.end),
        400,
        '请核对活动起止时间',
      )
      Object.assign(c, {
        version: c.version + 1,
        capacity: a.capacity,
        basis: a.basis,
        cost: a.cost,
        seats: a.seats,
        start: a.start,
        end: a.end,
      })
    } else if (type === 'join') {
      require(eligible, '请先核验回归资格')
      if (!order) {
        require(accepting(c, now), '当前暂停新报名')
        require(used(d) < c.capacity, '名额已满，可直接开玩')
        order = {
          id: key('M'),
          profile: identity,
          session: key('S'),
          status: 'joined',
          joinedAt: now,
          deadline: now + 120 * min,
          store,
          version: c.version,
          cost: c.cost,
          basis: c.basis,
          seats: c.seats,
          source: ['发现', '详情', '退游', '首页'].includes(a.source) ? a.source : '游戏菜单',
          history: [],
        }
        log(order, now, '回归资格通过 · 已报名并预留 1 份')
        d.orders.unshift(order)
      }
    } else if (type && !['advance', 'identify', 'logout', 'reset'].includes(type)) {
      const o = ops ? d.orders.find((r) => r.id === a.id) : order
      check(o && o.id === a.id, 404, '未找到对应活动记录')
      if (type === 'wait') {
        if (o.status === 'joined') {
          o.waitedAt = o.endedAt = now
          o.status = 'pending'
          log(o, now, '对局已提交 · 等待厂商回执')
        }
      } else if (type === 'finish') {
        if (!o.proof) {
          require(['pending', 'joined'].includes(o.status), '本单已结束')
          const end = o.endedAt ?? a.endedAt ?? now
          require(Number.isSafeInteger(end) &&
            end >= o.joinedAt &&
            end <= o.deadline &&
            end <= now, '未找到报名后两小时内完成的对局')
          o.endedAt = end
          o.proof = key('G')
          o.qualifiedAt = now
          o.status = 'issuing'
          log(o, now, '厂商回执已确认 · 有效完局 1 次')
          if (a.delay === true) log(o, now, '发券结果未确认，待查原单')
          else issue(o)
        }
      } else if (type === 'resend' || type === 'retry') {
        if (!o.coupon) issue(o)
      } else if (type === 'redeem') {
        require(!o.review && o.status !== 'void', '该券正在核查或已撤销')
        if (!o.redemption) {
          require(o.status === 'issued', '机时券已过期或未到账')
          if (!o.redeemPending) {
            require(now >= o.usableAt && now < o.expiresAt, '本券次日起七天内可用')
            d.tickets['use-' + o.id] = { time: now, id: key('X') }
            if (a.delay === true) {
              o.redeemPending = true
              log(o, now, '抵扣结果未知，请查原单')
            } else acknowledge(o)
          } else acknowledge(o)
        }
      } else if (type === 'checkRedeem') {
        acknowledge(o)
      } else if (type === 'checkMatch') {
        require(o.status === 'pending', '当前无需核查完局')
        if (!o.endedAt && now > o.deadline + day) {
          cancel(o, '模拟查询厂商原单，确认未达标并释放预留')
        } else require(false, '尚无明确结果，保留当前名额')
      } else if (type === 'ticket') {
        if (!o.ticket) {
          o.ticket = key('T')
          log(o, now, '已登记核查工单 · ' + o.ticket)
        }
      } else if (type === 'void') {
        require(!o.redeemPending, '请先查清抵扣结果')
        if (o.status !== 'void' && !o.review) {
          require(!!o.proof, '待确认的对局不能直接撤销')
          if (o.redemption) {
            o.review = true
            log(o, now, '券已用，收到纠错请求，等待人工核查')
          } else cancel(o, '模拟厂商纠错')
        }
      } else if (type === 'resolve') {
        if (o.review && a.reverse === true) cancel(o, '模拟人工复核通过，仅冲正渠道结果，不扣玩家机时')
        else if (o.ticket || o.review) {
          o.ticket = null
          o.review = false
          log(o, now, '模拟核查完成 · 保留原记录')
        }
      } else check(false, 400, '未知活动指令')
    }
    if (changed) {
      writeFileSync(file + '.tmp', JSON.stringify(d), { mode: 0o600 })
      renameSync(file + '.tmp', file)
      db = d
    }
    const common = {
      store,
      now,
      enabled: accepting(c, now),
      capacity: c.capacity,
      remaining: c.capacity - used(d),
      identity,
      eligible,
      order: order ? publicOrder(order) : null,
      seats: c.seats,
    }
    return structuredClone(
      ops
        ? { ...common, config: c, orders: d.orders.map(publicOrder), summary: summarize(d.orders) }
        : common,
    )
  }
}
