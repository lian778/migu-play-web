import { heroes19 } from './heroNames19.mjs'
// Only fetch public match summaries after the player explicitly submits a numeric account ID.
// Neither account IDs nor third-party responses are written to disk or added to the local journal.
const n = (x) => Number.isSafeInteger(x) && x >= 0
export function publicRows19(raw) {
  if (!Array.isArray(raw)) throw Error('invalid public response')
  const unique = new Set()
  return raw
    .flatMap((r) => {
      if (
        !r ||
        ![
          r.match_id,
          r.hero_id,
          r.start_time,
          r.player_slot,
          r.kills,
          r.deaths,
          r.assists,
          r.gold_per_min,
          r.xp_per_min,
        ].every(n) ||
        !r.match_id ||
        !r.hero_id ||
        !r.start_time ||
        r.start_time > 1e11 ||
        unique.has(r.match_id) ||
        typeof r.radiant_win !== 'boolean' ||
        !(r.player_slot <= 4 || (r.player_slot >= 128 && r.player_slot <= 132))
      )
        return []
      unique.add(r.match_id)
      const won = r.player_slot < 128 === r.radiant_win
      return [
        {
          key: String(r.match_id),
          hero: r.hero_id,
          role: heroes19[r.hero_id] || '英雄 #' + r.hero_id,
          mode: r.player_slot < 128 ? '天辉' : '夜魇',
          stamp: new Date(r.start_time * 1000).toLocaleDateString('zh-CN', {
            timeZone: 'Asia/Shanghai',
            month: 'numeric',
            day: 'numeric',
          }),
          won,
          result: won ? '胜利' : '失败',
          kills: r.kills,
          deaths: r.deaths,
          assists: r.assists,
          score: r.gold_per_min,
          extra: r.xp_per_min,
        },
      ]
    })
    .slice(0, 10)
}
export function validDota19(value) {
  return typeof value === 'string' && /^[1-9]\d{0,9}$/.test(value) && Number(value) < 4294967295
}
export async function readDota19(value, request = fetch) {
  if (!validDota19(value)) return { error: '请输入有效的 DOTA 2 数字好友 ID' }
  try {
    const response = await request('https://api.opendota.com/api/players/' + value + '/recentMatches', {
      headers: { accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(7500),
    })
    if (response.status === 429) return { error: 'OpenDota 查询过于频繁，请稍后再试' }
    if (!response.ok) throw Error('unavailable')
    const rows = publicRows19(await response.json())
    if (!rows.length) return { error: '暂无公开对局。请检查 ID 和比赛数据公开设置。' }
    return { rows, at: Date.now() }
  } catch {
    return { error: '暂时无法连接 OpenDota，请稍后重试。' }
  }
}
