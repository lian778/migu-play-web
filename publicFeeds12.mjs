// Public reads only. No API keys, player identifiers, or machine attributes leave the local service.
function decode(value) {
  return value
    .replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, '$1')
    .replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi, (_, key) => {
      const chars = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
      if (chars[key]) return chars[key]
      const n = Number(key.slice(1).replace(/^x/, '0x'))
      return Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
    })
}
export function parseSteam(xml, app, time = Date.now()) {
  const result = []
  for (const [item] of xml.matchAll(/<item>[\s\S]*?<\/item>/g)) {
    const field = (name) =>
      decode(
        item
          .split('<' + name + '>')[1]
          ?.split('</' + name + '>')[0]
          ?.trim() || '',
      )
    const title = field('title').replace(/\s+/g, ' ').trim().slice(0, 160)
    const posted = Date.parse(field('pubDate'))
    const base = 'https://store.steampowered.com/news/app/' + app + '/view/'
    const url = field('link')
    if (!title || !posted || posted > time || !url.startsWith(base) || !/^\d+$/.test(url.slice(base.length)))
      continue
    if (!result.some((x) => x.url === url)) result.push({ title, posted, url, source: 'Steam' })
    if (result.length === 4) break
  }
  return result
}
export function parseValve(body) {
  if (
    !Number.isSafeInteger(body?.time_posted) ||
    body.time_posted <= 0 ||
    body.time_posted * 1000 > Date.now() ||
    !Array.isArray(body.leaderboard)
  )
    throw new Error('排行榜未更新')
  const rows = body.leaderboard
    .filter((x) => Number.isSafeInteger(x?.rank) && x.rank > 0 && typeof x.name === 'string' && x.name.trim())
    .slice(0, 10)
    .map(({ rank, name, team_tag }) => ({
      rank,
      name: name.slice(0, 72),
      team: typeof team_tag === 'string' ? team_tag.slice(0, 24) : '',
    }))
  if (!rows.length) throw new Error('无公开名次')
  return { posted: body.time_posted * 1000, rows }
}
const cache = new Map()
export async function readPublicFeed(game, region) {
  let url, parse
  if (region && game.id === 'dota' && ['china', 'se_asia', 'europe', 'americas'].includes(region)) {
    url =
      'https://www.dota2.com/webapi/ILeaderboard/GetDivisionLeaderboard/v0001?division=' +
      region +
      '&leaderboard=0'
    parse = (s) => parseValve(JSON.parse(s))
  } else if (!region && game.steam) {
    url = 'https://store.steampowered.com/feeds/news/app/' + game.steam + '/?l=schinese'
    parse = (s) => ({ news: parseSteam(s, game.steam) })
  } else return { unavailable: true }
  const hit = cache.get(url)
  if (hit?.expires > Date.now()) return hit.result
  const result = (async () => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(5200), redirect: 'error' })
      if (!r.ok) throw new Error('feed')
      return parse(await r.text())
    } catch {
      cache.delete(url)
      return { unavailable: true }
    }
  })()
  cache.set(url, { result, expires: Date.now() + 600000 })
  return result
}
