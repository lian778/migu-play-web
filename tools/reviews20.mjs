// One public Steam request per manual editorial lookup. No browser-side fetch or writes.
import { pathToFileURL } from 'node:url'
import { catalog } from '../src/data.js'
import { reviews20 } from '../src/steamReviews20.js'

const steamApps = new Set(catalog.map(g => g.steam || reviews20(g.id)?.appId).filter(Boolean))
const allTime = new Set([
  2001120, 367520, 1366540, 268910, 244210, 227300, 2379780, 620, 550, 1509960,
  1794680, 322170, 4069520, 1196590, 933110, 427520, 526870, 242760, 1240440, 387290, 1967430,
])

export function requestUrl20(appId) {
  if (!steamApps.has(appId)) throw new Error('请提供游戏库中的 Steam AppID，例如 2358720。')
  const url = new URL('https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/')
  url.searchParams.set('input_json', JSON.stringify({
    appid: appId,
    filter: 0, // Helpful
    languages: ['schinese'],
    num_per_page: 100,
    display_language: 'schinese',
    day_range: allTime.has(appId) ? 0 : 365,
    review_type: 2, // Not recommended
    purchase_type: 1, // Includes free copies
    use_review_quality: true,
  }))
  return url
}

export function reviewCandidates20(appId, response) {
  if (!steamApps.has(appId) || !Array.isArray(response?.reviews)) throw new Error('未收到有效的 Steam 评测列表。')
  const dedup = new Set()
  const candidates = []
  for (const row of response.reviews) {
    if (row?.voted_up !== false || row.language !== 'schinese') continue
    if (!Number.isSafeInteger(row.votes_up) || row.votes_up < 1 || typeof row.review !== 'string') continue
    if (!Number.isSafeInteger(row.timestamp_created) || row.timestamp_created < 1 || row.timestamp_created > 4294967295) continue
    const author = String(row.author?.steamid)
    const id = String(row.recommendationid)
    if (!/^\d{17}$/.test(author) || !/^\d+$/.test(id)) continue
    const text = row.review.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim()
    if (!text) continue
    candidates.push({
      id,
      votes: row.votes_up,
      date: new Date((row.timestamp_created + 8 * 3600) * 1000).toISOString().slice(0, 10),
      url: `https://steamcommunity.com/profiles/${author}/recommended/${appId}/?l=schinese`,
      excerpt: Array.from(text).slice(0, 120).join(''),
    })
  }
  return candidates.sort((a, b) => b.votes - a.votes).filter(item => {
    if (dedup.has(item.id)) return false
    dedup.add(item.id)
    return true
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const appId = Number(process.argv[2])
    const url = requestUrl20(appId)
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) })
    if (!res.ok) throw new Error(`Steam 返回 HTTP ${res.status}，请稍后再试。`)
    const { response } = await res.json()
    const candidates = reviewCandidates20(appId, response)
    const current = catalog.map(g => reviews20(g.id)).find(r => r?.appId === appId)
    const saved = new Set(current?.items.map(i => i.id))
    const selection = candidates.filter(c => saved.has(c.id))
    console.log(JSON.stringify({
      appId,
      dayRangeUsed: response.day_range_used,
      matches: selection.length,
      samples: candidates.filter((c, i) => i < 10 || saved.has(c.id)),
    }, null, 2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
