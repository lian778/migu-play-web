// Purely local product walkthrough. No value below is a benchmark, an official
// game statistic, an actual customer's record, or a statement of availability.
const guests = [
  ['落日', 1, 518, 1346, 6, 7, 15],
  ['可乐', 2, 432, 1565, 5, 4, 6],
  ['银河', 8, 374, 996, 4, 6, 13],
  ['柚子', 7, 253, 1267, 5, 8, 19],
  ['小北', 4, 202, 1482, 3, 5, 10],
  ['白茶', 10, 157, 756, 3, 10, 8],
  ['海盐', 11, 121, 543, 2, 3, 4],
  ['松果', 9, 82, 1105, 1, 2, 3],
]

// Number, area, GPU, CPU, display, and mock seat availability.
const stations = [
  ['08', '旗舰区', 'RTX 5080', 'Ryzen 7 9800X3D', 360, true],
  ['26', '电竞区', 'RTX 5070 Ti', 'Ryzen 7 7800X3D', 240, false],
  ['19', '电竞区', 'RTX 5070', 'Core i7-14700KF', 240, true],
  ['37', '大厅', 'RTX 5060 Ti', 'Core i5-14600KF', 180, true],
  ['45', '大厅', 'RTX 5060', 'Core i5-14400F', 180, false],
]

// Two isolated sample cohorts per game. A tuple holds the illustrative median
// of run averages, median of run 1% lows, and number of qualifying runs.
const profiles = {
  delta: {
    title: '撤离拍档',
    unit: '次',
    detail: '烽火地带 · 近 7 天成功组队次数',
    scene: '零号大坝',
    metric: 'low1',
    groups: [
      [
        '1440p',
        '高',
        [
          [214, 168, 8],
          [192, 146, 7],
          [173, 147, 10],
          [139, 109, 5],
          [125, 94, 5],
        ],
      ],
      [
        '1080p',
        '低',
        [
          [305, 228, 6],
          [286, 201, 6],
          [255, 186, 9],
          [238, 175, 4],
          [215, 168, 7],
        ],
      ],
    ],
  },
  val: {
    title: '五排搭子',
    unit: '次',
    detail: '竞技模式 · 近 7 天凑齐五人小队次数',
    scene: '训练场',
    metric: 'low1',
    groups: [
      [
        '1080p',
        '低',
        [
          [579, 421, 9],
          [517, 365, 6],
          [500, 374, 7],
          [443, 326, 6],
          [383, 277, 4],
        ],
      ],
      [
        '1440p',
        '高',
        [
          [501, 332, 7],
          [455, 318, 6],
          [443, 306, 6],
          [394, 265, 8],
          [341, 237, 6],
        ],
      ],
    ],
  },
  cs2: {
    title: '双排默契',
    unit: '次',
    detail: '搭档模式 · 近 7 天两人成功组队次数',
    scene: '炙热沙城Ⅱ',
    metric: 'low1',
    groups: [
      [
        '1080p',
        '低',
        [
          [536, 331, 7],
          [463, 292, 6],
          [412, 258, 8],
          [393, 244, 5],
          [352, 208, 5],
        ],
      ],
      [
        '1440p',
        '高',
        [
          [395, 253, 9],
          [353, 229, 6],
          [319, 213, 7],
          [288, 181, 5],
          [246, 143, 7],
        ],
      ],
    ],
  },
  lol: {
    title: '峡谷召集人',
    unit: '次',
    detail: '召唤师峡谷 · 近 7 天发起并组满小队次数',
    scene: '召唤师峡谷回放',
    metric: 'low1',
    groups: [
      [
        '1440p',
        '极高',
        [
          [381, 246, 9],
          [318, 211, 7],
          [306, 199, 9],
          [297, 193, 6],
          [271, 175, 5],
        ],
      ],
      [
        '1080p',
        '高',
        [
          [416, 281, 8],
          [379, 259, 7],
          [368, 251, 10],
          [349, 225, 6],
          [311, 201, 5],
        ],
      ],
    ],
  },
  dota: {
    title: '开黑队长',
    unit: '人',
    detail: '近 7 天组队的不同队友人数',
    scene: '团战回放',
    metric: 'low1',
    groups: [
      [
        '1440p',
        '高',
        [
          [233, 157, 7],
          [211, 133, 7],
          [192, 125, 9],
          [167, 102, 6],
          [151, 92, 4],
        ],
      ],
      [
        '1080p',
        '高',
        [
          [274, 185, 7],
          [252, 171, 4],
          [230, 154, 9],
          [203, 133, 8],
          [182, 121, 5],
        ],
      ],
    ],
  },
  steam2358720: {
    title: '天命探索者',
    unit: '篇',
    detail: '近 7 天读完的不同攻略篇数',
    scene: '性能测试工具',
    metric: 'fps',
    groups: [
      [
        '1440p',
        '超高',
        [
          [87, 69, 6],
          [73, 56, 8],
          [62, 49, 7],
          [51, 37, 5],
          [43, 33, 3],
        ],
      ],
      [
        '1080p',
        '高',
        [
          [129, 97, 7],
          [114, 86, 6],
          [92, 74, 7],
          [78, 61, 5],
          [66, 52, 4],
        ],
      ],
    ],
  },
}

