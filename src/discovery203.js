import { forTwo } from './shelf9.js'

// Use only explicit choices. The home video advances automatically even while the menu is idle.
export const formats203 = ['全部玩法', '单人体验', '双人合作', '多人同玩', '支持手柄']
export function formatMatches203(game, format) {
  switch (format) {
    case '单人体验':
      return game.cap === 1
    case '双人合作':
      return forTwo(game)
    case '多人同玩':
      return game.cap > 2
    case '支持手柄':
      return !!game.pad
    default:
      return true
  }
}

export function challenges203(events, game, pending) {
  return events.filter(
    (e) =>
      (!game || e.game === game) &&
      (!pending || (e.best != null && !e.earned && e.remaining > 0 && e.best < e.target)),
  )
}

export function leadChallenge203(events, recent = []) {
  const open = events.filter((e) => !e.earned && e.remaining > 0)
  return (
    open.find((e) => e.best != null) ||
    recent
      .slice(0, 3)
      .map((id) => open.find((e) => e.game === id))
      .find(Boolean) ||
    open[0] ||
    events[0]
  )
}

export function wallet203(list, states, pilot) {
  const wallet = list.filter((x) => states[x.id] || (['revive', 'event'].includes(x.shop) && x.status))
  const pending = wallet.filter((x) =>
    x.shop === 'revive'
      ? ['joined', 'pending', 'issuing'].includes(x.status) ||
        pilot.order?.review ||
        pilot.order?.redeemPending
      : x.shop === 'event'
        ? ['joined', 'eligible', 'earned'].includes(x.status)
        : states[x.id] === 'joined',
  )
  const ready = wallet.filter(
    (x) =>
      states[x.id] === 'ready' ||
      x.status === 'earned' ||
      (x.status === 'issued' &&
        pilot.now >= pilot.order?.usableAt &&
        !pilot.order?.redeemPending &&
        !pilot.order?.review),
  )
  // Do not reorder in the middle of redemption. Keep the card under the user's pointer.
  return { wallet, pending, ready }
}

// Fill each new page from distinct games before reusing a game. A sponsored
// slot still wins its own category, never an unavailable or hidden offer.
export function recommendations203(items, recent = [], focus, highlight) {
  const priority = { 游戏特权: 'pass', 游戏活动: 'event', 包月加速: 'boost' }[highlight]
  const byGame = new Set(recent.slice(0, 3))
  const score = (x) =>
    Number(!!priority && x.shop === priority) * 4 +
    Number(byGame.has(x.game)) * 2 -
    Number(x.game === focus) -
    Number(x.game === 'gta6')
  const pool = [...items].sort((a, b) => score(b) - score(a))
  const ordered = []
  // Only diversify the first screen. Keep the longer catalogue's editorial order.
  for (const type of ['服务礼包', '网吧特权', '游戏推荐', '游戏活动', '游戏推荐', '服务礼包']) {
    const candidates = pool.filter((item) => item.category === type && !ordered.includes(item))
    const next =
      candidates.find((item) => item.game !== focus && !ordered.some((x) => x.game === item.game)) ||
      candidates[0]
    if (next) ordered.push(next)
  }
  const lead = priority && pool.find((x) => x.shop === priority)
  if (lead) {
    if (ordered.includes(lead)) ordered.splice(ordered.indexOf(lead), 1)
    ordered.unshift(lead)
  }
  return ordered.concat(items.filter((x) => !ordered.includes(x)))
}
