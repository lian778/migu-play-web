import { games } from './data.js'

export const displayOptions = [
  ['分辨率', '1080p', '1440p', '2160p'],
  ['画质', '均衡', '性能', '高画质'],
  ['目标帧率', '60 FPS', '120 FPS', '144 FPS', '165 FPS', '240 FPS'],
]

const knownGame = (id) => typeof id === 'string' && Object.hasOwn(games, id)
const validTool = (id) =>
  typeof id === 'string' &&
  /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/.test(id) &&
  !Object.hasOwn(Object.prototype, id)
const ids = (list, valid, max) => [...new Set(Array.isArray(list) ? list.filter(valid) : [])].slice(0, max)

export function seatPrefs(source) {
  const display8 = {}
  for (const [id, values] of Object.entries(source.display8 || {})) {
    if (
      knownGame(id) &&
      Array.isArray(values) &&
      values.length === displayOptions.length &&
      displayOptions.every((row, i) => row.slice(1).includes(values[i]))
    )
      display8[id] = [...values]
  }
  const p = source.plan
  const plan =
    knownGame(p?.game) && typeof p.name === 'string' && p.name.trim()
      ? {
          game: p.game,
          name: p.name.trim().slice(0, 16),
          warm: p.warm === true,
          boost: p.game !== 'gta6' && p.boost === true,
          record: p.game !== 'gta6' && p.record === true,
        }
      : null
  return {
    ...(plan ? { plan } : {}),
    recent: ids(source.recent, knownGame, 6),
    display8,
    // 未设置的用户使用默认工具栏，空数组则代表用户主动清空。
    desk9: Array.isArray(source.desk9) ? ids(source.desk9, validTool, 20) : undefined,
  }
}