export function rankProfile13(game) {
  const profile = profiles[game]
  if (!profile) return null
  return {
    ...profile,
    groups: profile.groups.map(([resolution, quality, scores], index) => {
      const version = index ? '样例 B' : '样例 A'
      const key = [game, version, profile.scene, resolution, quality, '原生渲染'].join('|')
      const rows = scores.map(([fps, low1, count], i) => {
        const [seat, area, gpu, cpu, hz, free] = stations[i]
        return { key, seat, area, gpu, cpu, hz, free, fps, low1, count, demo: true }
      })
      return { key, resolution, quality, version, rows }
    }),
  }
}

export function rankSeats13(group, metric) {
  if (!group || !['fps', 'low1'].includes(metric)) return []
  return rankRows13(
    group.rows.filter(
      (r) =>
        r.key === group.key &&
        r.demo === true &&
        Number.isSafeInteger(r.count) &&
        r.count >= 3 &&
        Number.isFinite(r.fps) &&
        Number.isFinite(r.low1) &&
        r.fps >= r.low1 &&
        r.low1 > 0,
    ),
    metric,
  )
}

export function rankRows13(rows, metric) {
  const sorted = [...rows].sort((a, b) => b[metric] - a[metric])
  let rank = 0
  return sorted.map((row, i) => {
    if (!i || row[metric] !== sorted[i - 1][metric]) rank = i + 1
    return { ...row, rank }
  })
}

export function formatTime13(t) {
  const s = Math.floor(t)
  if (s < 60) return s + ' 秒'
  const h = Math.floor(s / 3600)
  const m = Math.floor(s / 60) % 60
  return [h && h + ' 小时', m && m + ' 分'].filter(Boolean).join(' ')
}

// The player must opt into this local preview per title. Imports and other
// capture sources cannot enter a time ranking, even if marked as demos.
export function mine13(game, sessions, now = Date.now()) {
  const result = { week: 0, month: 0 }
  const ids = new Set()
  for (const s of sessions || []) {
    if (
      !s?.uid ||
      ids.has(s.uid) ||
      s.game !== game ||
      s.demo !== true ||
      s.source !== 'demo' ||
      !Number.isFinite(s.endedAt) ||
      s.endedAt > now ||
      !Number.isFinite(s.seconds) ||
      s.seconds <= 0
    )
      continue
    ids.add(s.uid)
    for (const [span, days] of [
      ['week', 7],
      ['month', 30],
    ]) {
      const eligible = (s.endedAt - now) / 1000 + days * 86400
      result[span] += Math.max(0, Math.min(eligible, s.seconds))
    }
  }
  return result
}

export function mockPlayers13(game) {
  const offset = Array.from(game).reduce((v, c) => v + c.charCodeAt(0), 0) % guests.length
  return guests.map((guest, i) => {
    const [name, avatar] = guests[(i + offset) % guests.length]
    const [, , week, month, days, books, team] = guest
    return {
      name,
      avatar,
      week: 60 * (week + offset * (7 - i)),
      month: 60 * (month + offset * i),
      days,
      books,
      team,
      demo: true,
    }
  })
}

export function mineRow13(share, totals, me) {
  if (!totals.month || !['anonymous', 'nickname'].includes(share)) return null
  const identity =
    share === 'anonymous' ? { name: '匿名玩家', avatar: null } : { name: me.name, avatar: me.avatar }
  return { ...identity, ...totals, mine: true, demo: true }
}
