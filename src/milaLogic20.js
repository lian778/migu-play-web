import { games19, comparison19, digits19 } from './records19.js'

// Intents are inferred locally. Never send a name, match history or prompt off the seat.
const examples = {
  roast: [
    '战绩 评价我这把 锐评 嘴毒 点评 吐槽 吐个槽',
    '我打得怎么样 上一把 数据分析 喷我 复盘 夸夸我',
    '我厉不厉害 我厉害吗 玩得如何 这局如何 帮我看看刚才的表现 我的表现 战斗记录',
  ],
  review: [
    '差评 差评集锦 劝退 不推荐 评价怎么样 黑点 避雷 吐槽游戏 云避坑',
    '玩家怎么说 steam评价 steam评论 steam 玩家评论 玩家评价 缺点 槽点 好玩吗 值得买吗 值得玩吗 这游戏怎么样',
  ],
  gift: [
    '领取礼包 发个礼物 给点福利 有啥能领的 送我点东西 礼物 拿奖励 白嫖',
    '免费领 礼包 送我一个 领券 有什么好东西 能送我啥 还有什么礼 可以领什么',
  ],
  squad: ['开黑 组队 缺人 找人 找队友 双排 想找个搭子 约人 一起玩 单排好累 有没有人陪我玩'],
  services: ['服务中心 账号租赁 陪玩 游戏租号 加速器 怎么加速 找陪练'],
  hi: ['你好 在吗 你是谁 打招呼 你能干嘛 你能做什么 自我介绍 哈喽 嗨 你好呀 hello hi 米辣 早上好'],
  thanks: ['谢谢 谢啦 谢谢米辣 爱你 多谢 感谢 好耶'],
  coach: ['怎么提升 技巧 怎么练习 怎么进步 给点建议 教教我 怎么练 教我上分 提分 怎么打'],
}
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/gu, '')
function features(text) {
  const words = new Map()
  for (const term of text.split(/\s+/)) {
    const s = clean(term)
    for (const len of [1, 2, 3])
      for (let i = 0; i + len <= s.length; i++) {
        const k = s.slice(i, i + len)
        words.set(k, Math.sqrt(len) * (len === 1 ? 0.4 : 1))
      }
  }
  return words
}
const corpus = Object.entries(examples).flatMap(([key, list]) =>
  list
    .join(' ')
    .split(' ')
    .map((s) => [key, features(s)]),
)
const freq = new Map()
for (const [, doc] of corpus) for (const k of doc.keys()) freq.set(k, (freq.get(k) || 0) + 1)
function vector(text) {
  let length = 0
  const result = []
  for (const [k, n] of text) {
    const v = n * Math.log(1 + corpus.length / (freq.get(k) || 1))
    result.push([k, v])
    length += v * v
  }
  return new Map(result.map(([k, v]) => [k, v / Math.sqrt(length)]))
}
const encoded = corpus.map(([key, doc]) => [key, vector(doc)])
export function intent20(input) {
  const s = clean(input).replace(/^米辣(?=.)/, '')
  if (!s) return 'help'
  if (/差评|避雷|劝退|不推荐|steam评论|好玩吗|值得[买玩]/.test(s)) return 'review'
  if (/礼包|礼物|送我|福利|领券|白嫖|给我.*礼/.test(s)) return 'gift'
  if (/租号|陪玩|陪练|加速/.test(s)) return 'services'
  if (
    /战绩|复盘|锐评|这把|刚才那局|这局|上一局|上把|上一把|喷我|夸我|点评|分析|数据|吐槽|打得|打的如何/.test(s)
  )
    return 'roast'
  if (/组队|队友|开黑|双排|搭子/.test(s)) return 'squad'
  if (/谢/.test(s)) return 'thanks'
  const v = vector(features(s))
  let best = 0.37,
    answer = 'help'
  for (const [intent, doc] of encoded) {
    let score = 0
    for (const [k, n] of doc) score += n * (v.get(k) || 0)
    if (score > best) {
      best = score
      answer = intent
    }
  }
  return answer
}
export function resolve20(input, catalog, current) {
  const s = clean(input)
  const choices = catalog.flatMap((g) =>
    [
      g.name,
      g.en,
      g.id,
      ...(g.alias || []),
      ...({
        val: ['瓦', '瓦罗兰特'],
        lol: ['撸啊撸', '联盟'],
        delta: ['三角洲'],
        steam2358720: ['黑神话', '悟空'],
      }[g.id] || []),
    ]
      .filter(Boolean)
      .map(clean)
      .filter((k) => k.length >= 2 || k === '瓦')
      .map((k) => [k, g.id]),
  )
  const found = choices.filter(([k]) => s.includes(k)).sort(([a], [b]) => b.length - a.length)[0]
  const id = found?.[1] || current
  const rest = found ? s.replace(found[0], '') : s
  return { id, kind: rest ? intent20(rest) : 'hi' }
}

