import { createHmac, randomBytes } from 'node:crypto'
import { catalog, games } from './src/data.js'
import { offers, subscriptionGames17 } from './src/offers.js'

// No player-provided copy, account name, free-form label or client-provided count.
// Local challenges have their own ledger and are never part of this report.
const content = new Map()
function add(id, category, title) {
  content.set(id, { id, category, title })
}
for (const game of catalog) add('game-' + game.id, '游戏推荐', game.name)
for (const game of subscriptionGames17) add('pass-' + game, '网吧特权', games[game].name)
for (const game of offers.boost.games) add('boost-' + game, '游戏加速', games[game].name)
for (const [id, title] of Object.entries({
  aim: '无畏契约 · 极速对决',
  horizon: '地平线 5 · 夜间竞速',
  'event-gta': 'GTA VI · 存档体验',
  'return-lol': '英雄联盟 · 峡谷回归礼',
}))
  add(id, '游戏活动', title)
for (const [id, title] of Object.entries({
  supply: '绝地求生 · 空投补给包',
  fps: 'CS2 · 赛前训练包',
  gear: '双影奇境 · 双人手柄礼包',
  battle: '漫威争锋 · 组队补给',
  apex: 'Apex 英雄 · 高光回放包',
  'duo-snack': '英雄联盟 · 双排小食包',
  warmup: '无畏契约 · 热身训练包',
  loadout: '三角洲行动 · 改枪指导包',
}))
  add(id, '服务礼包', title)

export function createFeedStats203(check) {
  const totals = new Map()
  // One unlinkable marker per content and visit. Discard it at checkout,
  // retaining only anonymous totals for the lifetime of this server.
  const secret = randomBytes(32)
  const seen = new Map()
  const marker = (session, id) => createHmac('sha256', secret).update(session).update(id).digest('hex')
  function track(session, action) {
    const { id, event } = action
    const item = content.get(id)
    check(item && Object.keys(action).length === 2, 400, '请选择发现内容')
    const offer = item.category === '服务礼包' || item.category === '游戏活动'
    check(
      event === 'view' || event === 'open' || (offer && ['claim', 'redeem'].includes(event)),
      400,
      '不支持此操作',
    )
    const key = marker(session, id)
    const visit = seen.get(key) || {}
    // A gift obtained via the assistant or game page has no Discover claim.
    if (event === 'redeem' && !visit.claim) return
    if (event !== 'open') {
      if (visit[event]) return
      visit[event] = true
      seen.set(key, visit)
    }
    const row = totals.get(id) || { ...item, view: 0, open: 0, claim: 0, redeem: 0 }
    row[event]++
    totals.set(id, row)
  }
  function clear(session) {
    for (const id of totals.keys()) seen.delete(marker(session, id))
  }
  return { track, clear, rows: () => Array.from(totals.values()) }
}
