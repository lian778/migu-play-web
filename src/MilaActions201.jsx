import { useApp } from './base'
import { games } from './data'
import { perksFor } from './Perks'
import { offers, coveredByStore, existingBoost, openRecord } from './offers'
import { listings } from './providerData'
import { nextSlot18 } from './servicePicks18'
import { clock13 } from './reportData13'
import { ownedGames, providers } from './accountData'
import { historyRows } from './recordSeed'

// Replies are read-only. Each call to action opens an existing destination, never an order.
export function useActions201(id, kind, dismiss) {
  const { pref, commerce, journal, nav, open } = useApp()
  const game = games[id]
  if (!game) return null
  const reply = (intro, detail, cta, run, voice) => ({
    voice,
    intro,
    detail,
    cta,
    action() {
      dismiss()
      if (typeof run === 'string') nav(run)
      else run()
    },
  })
  if (kind === 'pass') {
    const pass = perksFor(commerce, id)
    const state = commerce.pass17
    if (!pass.available && !state.offline && state.revision != null)
      return reply('网吧特权', '本店暂未开通这款游戏的特权。', '查看本店特权', 'perks')
    return reply(
      '网吧特权',
      pass.available
        ? '本店包月 · ' + pass.details.slice(0, 2).join('、') + '，登录即享。'
        : state.offline
          ? '暂时连不上门店，包月状态待确认。'
          : '正在核对本店包月清单。',
      '查看特权',
      () => open('pass17', id),
    )
  }
  if (kind === 'guide') {
    if (id === 'val' || id === 'delta')
      return reply(
        '游戏攻略',
        id === 'val'
          ? '先试试 TenZ 的青色十字，喜欢再复制代码。'
          : '金枪客任务有 3 套低配方案，可直接复制改枪码。',
        id === 'val' ? '试试准星' : '查看改枪码',
        () => open('guide16', { game: id, index: 0 }),
      )
    return reply('游戏攻略', '这款游戏的玩法和攻略在详情页里。', '打开游戏页', 'game/' + id)
  }
  if (kind === 'play' || kind === 'rent') {
    const title = kind === 'play' ? '游戏陪玩' : '游戏租号'
    if (pref.pausedServices?.[kind])
      return reply(title, '本店已暂停接单，已有订单仍可查看。', '查看订单', 'mall/orders')
    const items = listings[kind].filter(
      (item) => item.game === id && nextSlot18(item, pref.partnerOrders || []),
    )
    if (!items.length) return reply(title, '这款游戏暂无可约时段。', '看看其他游戏', 'mall/' + kind)
    const first = items[0]
    const sample = kind === 'play' ? first.type + ' · ' + first.voice : first.voice + ' · ' + first.type
    return reply(
      title,
      first.name + ' · ' + sample + '（演示）',
      '查看' + title.slice(2),
      'mall/' + kind + '/' + id,
    )
  }
  if (kind === 'boost') {
    const spec = offers.boost
    const title = '游戏加速'
    if (!spec.games.includes(id))
      return reply(
        title,
        '目前支持 ' + spec.games.map((k) => games[k].name).join('、') + '。',
        '查看游戏工具',
        'services/tools',
      )
    const { orders, now, enabled, plan } = commerce
    const active = orders.find((o) => existingBoost([o], id, now))
    const other = orders.find((o) => o.kind === 'boost' && openRecord(o, now))
    const current = active || other
    if (current)
      return reply(
        title,
        '已有' + games[current.game].name + '的加速记录，先核对订单。',
        '查看加速订单',
        () => open('shop', { kind: current.kind, id: current.id }),
      )
    if (!enabled.boost || commerce.offline)
      return reply(title, '暂时无法确认本店加速服务状态。', '查看游戏工具', 'services/tools')
    return reply(
      title,
      coveredByStore(plan, id) ? '本店已包月，无需额外付费。' : spec.description + '（演示）',
      '查看加速方案',
      () => open('shop', { kind: 'boost', game: id }),
    )
  }
  if (kind === 'report') {
    const last = journal.all.find((row) => row.game === id)
    if (last)
      return reply(
        '游戏报告',
        (last.demo ? '最近一次模拟体验' : '最近一次导入') + ' · ' + clock13(last.seconds),
        '查看报告',
        'reports/' + last.uid,
      )
    if (id === 'gta6') return reply('游戏报告', '概念演示暂无赛后报告。', '查看其他报告', 'reports')
    return reply('游戏报告', '还没有这款游戏的记录，可以先看示例。', '查看报告示例', 'reports/demo-' + id)
  }
  if (kind === 'time') {
    const path = 'records/' + id
    const imported = ownedGames(pref).filter((item) => item.id === id && !item.demo)
    if (imported.length) {
      const hours = imported.map(
        (item) =>
          providers[item.provider] +
          ' ' +
          (item.hours == null
            ? '未提供时长'
            : (item.hours > 0 && item.hours < 0.01 ? '< 0.01' : Number(item.hours.toFixed(2))) + ' 小时'),
      )
      const value = imported.length === 1 && imported[0].hours
      const voice =
        Number.isFinite(value) && value > 0
          ? { kind: 'time', source: 'imported', minutes: Math.floor(value * 60) }
          : null
      return reply('累计时长', '已导入 · ' + hours.join('、'), '查看游戏数据', path, voice)
    }
    const rounds = journal.plays.filter((row) => row.game === id)
    if (rounds.length) {
      const total = rounds.reduce((n, row) => n + row.seconds, 0)
      return reply(
        '本次上机',
        '模拟体验 ' + rounds.length + ' 次 · 共 ' + clock13(total),
        '查看游戏报告',
        'reports',
        { kind: 'time', source: 'session', minutes: Math.floor(total / 60) },
      )
    }
    const demo = historyRows.find((row) => row.id === id)
    if (!demo) return reply('游玩时长', '暂未记录这款游戏的时长。', '关联游戏库', () => open('accounts'))
    return reply(
      '累计时长',
      demo.platform + ' · ' + demo.hours + ' 小时（模拟数据）',
      '查看模拟数据',
      () => {
        nav(path)
        history.replaceState({ ...history.state, demo16: id }, '')
      },
      demo.hours > 0 ? { kind: 'time', source: 'sample', minutes: Math.round(demo.hours * 60) } : null,
    )
  }
  return null
}
