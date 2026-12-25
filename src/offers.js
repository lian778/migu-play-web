// 仅用于本机演练。定价与结算均以服务端的目录为准，金额单位为分。
// 门店订阅不是可售的个人商品。
export const subscriptionGames17 = ['lol', 'val', 'delta', 'naraka']
export const offers = {
  event: {
    title: 'GTA VI 存档体验',
    vendor: '活动方 × 加速服务商',
    description: '载入示例存档，领 30 分钟加速券',
    games: ['cs2', 'apex', 'pubg'],
    fee: 200,
    price: 0,
    minutes: 30,
  },
  boost: {
    title: '游戏加速器',
    vendor: '线路服务商',
    description: '单次 2 小时 · 不自动续费',
    games: ['cs2', 'apex', 'pubg', 'dota'],
    fee: 120,
    price: 600,
    minutes: 120,
  },
}
export const stages = {
  joined: '已报名',
  earned: '可用券',
  paid: '待履约',
  done: '已履约',
  settled: '已对账',
  refund: '退款审核中',
  returned: '已退款',
  expired: '已过期',
  void: '已撤销',
}
export const money = (n) => '¥' + (n / 100).toFixed(2)
export const cap = 2000
export const openRecord = (item, now) =>
  ['joined', 'earned', 'paid', 'refund'].includes(item.status) ||
  (['done', 'settled'].includes(item.status) && item.until > now)
// 防止同一游戏已覆盖时重复收费或浪费体验券。
export const existingBoost = (orders, game, now) =>
  orders.some(
    (x) =>
      x.game === game &&
      ((x.kind === 'event' && ['done', 'settled'].includes(x.status) && x.until > now) ||
        (x.kind === 'boost' && openRecord(x, now))),
  )

export const highlights = ['自动匹配', '游戏特权', '游戏活动', '包月加速', '同店开黑']
export const tiers = ['超凡', '钻石', '黄金']
export const linePlans = ['按次购买', '绝地求生包月', '全部包月']
export const coveredByStore = (plan, game) =>
  offers.boost.games.includes(game) && (plan === linePlans[2] || (plan === linePlans[1] && game === 'pubg'))
export const billable = (o) => offers[o.kind]?.fee > 0 && !o.included
