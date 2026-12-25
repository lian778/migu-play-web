import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import {
  offers,
  cap,
  openRecord,
  existingBoost,
  highlights,
  linePlans,
  coveredByStore,
  billable,
} from './src/offers.js'

// 商城只处理明确列出的订单。旧版数据原样保留在磁盘，不参与当前履约或结算。
const services = { event: true, boost: true }
const supported = (kind) => typeof kind === 'string' && Object.hasOwn(services, kind)
const active = (row) => supported(row.kind)

// Single-process local rehearsal. No provider calls or real payment routes.
export function market(dir, clock, check) {
  const file = join(dir, 'market.json')
  let db = existsSync(file)
    ? JSON.parse(readFileSync(file, 'utf8'))
    : {
        enabled: { ...services },
        orders: [],
        ledger: [],
        rev: 0,
        plan: linePlans[1],
      }
  const newId = () => randomBytes(5).toString('hex').toUpperCase()
  return (owner, action, ops) => {
    const now = clock(),
      d = structuredClone(db)
    let changed = false
    const require = (condition, text) => check(condition, 409, text)
    function move(o, status) {
      o.status = status
      o.history.push({ status, time: now })
      changed = true
    }
    for (const o of d.orders) {
      if (!active(o)) continue
      if (now >= o.until) {
        if (['joined', 'earned'].includes(o.status)) move(o, 'expired')
        if (o.status === 'paid') move(o, 'returned')
      }
    }
    const count = () =>
      d.orders.filter((o) => o.kind === 'event' && !['expired', 'void'].includes(o.status)).length
    const claimed = () => count() * offers.event.fee
    const receipt = (o) => {
      o.receipt = 'S-' + newId()
      o.until = now + offers[o.kind].minutes * 60000
      move(o, 'done')
    }
    function book(o, sign) {
      const original = sign < 0 ? d.ledger.find((row) => row.order === o.id && row.fee > 0) : null
      const fee = (original?.fee ?? o.fee ?? offers[o.kind].fee) * sign,
        store = (original?.store ?? Math.round(Math.abs(fee) * 0.3)) * sign
      d.ledger.unshift({
        batch: 'B-' + newId(),
        order: o.id,
        receipt: o.receipt,
        kind: o.kind,
        time: now,
        fee,
        store,
        platform: fee - store,
      })
    }
    if (action) {
      const a = action,
        o = d.orders.find((x) => active(x) && x.id === a.id),
        type = a.type
      const checkLine = (game) =>
        require(!existingBoost(
          d.orders.filter((x) => active(x) && x.owner === owner),
          game,
          now,
        ), '这款游戏已有加速服务，请先查看我的服务')
      const enabled = (kind) => require(d.enabled[kind], '该服务已暂停，请稍后重试')
      if (type === 'leave15' && !ops) {
        for (const item of d.orders.filter((x) => active(x) && x.owner === owner)) {
          if (['joined', 'earned'].includes(item.status)) move(item, 'expired')
          if (item.status === 'paid') move(item, 'returned')
        }
      } else if (ops) {
        if (type === 'configure') {
          require((a.field === 'plan' && linePlans.includes(a.value)) ||
            (a.field === 'highlight' && highlights.includes(a.value)), '未知门店套餐')
          if (a.field === 'plan' && a.value === '全部包月')
            require(!d.orders.some(
              (o) => o.kind === 'event' && ['joined', 'earned'].includes(o.status),
            ), '已有预留的加速券，请等玩家兑换或到期后再切换')
          d[a.field] = a.value
          changed = true
        } else if (type === 'toggle') {
          require(supported(a.kind) && typeof a.on === 'boolean', '服务参数有误')
          d.enabled[a.kind] = a.on
          changed = true
        } else {
          require(o, '找不到订单')
          if (type === 'settle') {
            require(o.status === 'done' && billable(o) && o.receipt, '仅可核对已履约且未结算的订单')
            book(o, 1)
            move(o, 'settled')
          } else if (type === 'approve' || type === 'void') {
            require(type === 'approve'
              ? o.status === 'refund'
              : o.kind === 'event' && ['done', 'settled'].includes(o.status), '没有待处理的退款或撤销')
            if (d.ledger.some((x) => x.order === o.id)) book(o, -1)
            move(o, type === 'approve' ? 'returned' : 'void')
            o.until = now
          } else require(false, '经营操作不支持')
        }
      } else if (type === 'start') {
        const spec = supported(a.kind) && offers[a.kind]
        require(spec && spec.games.includes(a.game), '当前游戏暂不支持这项服务')
        enabled(a.kind)
        if (a.kind === 'boost') checkLine(a.game)
        const prior = d.orders.filter((x) => x.owner === owner && x.kind === a.kind)
        require(!prior.some(
          (x) =>
            (openRecord(x, now) &&
              !(x.kind === 'boost' && x.status === 'refund' && x.until <= now && x.game !== a.game)) ||
            a.kind === 'event',
        ), '已有记录，请从我的服务查看')
        if (a.kind === 'event')
          require(!spec.games.every((g) => coveredByStore(d.plan, g)), '本店已包月覆盖所有适用游戏，无需领券')
        if (a.kind === 'event') require(claimed() + spec.fee <= cap, '本期活动名额已满')
        const included = a.kind === 'boost' && coveredByStore(d.plan, a.game)
        if (a.kind === 'boost') require((a.included === true) === included, '门店套餐已更新，请重新选择')
        const item = {
          owner,
          id: 'M-' + newId(),
          kind: a.kind,
          game: a.game,
          price: included ? 0 : spec.price,
          fee: included ? 0 : spec.fee,
          ...(included ? { included: true } : {}),
          created: now,
          until: now + (a.kind === 'event' ? 30 : 10) * 60000,
          history: [],
        }
        if (included) receipt(item)
        else move(item, a.kind === 'event' ? 'joined' : 'paid')
        d.orders.unshift(item)
      } else {
        require(o && o.owner === owner, '未找到本次上机的订单')
        if (type === 'finish') {
          require(o.status === 'joined', '当前没有待完成的挑战')
          move(o, 'earned')
        } else if (type === 'redeem') {
          require(o.status === 'earned' && offers.event.games.includes(a.game), '当前体验券不可用')
          // 停止新报名不撤回已经完成的挑战券。
          checkLine(a.game)
          require(!coveredByStore(d.plan, a.game), '本店已包月，请保留券给其他游戏')
          o.game = a.game
          receipt(o)
        } else if (type === 'fulfil') {
          require(o.status === 'paid', '该订单已变更，请刷新')
          enabled(o.kind)
          require(o.kind !== 'boost' || !coveredByStore(d.plan, o.game), '门店已包月，请先全额退款')
          receipt(o)
        } else if (type === 'refund') {
          require(o.price > 0 && ['paid', 'done', 'settled'].includes(o.status), '订单暂不可退款')
          move(o, o.status === 'paid' ? 'returned' : 'refund')
        } else require(false, '服务操作不支持')
      }
    }
    if (changed) {
      d.rev++
      mkdirSync(dir, { recursive: true })
      writeFileSync(file + '.tmp', JSON.stringify(d), { mode: 0o600 })
      renameSync(file + '.tmp', file)
      db = d
    }
    return {
      now,
      rev: d.rev,
      enabled: Object.fromEntries(Object.keys(services).map((kind) => [kind, !!d.enabled[kind]])),
      highlight: d.highlight || highlights[0],
      plan: d.plan,
      remaining: cap - claimed(),
      orders: d.orders
        .filter((o) => active(o) && (ops || o.owner === owner))
        .map(({ owner, fee, ...rest }) => rest),
      ...(ops ? { ledger: d.ledger.filter(active) } : {}),
    }
  }
}
