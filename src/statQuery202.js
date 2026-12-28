import { games19, hasStats19 } from './records19.js'
import { spokenNumber202 } from './commentary202.js'

// The question never enters the voice request. Only a supported metric, its
// scope, and the corresponding numeric rows are needed to answer it.
function clean(input) {
  return typeof input === 'string'
    ? input
        .slice(0, 128)
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[\s，。！？、,.?!/]/gu, '')
    : ''
}

export function statScope202(input) {
  const s = clean(input)
  if (/这(?:一|个)?(?:局|把|场)|本[局场]|当前(?:选中)?(?:的)?[局场]|上(?:一)?[把局场]|刚才那[场局把]/.test(s))
    return 'current'
  const n = s.match(/(?:最近|近|前|过去|上|这)?([0-9]+|[一二两三四五六七八九十]+)(?:把|局|场)/)?.[1]
  if (!n) return 'all'
  if (n.includes('十')) return 10
  const count = Number(n) || '零一二三四五六七八九'.indexOf(n.replace('两', '二'))
  return count > 0 ? Math.min(10, count) : 'all'
}

// A scope-only follow-up such as “那最近三把呢” keeps the previous metric.
// A request to coach, mute or switch topics always starts a new intent.
export function followStat202(input, previous) {
  if (!isStatKind202(previous)) return null
  const s = clean(input)
  return /^(?:那|只看|换成|看看|再看)*(?:(?:这|上|刚才那)一?[局把场]|本[场局]|(?:最近|近|前|过去|这)?[0-9一二两三四五六七八九十]+[局把场]|全部|所有场次)(?:的|呢|吧|呗)*$/.test(
    s,
  )
    ? previous
    : null
}

const queries = {
  statWins: /胜率|胜场|赢了?(?:几|多少)(?:局|场|把|次)|几胜|胜负比/,
  statExtract: /撤离率|撤离成功率|成功撤离了?(?:几|多少)|撤离了?(?:几|多少)/,
  statTopTen: /前十率|前10率|进了?几次前(?:十|10)/,
  statTeam: /参团率|参团比|团战参与率|击杀参与率/,
  statHeads: /爆头率|头部命中率/,
  statProfit: /净收益|净利润|净赚|赚了?多少|挣了?多少|亏了?多少|盈亏/,
  statValue: /带出价值|带出(?:来)?了?多少/,
  statACS: /战斗评分|评分多少|acs/,
  statADR: /回合(?:平均|均)?伤害|adr/,
  statDamage: /(?:场均|平均|打了多少|多少)伤害|伤害(?:是|有)?多少/,
  statGPM: /每分钟(?:金钱|金币|经济)|gpm/,
  statFarm: /(?:每|一)分钟(?:补刀|补了?几刀)|分均补刀|补刀每分钟/,
  statGoals: /进球|进了?几个?球/,
  statLine: /几杀几死|击杀和死亡|人头和助攻|击杀和助攻/,
  statKDA: /kda/,
  statKD: /kd|击杀死亡比|击杀比|杀死比/,
  statAssists: /助攻(?:数|多少|有多少|几次|几个|呢|$)|(?:多少|几个?|几次)助攻/,
  statDeaths: /(?:阵亡|死亡)(?:数|次数|多少|几次|呢|$)|死了?(?:多少|几)次|(?:多少|几次)阵亡/,
  statKills:
    /击杀(?:数|量|了?多少|几个|呢|$)|(?:多少|几个?|拿了几)[个次]?(?:击杀|人头|杀)|杀了?(?:几|多少)|人头数|人头(?:呢|$)/,
}

export const isStatKind202 = (kind) =>
  typeof kind === 'string' &&
  (Object.hasOwn(queries, kind) || (kind.endsWith('Avg') && Object.hasOwn(totals, kind.slice(0, -3))))

export function statKind202(input) {
  const s = clean(input)
  if (
    !s ||
    /攻略|建议|提升|提高|(?:怎么|如何)(?:练|打|提|学|上|才能)|上分|时长|玩了多久|复盘|点评|锐评|差评|礼包|礼物|特权|活动|奖励|挑战|静音|别念|报告|准[星心]/.test(
      s,
    ) ||
    /排行榜|最高|最低|连续|全服|全店|对面|对手|队友|今天|昨天|本周|上周|赛季|[0-9一二两三四五六七八九十][天周月年]|(?:首|最终|强能)击杀/.test(
      s,
    )
  )
    return null
  const match = Object.keys(queries).find((key) => queries[key].test(s))
  if (match && /场均|平均/.test(s) && Object.hasOwn(totals, match)) return match + 'Avg'
  return match || null
}

function say(text, tone = 'warm') {
  const speech = text
    .replace('KDA', '击杀助攻死亡比')
    .replace('K/D', '击杀死亡比')
    .replace(/\d+(?:\.\d+)?%?/g, (n) =>
      n.endsWith('%') ? '百分之' + spokenNumber202(+n.slice(0, -1)) : spokenNumber202(+n),
    )
    .replace(/(?<![一二三四五六七八九十百千万零点])二(?=场|次|个)/g, '两')
  return { text, speech, tone }
}

