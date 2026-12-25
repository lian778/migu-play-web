// Fetch only public Steam aggregate fields. No player, seat or store data is sent upstream.
import { sources17 } from './steam17Sources.mjs'
const positive = (value) => Number.isSafeInteger(value) && value > 0
const nonnegative = (value) => Number.isSafeInteger(value) && value >= 0

export function steamURL(appid, key) {
  if (!positive(appid)) throw Error('Invalid Steam app')
  if (key === 'players')
    return 'https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=' + appid
  if (key !== 'reviews') throw Error('Unknown Steam query')
  const input = { appid, languages: ['all'], num_per_page: 1, display_language: 'schinese' }
  return (
    'https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/?input_json=' +
    encodeURIComponent(JSON.stringify(input))
  )
}

export function steamSummary(key, result) {
  const data = result?.response
  if (key === 'players' && data?.result === 1 && nonnegative(data.player_count))
    return { count: data.player_count }
  if (key === 'reviews') {
    const q = data?.query_summary
    if (
      q &&
      positive(q.total_reviews) &&
      nonnegative(q.total_positive) &&
      nonnegative(q.total_negative) &&
      q.total_positive + q.total_negative === q.total_reviews
    ) {
      return {
        pct: Math.floor((q.total_positive * 100) / q.total_reviews),
        total: q.total_reviews,
        positive: q.total_positive,
      }
    }
  }
  throw Error('Missing or inconsistent Steam data')
}

const periods = { players: 90000, reviews: 1800000 }
export function createSteam17({ fetcher = fetch, now = Date.now, sources = sources17 } = {}) {
  const cache = new Map()
  const blocked = new Map()
  let running = 0
  function sync(id, key, entry) {
    if (entry.pending || entry.next > now() || (blocked.get(key) || 0) > now() || running >= 6) return
    running++
    const url = steamURL(id, key)
    entry.pending = Promise.resolve()
      .then(async () => {
        const response = await fetcher(url, { signal: AbortSignal.timeout(7500), redirect: 'error' })
        if (response.status === 429) blocked.set(key, now() + 300000)
        if (!response.ok) throw Error('Steam request failed')
        const summary = steamSummary(key, await response.json())
        entry.item = { ...summary, at: now(), via: 'steam' }
        entry.next = now() + periods[key]
        entry.failed = false
      })
      .catch(() => {
        entry.failed = true
        entry.next = now() + 30000
      })
      .finally(() => {
        entry.pending = null
        running--
      })
  }
  return async function readSteam17(game) {
    const id = game?.steam
    if (!positive(id)) return { unavailable: true }
    if (!cache.has(id))
      cache.set(id, {
        players: { item: sources[id]?.players },
        reviews: { item: sources[id]?.reviews },
      })
    const entry = cache.get(id)
    for (const k of Object.keys(periods)) sync(id, k, entry[k])
    const result = { appid: id, refreshing: false }
    for (const k of Object.keys(periods)) {
      const item = entry[k].item
      result.refreshing ||= !!entry[k].pending
      result[k] = item
        ? { ...item, cached: item.via !== 'steam' || !!entry[k].failed || now() - item.at > periods[k] }
        : null
    }
    return result
  }
}
export const readSteam17 = createSteam17()
