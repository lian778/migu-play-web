import { historyRows } from './recordSeed.js'

// The extra dimensions below are walkthrough fixtures. No sample is a response to a remote search.
// Each recipe defines the unit of comparison and an appropriate reason to inspect a match.
const spec = (group, role, modes, score, unit, extra, extraUnit, baseline, bonus, tip, custom = {}) => ({
  group,
  role: role.split('|'),
  modes: modes.split('|'),
  score,
  unit,
  extra,
  extraUnit,
  baseline,
  bonus,
  tip,
  ...custom,
})
export const games19 = {
  lol: spec(
    '英雄',
    '九尾妖狐|疾风剑豪|魂锁典狱长|光辉女郎|九尾妖狐',
    '中路|辅助|下路',
    '参团率',
    '%',
    '补刀 / 分',
    '',
    69,
    7,
    '对照同位置的补刀和参团，看看支援前有没有处理好兵线。',
    { ratio: 'KDA', trend: [76, 75, 60, 80, 84, 85, 70, 64, 59, 71] },
  ),
  val: spec(
    '地图',
    '亚海悬城|隐世修所|源工重镇|亚海悬城|隐世修所',
    '捷风|雷兹|猎枭',
    '战斗评分',
    ' ACS',
    '爆头率',
    '%',
    231,
    24,
    '对照同地图的爆头率和战斗评分，回看首轮交火的站位。',
    { trend: [289, 216, 254, 278, 152, 241, 205, 258, 244, 192] },
  ),
  delta: spec(
    '地图',
    '零号大坝|长弓溪谷|零号大坝|长弓溪谷|航天基地',
    '蜂医|红狼|露娜',
    '净收益',
    ' 万',
    '带出价值',
    ' 万',
    48,
    82,
    '净收益按带出价值扣除本局投入计算，未撤离按带出为零演示。',
    { result: '撤离率', trend: [102, -33, 56, 77, -24, 68, 88, -30, 105, 74] },
  ),
  cs2: spec(
    '地图',
    '荒漠迷城|炼狱小镇|荒漠迷城|炼狱小镇|核子危机',
    '步枪|狙击|突破',
    '回合伤害',
    ' ADR',
    '爆头率',
    '%',
    81,
    48,
    'ADR 为每回合平均伤害。对比高伤害和低伤害局的道具使用。',
  ),
  naraka: spec(
    '英雄',
    '宁红夜|迦南|季沧海|胡桃|天海',
    '三排|双排|单排',
    '场均伤害',
    '',
    '生存时长',
    ' 分',
    6490,
    17,
    '回看不同英雄的伤害和存活时间，找到适合自己的进场时机。',
    { br: true },
  ),
  pubg: spec(
    '地图',
    '艾伦格|米拉玛|泰戈|萨诺|艾伦格',
    '双排|四排|单排',
    '场均伤害',
    '',
    '生存时长',
    ' 分',
    380,
    18,
    '对比前十局与提前出局的伤害和存活时间，检查首圈转移路线。',
    { br: true },
  ),
  apex: spec(
    '传奇',
    '恶灵|探路者|命脉|寻血猎犬|恶灵',
    '三排|双排',
    '场均伤害',
    '',
    '助攻',
    '',
    976,
    3,
    '同一传奇在两局里的输出差距，值得结合队伍的落点复盘。',
    { br: true },
  ),
  dota: spec(
    '英雄',
    '影魔|帕克|风暴之灵|主宰|潮汐猎人',
    '中路|优势路|劣势路',
    '每分钟金钱',
    ' GPM',
    '经验 / 分',
    '',
    548,
    650,
    '对照同英雄的金钱、经验和 KDA，检查参战和打钱的取舍。',
    { ratio: 'KDA' },
  ),
  rocket: spec(
    '模式',
    '二对二|三对三|一对一',
    '竞技',
    '进球',
    ' 球',
    '扑救',
    ' 次',
    3,
    2,
    '对比进球与扑救次数，回顾前压后的回防轮转。',
    { ball: true },
  ),
  steam2357570: spec(
    '英雄',
    '猎空|安娜|源氏|士兵76|艾什',
    '竞技|快速比赛',
    '消灭 / 10 分',
    '',
    '阵亡 / 10 分',
    '',
    17,
    5,
    '同英雄下对比消灭与阵亡，判断是否在队友到位前交战。',
  ),
  steam2767030: spec(
    '英雄',
    '月光骑士|蜘蛛侠|海拉|灵蝶|惩罚者',
    '竞技|快速比赛',
    '场均伤害',
    '',
    '最终击杀',
    '',
    16420,
    14,
    '结合英雄类别比较伤害和最终击杀，优先回看击杀转化低的对局。',
  ),
  steam359550: spec(
    '地图',
    '俱乐部会所|俄勒冈乡间屋宅|银行|海岸线',
    '排位|标准',
    '爆头率',
    '%',
    '首杀',
    ' 次',
    49,
    2,
    '同地图下比较爆头率与首杀，回看首次交火的架枪位置。',
  ),
  steam1938090: spec(
    '模式',
    '据点争夺|战术团队竞技|占领战',
    '多人游戏',
    '每分钟得分',
    ' SPM',
    '目标得分',
    '',
    386,
    720,
    '对比不同模式的每分钟得分和目标贡献。',
  ),
  steam1085660: spec(
    '模式',
    '控制|生存|激战',
    '熔炉竞技场',
    '效率',
    '',
    '强能击杀',
    ' 次',
    2,
    4,
    '效率按消灭与助攻之和除以死亡次数，零死亡按一次计算。',
    { efficiency: true },
  ),
  steam1240440: spec(
    '模式',
    '夺旗|强固据点|杀戮之王|占地为王',
    '竞技场',
    '场均得分',
    '',
    '助攻',
    '',
    1860,
    6,
    '比较同类模式的得分与助攻，回看争夺目标时的配合。',
  ),
}
export const supported19 = Object.keys(games19)
export const hasStats19 = (id) => Object.hasOwn(games19, id)
const old = Object.fromEntries(historyRows.map((row) => [row.id, row]))
const factor = [1.19, 0.82, 1.05, 1.12, 0.64, 1.21, 1.07, 0.95, 0.89, 1.15]
const zero = (x) => String(x).padStart(2, '0')
export function getRecord19(id, i, player = 0) {
  const d = games19[id]
  const item = player === 0 ? old[id]?.logs[i] : null
  const index = (i + 3 * player) % 10
  const won = item ? ['胜利', '撤离'].includes(item[3]) : [0, 2, 3, 5, 6, 9].includes(index)
  const f = factor[index]
  const role =
    player === 0 && item && ['cs2', 'val', 'delta'].includes(id)
      ? item[4].split(' · ').at(-1)
      : d.role[(i + player) % d.role.length]
  const mode = id === 'lol' && item ? item[4].split(' · ').at(-1) : d.modes[(index + player) % d.modes.length]
  const kda = item?.[5].match(/(\d+) \/ (\d+) \/ (\d+)/)
  let [kills, deaths, assists] = kda
    ? kda.slice(1).map(Number)
    : [
        Math.round((d.br ? 4 : id === 'lol' || id === 'dota' ? 8 : id === 'delta' ? 3 : 16) * f) +
          (index % 3),
        Math.round((d.br ? 1 : id === 'delta' ? 1 : 9) / f),
        3 + (index % 6),
      ]
  const place = [4, 18, 7, 2, 15, 1, 9, 13, 17, 6][index]
  let score = d.trend?.[index] ?? Math.round(d.baseline * f)
  let extra = Math.round(d.bonus * factor[(index + 6) % 10])
  if (id === 'delta') {
    deaths = won ? 0 : 1
    score = won ? Math.abs(score) : -Math.abs(score)
    extra = won ? score + 28 + index * 3 : 0
  }
  if (id === 'lol') {
    extra = mode === '辅助' ? 1.2 : Math.round((extra + 0.1 * index) * 10) / 10
  }
  if (id === 'apex' || id === 'steam1240440') extra = assists
  if (id === 'steam2767030') extra = Math.min(extra, kills)
  if (d.br) deaths = place === 1 ? 0 : 1
  if (d.ball) {
    kills = score
    assists = index % 3
    deaths = 0
  }
  if (d.efficiency) score = +((kills + assists) / Math.max(1, deaths)).toFixed(2)
  const stamp = item ? item[1] : zero(20 - (index % 3)) + ':' + zero(8 + ((index * 11) % 48))
  return {
    key: 'demo-' + id + '-' + player + '-' + i,
    stamp,
    role,
    mode,
    kills,
    deaths,
    assists,
    score,
    extra,
    won: d.br ? place <= 10 : won,
    result: d.br ? '第 ' + place + ' 名' : id === 'delta' ? (won ? '撤离' : '失利') : won ? '胜利' : '失败',
    order: i,
  }
}
export function finished19(id, match, uid, startedAt, previous = 0) {
  if (!hasStats19(id)) return null
  const base = getRecord19(id, (previous + 2) % 10)
  const row = {
    ...base,
    key: uid,
    stamp: new Date(startedAt).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
    session: true,
  }
  if (!match || !['val', 'lol'].includes(id)) return row
  const { kills, deaths, penta } = match
  if (id === 'lol')
    Object.assign(row, {
      role: '九尾妖狐',
      mode: '中路',
      score: Math.round((100 * (kills + 9)) / (kills + 15)),
      assists: 9,
      extra: 7.2,
    })
  if (id === 'val')
    Object.assign(row, {
      role: '亚海悬城',
      mode: '捷风',
      score: Math.round(kills * 10 + 78),
      extra: 26,
      assists: 7,
    })
  return { ...row, kills, deaths, penta, won: true, result: '胜利' }
}
export function records19(id, plays = [], player = 0) {
  if (!hasStats19(id)) return []
  const sample = Array.from({ length: 10 }, (_, i) => getRecord19(id, i, player))
  const here = player ? [] : plays.filter((r) => r.game === id && r.demo && r.match19).map((r) => r.match19)
  return [...here, ...sample].slice(0, 10)
}
export function previousMatches19(r, plays, limit = 5) {
  const older = plays.filter((x) => x.uid !== r.uid && x.endedAt < r.endedAt)
  return records19(r.game, older).slice(0, limit)
}
export const digits19 = (n) =>
  Number.isInteger(n) ? n.toLocaleString('en-US') : Number(n.toFixed(2)).toString()
