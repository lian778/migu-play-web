// A shop subscription belongs to the store, never to a player, game session or campaign.
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { subscriptionGames17 as supported, tiers } from './src/offers.js'

function valid(x) {
  return (
    x &&
    Number.isSafeInteger(x.revision) &&
    x.revision >= 0 &&
    tiers.includes(x.tier) &&
    Array.isArray(x.games) &&
    x.games.length <= supported.length &&
    new Set(x.games).size === x.games.length &&
    x.games.every((id) => supported.includes(id))
  )
}
export function createPass17({ dataDir, check }) {
  const file = join(dataDir, 'store-subscriptions17.json')
  let config = { revision: 0, games: [...supported], tier: '超凡' }
  if (existsSync(file)) {
    try {
      const saved = JSON.parse(readFileSync(file, 'utf8'))
      config = valid(saved) ? saved : null
    } catch {
      config = null
    }
  }
  return (action, ops) => {
    check(!!config, 503, '无法读取本店包月配置')
    if (action !== null && action !== undefined) {
      check(ops === true, 403, '只有店员可以修改包月清单')
      check(action.type === 'configure' && valid(action), 400, '请核对包月游戏与档位')
      check(action.revision === config.revision, 409, '其他店员修改了包月清单，请重新确认')
      const next = {
        revision: config.revision + 1,
        games: supported.filter((id) => action.games.includes(id)),
        tier: action.tier,
      }
      mkdirSync(dataDir, { recursive: true })
      writeFileSync(file + '.tmp', JSON.stringify(next), { mode: 0o600 })
      renameSync(file + '.tmp', file)
      config = next
    }
    return { revision: config.revision, games: [...config.games], tier: config.tier }
  }
}