// Compare just the selected match against the visible subset. Never mix the demo history and OpenDota.
export function roast20(id, active, rows = []) {
  const d = games19[id],
    r = active || rows[0]
  if (!d || !r || !Number.isFinite(r.score)) return null
  const cmp = comparison19(r, rows)
  const metric = d.score.replace(/^场均/, '')
  const val = digits19(r.score) + d.unit
  const good = cmp && cmp.delta > 0
  let key = good && r.won ? 'win' : !r.won && !d.br && !d.ball ? 'lose' : 'coach'
  if (id === 'lol') {
    if (r.penta) key = 'lol'
    else if (r.score >= 65) key = 'team'
    else if (r.score < 50 && r.extra >= 7) key = 'farm'
  } else if (id === 'delta') key = 'delta'
  else if (id === 'val' || id === 'cs2') {
    if (r.kills === 20) key = 'val'
    else if (r.kills < r.deaths && r.extra < 22) key = 'valdown'
    else if ((id === 'val' && r.extra >= 25) || (id === 'cs2' && r.extra >= 50)) key = 'boom'
    else if (id === 'val' && good && r.won) key = 'aim'
  }
  let fact = metric + ' ' + val
  if (['val', 'cs2'].includes(id))
    fact = r.kills + ' 杀 ' + r.deaths + ' 死，爆头率 ' + r.extra + '%，' + fact
  if (id === 'lol')
    fact = (r.penta ? '五杀 · ' : '') + [r.kills, r.deaths, r.assists].join(' / ') + '，' + fact
  if (id === 'delta') fact = r.result + ' · 带出 ' + digits19(r.extra) + ' 万，' + fact
  const gap = cmp?.delta
  const deltaText = gap
    ? (gap > 0 ? '高 ' : '低 ') + digits19(Math.abs(gap)) + (d.unit === '%' ? ' 个百分点' : d.unit)
    : '持平'
  const contrast = cmp
    ? metric + '比其余 ' + cmp.count + ' 场均值' + deltaText + '。'
    : '只有这一场，先不做横向比较。'
  const pose = ['win', 'lol', 'aim', 'val', 'boom'].includes(key)
    ? 'win'
    : ['lose', 'valdown', 'farm', 'delta'].includes(key)
      ? 'laugh'
      : 'idle'
  let tip = d.tip
  if (id === 'val' || id === 'cs2')
    tip =
      r.kills < r.deaths
        ? '下一把别单摸。跟着队友隔一个身位进点，等对面开第一枪再补。'
        : r.extra >= (id === 'val' ? 25 : 50)
          ? '枪够准了。下次拿到首杀，马上换个架枪位，让想补枪的先扑个空。'
          : '下一把试试先把准星放头线，再横移出掩体。只练急停后第一发。'
  if (id === 'lol')
    tip =
      r.score >= 65
        ? '参团没问题。下次小龙刷新前，先推中线再进河道，别让兵白白进塔。'
        : '下一把把镜头给河道。队友要打资源团，提前一波清线往那边靠。'
  if (id === 'delta')
    tip =
      r.score <= 0
        ? '下把出发前先定装备预算，背包回本就往撤离点靠，别把路费也交了。'
        : '给自己定个撤离线。贵重物资先进安全箱，再决定要不要去下一个热点。'
  return { key, pose, fact: r.role + ' · ' + fact, contrast, tip }
}