export const ratio19 = (k, a, d, kind) => ((k + (kind === 'KDA' ? a : 0)) / Math.max(1, d)).toFixed(2)
export function summary19(id, rows) {
  if (!rows.length) return null
  const d = games19[id],
    n = rows.length
  const sum = (key) => rows.reduce((s, v) => s + v[key], 0)
  const average = (key) => Math.round((sum(key) / n) * 10) / 10
  const rate = Math.round((rows.filter((x) => x.won).length / n) * 100)
  const ratio = d.ratio || 'K/D'
  return [
    [d.br ? '前十率' : d.result || '胜率', rate, '%'],
    d.ball
      ? ['场均助攻', average('assists'), '']
      : id === 'delta'
        ? ['场均击杀', average('kills'), '']
        : [ratio, ratio19(sum('kills'), sum('assists'), sum('deaths'), ratio), ''],
    [d.score, digits19(average('score')), d.unit],
    [d.extra, digits19(average('extra')), d.extraUnit],
  ]
}
export function comparison19(row, history) {
  const group = history.filter((x) => x.key !== row.key)
  if (!group.length) return null
  const avg = group.reduce((acc, x) => acc + x.score, 0) / group.length
  const delta = +(row.score - avg).toFixed(1)
  return { delta, avg: +avg.toFixed(1), count: group.length }
}
