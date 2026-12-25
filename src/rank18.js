// Fictional single-store replays. No client event submission, activity award,
// launch count or time spent in the menu is a source of competitive rank.
const pool = [
  ['银河', 8],
  ['小北', 4],
  ['可乐', 2],
  ['海盐', 11],
  ['落日', 1],
  ['白茶', 10],
  ['松果', 9],
  ['柚子', 7],
  ['一颗星', 6],
  ['风铃', 5],
  ['木棉', 3],
  ['我', 0],
]
const scenarios = {
  val: {
    metric: '场均战斗评分',
    metricNote: '按每局的平均战斗评分（ACS）取均值，反映这周的交战表现。',
    unit: '分',
    gapUnit: '分',
    title: '先锋枪手',
    // [baseline of the six common days, expired result, today's result]
    matches: [
      [291, 270, 280],
      [276, 315, 257],
      [256, 243, 259],
      [239, 290, 264],
      [248, 250, 285],
      [247, 249, 230],
      [231, 265, 256],
      [216, 202, 258],
      [202, 235, 300],
      [196, 209, 180],
      [169, 180, 202],
      [250, 201, 289],
    ],
    spread: [16, 23, 12, 51, 37, 42],
  },
  lol: {
    metric: '场均参团率',
    metricNote: '按每局的参团率取均值。参团率为击杀与助攻之和除以全队击杀，全队零击杀时按 0% 计。',
    unit: '%',
    gapUnit: '个百分点',
    title: '团战核心',
    matches: [
      [74.2, 75, 88.9],
      [70.1, 61, 85.7],
      [73.1, 82.4, 71.4],
      [69.7, 60, 72.7],
      [68, 82.1, 70],
      [65.2, 73.9, 53],
      [66, 78.8, 48.3],
      [63.7, 67, 62.1],
      [55, 73.9, 66.7],
      [57.2, 80, 58.8],
      [46, 70, 55.6],
      [67.9, 51.5, 81.8],
    ],
    spread: [4, 6.6, 3.5, 11, 8.1, 10.2],
  },
}

function sample(scene) {
  const matches = []
  scene.matches.forEach(([base, expired, latest], player) => {
    // Each day is a store-local calendar day relative to this demo's "today".
    function add(day, score, order = 1) {
      matches.push({
        member: player,
        day,
        order,
        match: day + '-' + order,
        score: +score.toFixed(1),
        ranked: true,
        verified: true,
      })
    }
    add(-7, expired)
    for (let j = 0; j < 6; j++) {
      const offset = scene.spread[(Math.floor(j / 2) + player) % 6]
      add(j - 6, base + (j % 2 ? offset : -offset))
      if (j < player % 4) add(j - 6, base, 2)
    }
    add(0, latest)
  })
  return matches
}

// One store and game per input. The caller normalizes calendar dates, finish
// order and identity. A repeated receipt for the same participant counts once.
export function standings18(id, matches, today = 0) {
  if (!Object.hasOwn(scenarios, id)) return []
  const seen = new Map()
  const counts = new Map()
  const byTime = (a, b) => a.day - b.day || a.order - b.order || a.match.localeCompare(b.match)
  const valid = matches
    .filter(
      (x) =>
        x?.verified === true &&
        x.ranked === true &&
        ((typeof x.member === 'string' && x.member.trim() !== '') || Number.isSafeInteger(x.member)) &&
        typeof x.match === 'string' &&
        x.match.trim() &&
        Number.isInteger(x.order) &&
        x.order >= 0 &&
        Number.isInteger(x.day) &&
        x.day >= today - 6 &&
        x.day <= today &&
        Number.isFinite(x.score) &&
        Number.isSafeInteger(Math.round(x.score * 10) * 21) &&
        x.score >= 0 &&
        (id !== 'lol' || x.score <= 100),
    )
    .sort(byTime)
  for (const row of valid) {
    if (!seen.has(row.member)) seen.set(row.member, new Set())
    const memberMatches = seen.get(row.member)
    if (memberMatches.has(row.match)) continue
    memberMatches.add(row.match)
    if (!counts.has(row.member))
      counts.set(row.member, { member: row.member, sum: 0, games: 0, daily: 0, day: row.day })
    const c = counts.get(row.member)
    if (row.day !== c.day) {
      c.day = row.day
      c.daily = 0
    }
    if (c.daily === 3) continue
    c.daily++
    c.games++
    c.sum += Math.round(row.score * 10)
  }
  const rows = [...counts.values()]
    .filter((c) => c.games >= 5)
    .map((c) => ({ ...c, score: Math.round(c.sum / c.games) / 10 }))
    .sort((a, b) => b.score - a.score)
  let rank = 0
  return rows.map((row, i) => {
    if (i === 0 || rows[i - 1].score !== row.score) rank = i + 1
    return { ...row, rank, daily: row.day === today ? row.daily : 0 }
  })
}

function scenario(id) {
  const scene = scenarios[id]
  const matches = sample(scene)
  const before = new Map(standings18(id, matches, -1).map((r) => [r.member, r.rank]))
  const rows = standings18(id, matches).map((r) => {
    const [name, avatar] = pool[r.member]
    return { ...r, name, avatar, me: r.member === pool.length - 1, change: before.get(r.member) - r.rank }
  })
  const self = rows.find((x) => x.me)
  const target = rows.findLast((x) => x.score > self.score)
  const follower = rows.find((x) => x.score < self.score)
  // Both the comparison and the visible average round to tenths. To beat
  // 250.0, the new average must round to at least 250.1, not just tie.
  const step = id === 'val' ? 10 : 1
  const required = (Math.round(target.score * 10) + 0.5) * (self.games + 1) - self.sum
  const nextScore = (Math.ceil(required / step) * step) / 10
  const { metric, metricNote, title, unit, gapUnit } = scene
  return {
    ...self,
    metric,
    metricNote,
    title,
    unit,
    gapUnit,
    total: rows.length,
    rows,
    target,
    follower,
    gap: Math.round((target.score - self.score) * 10 + 1) / 10,
    lead: Math.round((self.score - follower.score) * 10) / 10,
    nextScore,
  }
}
const boards = { val: scenario('val'), lol: scenario('lol') }
export function rank18(id) {
  return Object.hasOwn(boards, id) ? boards[id] : null
}

// A private what-if only. This intentionally cannot write back to the board.
export function previewRank18(id, result) {
  const b = rank18(id)
  if (!b || b.daily >= 3 || !Number.isFinite(result) || result < 0 || (id === 'lol' && result > 100))
    return null
  const score = Math.round((b.sum + Math.round(result * 10)) / (b.games + 1)) / 10
  const rank = 1 + b.rows.filter((r) => !r.me && r.score > score).length
  return { score, rank }
}
