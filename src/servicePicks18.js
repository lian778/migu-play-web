import { listings, mallGames } from './providerData'
import { availableAt, starts } from './Mall10'

export function nextSlot18(item, orders) {
  return starts(item).find((slot) => availableAt(item, orders, slot, (item.minimum || 1) + ' 小时'))
}
export function hasService18(pref, game, kind) {
  return (
    mallGames.includes(game) &&
    !pref.pausedServices?.[kind] &&
    listings[kind].some((item) => item.game === game && nextSlot18(item, pref.partnerOrders || []))
  )
}
