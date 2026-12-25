// 首页的推荐保持可解释性。没有真实游玩会话时，不把组队人数伪装成门店热度。
import { games, catalog } from './data.js'
const tag =
  (...tags) =>
  (g) =>
    tags.includes(g.tag)
const couch = new Set([
  728880, 1509960, 322330, 413150, 548430, 105600, 1260320, 477160, 1623730, 1086940, 550,
])
export const forTwo = (g) => g.cap === 2 || couch.has(g.steam) || (g.local && g.cap > 1)
export const free = new Set([
  'lol',
  'val',
  'delta',
  'naraka',
  'dota',
  'apex',
  'pubg',
  'rocket',
  'cs2',
  'steam1568590',
])
export const bigScreen = new Set([
  2358720, 1551360, 1091500, 1174180, 292030, 1245620, 1086940, 582010, 2246340, 814380, 2420110, 1593500,
  1850570, 750920, 601150, 1448440, 1325200, 1627720, 3240220, 1817070, 1659420, 1888930, 2050650, 1196590,
  883710, 2215430, 1716740,
])
export const genres = {
  竞技网游: tag('MOBA', '竞技射击', '战术竞技', '动作竞技', '格斗'),
  射击: (g) =>
    tag('竞技射击', '战术竞技', '射击')(g) ||
    [550, 548430, 230410, 553850, 632360, 1272080, 1085660].includes(g.steam),
  双人合作: forTwo,
  单机大作: (g) => bigScreen.has(g.steam),
  休闲派对: (g) => tag('休闲益智')(g) || [1260320, 728880, 1509960, 477160].includes(g.steam),
  免费游玩: (g) => free.has(g.id) || g.free === true,
  生存建造: (g) => g.tag === '生存建造' || [427520, 1366540, 255710, 294100].includes(g.steam),
  动作冒险: tag('动作冒险', '角色扮演', '合作冒险', '开放世界'),
  竞速体育: tag('体育竞速'),
  策略经营: tag('策略模拟'),
}
export const sceneFilter = (ids, scene) =>
  !scene
    ? ids
    : ids.filter((id) => (genres[scene] ? genres[scene](games[id]) : games[id].tag === scene.slice(1)))
export const columnsFor = (w) =>
  w < 340
    ? 3
    : w < 450
      ? 4
      : w < 550
        ? 5
        : w < 655
          ? 6
          : w < 745
            ? 7
            : w < 838
              ? 8
              : w < 935
                ? 9
                : w < 1076
                  ? 10
                  : w < 1090
                    ? 11
                    : w < 1190
                      ? 12
                      : w < 1330
                        ? 13
                        : w < 1565
                          ? 14
                          : w < 1615
                            ? 15
                            : 16
const unique = (ids) => [...new Set(ids)]
// 同一自然日、同一游戏库保持顺序，按类型轮流选取，避免首页连续出现同类型游戏。
export function discover(ids, fixedCount, priority, day) {
  const top = ids.slice(0, fixedCount)
  const rest = ids.slice(fixedCount)
  const groups = new Map()
  for (const id of rest) {
    const kind = games[id].tag
    if (!groups.has(kind)) groups.set(kind, [])
    groups.get(kind).push(id)
  }
  const lanes = [...groups.values()].map((row) => rotate(row, day))
  const picks = []
  while (picks.length < rest.length) for (const lane of lanes) if (lane.length) picks.push(lane.shift())
  const bonus = priority.filter((id) => rest.includes(id))
  return unique([...top, ...bonus, ...picks])
}
export function rotate(items, n) {
  if (!items.length) return []
  const start = n % items.length
  return items.slice(start).concat(items.slice(0, start))
}
// 首屏第二行换批同时更新后续页，翻完所有页刚好覆盖当前游戏池。
export function batchOrder(ids, fixedCount, skip) {
  return ids.slice(0, fixedCount).concat(rotate(ids.slice(fixedCount), skip))
}
export function nextBatch(skip, fixedCount, n, step = fixedCount) {
  const tail = n - fixedCount
  if (step <= 0 || tail <= step) return 0
  return (skip + step) % tail
}
export const twoPlayer = catalog.filter((g) => forTwo(g) && g.id !== 'gta6').map((g) => g.id)