const round = (n) => Math.round(n * 10) / 10
const averages = {
  statTeam: ['参团率', 'score', '%'],
  statHeads: ['爆头率', null, '%'],
  statACS: ['战斗评分', 'score', '分'],
  statADR: ['回合伤害', 'score', '点'],
  statDamage: ['场均伤害', 'score', '点'],
  statGPM: ['每分钟金钱', 'score', ''],
  statFarm: ['补刀 / 分', 'extra', '刀'],
}
const totals = {
  statKills: ['kills', '击杀', '次'],
  statDeaths: ['deaths', '阵亡', '次'],
  statAssists: ['assists', '助攻', '次'],
  statGoals: ['score', '进球', '个'],
  statProfit: ['score', '净收益', '万'],
  statValue: ['extra', '带出价值', '万'],
}

export function statAnswer202(id, rows, kind, other = false) {
  if (
    typeof id !== 'string' ||
    !hasStats19(id) ||
    !Array.isArray(rows) ||
    !rows.length ||
    rows.length > 10 ||
    !isStatKind202(kind) ||
    typeof other !== 'boolean'
  )
    return null
  const d = games19[id]
  const n = rows.length
  for (let i = 0; i < n; i++) if (!rows[i] || typeof rows[i] !== 'object') return null
  const scope = n === 1 ? '这场' : '这' + n + '场'
  const who = other ? '这位玩家' : '你'
  const valid = (field, min = 0, max = 1000000, integer = false) =>
    rows.every((r) => {
      const v = r?.[field]
      return Number.isFinite(v) && v >= min && v <= max && (!integer || Number.isInteger(v))
    })
  const sum = (field) => rows.reduce((acc, r) => acc + r[field], 0)
  if (['statWins', 'statExtract', 'statTopTen'].includes(kind)) {
    const expected = d.br ? 'statTopTen' : id === 'delta' ? 'statExtract' : 'statWins'
    if (kind !== expected || !rows.every((r) => typeof r?.won === 'boolean')) return null
    const wins = rows.filter((r) => r.won).length
    const rate = Math.round((100 * wins) / n)
    const label = d.br ? '前十率' : id === 'delta' ? '撤离率' : '胜率'
    const performance = d.br
      ? wins + '场进了前十'
      : id === 'delta'
        ? '成功撤离' + wins + '次'
        : '赢了' + wins + '场'
    const tone = wins === n ? 'cheer' : wins === 0 ? 'comfort' : 'warm'
    if (n === 1) return say('只看这1场，' + who + '的' + label + '是' + rate + '%。', tone)
    return say(scope + who + performance + '，' + label + '是' + rate + '%。', tone)
  }
  if (kind === 'statLine') {
    if (d.ball || !['kills', 'deaths', 'assists'].every((k) => valid(k, 0, 10000, true))) return null
    return say(
      scope +
        who +
        (n === 1 ? '' : '合计') +
        sum('kills') +
        '杀，' +
        sum('deaths') +
        '死，' +
        sum('assists') +
        '次助攻。',
    )
  }
  if (kind === 'statKDA' || kind === 'statKD') {
    const assists = kind === 'statKDA'
    if (
      d.ball ||
      !['kills', 'deaths', ...(assists ? ['assists'] : [])].every((k) => valid(k, 0, 10000, true))
    )
      return null
    const deaths = sum('deaths')
    const ratio = ((sum('kills') + (assists ? sum('assists') : 0)) / Math.max(1, deaths)).toFixed(2)
    const note = deaths ? '的' : '没阵亡，按1次算，'
    return say(scope + who + note + (assists ? 'KDA' : 'K/D') + '是' + ratio + '。')
  }
  if (Object.hasOwn(averages, kind)) {
    const [name, fixed, unit] = averages[kind]
    const field = fixed || (name === d.score ? 'score' : 'extra')
    if (d[field] !== name || !valid(field, 0, unit === '%' ? 100 : 1000000)) return null
    const value = n === 1 ? +sum(field).toFixed(2) : round(sum(field) / n)
    const label = name.replace(/^场均/, '')
    const mean = n === 1 ? '' : '平均'
    if (kind === 'statFarm') return say(scope + who + mean + '每分钟补了' + value + '刀。')
    if (kind === 'statGPM') return say(scope + who + mean + '每分钟赚了' + value + '金币。')
    return say(scope + who + '的' + mean + label + '是' + value + unit + '。')
  }
  const average = kind.endsWith('Avg')
  const key = average ? kind.slice(0, -3) : kind
  if (!Object.hasOwn(totals, key)) return null
  const [field, label, unit] = totals[key]
  const money = unit === '万'
  if (money && id !== 'delta') return null
  if (key === 'statGoals' ? !d.ball : d.ball && key !== 'statAssists') return null
  if (!valid(field, key === 'statProfit' ? -10000 : 0, 10000, !money)) return null
  const raw = sum(field) / (average ? n : 1)
  const amount = money ? +raw.toFixed(2) : round(raw)
  if (money && Math.abs(amount) >= 10000) return null
  const manner = n === 1 ? '' : average ? '场均' : '一共'
  if (key === 'statProfit') {
    const result = amount < 0 ? '净亏' : '净赚'
    if (!amount) return say(scope + '算下来，' + who + '刚好回本，净收益是0。')
    return say(
      scope + who + manner + result + Math.abs(amount) + '万哈夫币。',
      amount < 0 ? 'comfort' : 'cheer',
    )
  }
  const verb = key === 'statValue' ? '带出' : label
  if (key === 'statKills') return say(scope + who + manner + '拿了' + amount + '个击杀。')
  return say(scope + who + manner + verb + amount + unit + (money ? '哈夫币' : '') + '。')
}
