import { isStatKind202 } from './statQuery202.js'
import { games19, comparison19, digits19 } from './records19.js'
import { lines20 } from './lines20.js'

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
export function intent20(input, named = false) {
  const s = clean(input).replace(/^米辣(?=.)/, '')
  if (!s) return 'help'
  // Commands with side effects are explicit only. Fuzzy matches never change sound or claim a gift.
  if (
    /^(?:请|麻烦|帮我|你|先|给我)*(?:静音|别(?:再)?(?:说话|说|念|读|播报|出声)|不要(?:再)?(?:说话|说|念|读|播报|出声)|(?:关闭?|停掉|停止)(?:你的|米辣的?)?(?:声音|语音播报|语音|朗读|播报))(?:了|吧|啦|一下|谢谢)*$/.test(
      s,
    )
  )
    return 'mute'
  if (/(?:别|不用|不想|不要|不需要)(?:再)?(?:帮我|给我)?(?:领|送|找|租|开启|加速)/.test(s)) return 'help'
  if (
    /我的(?:游戏)?(?:礼包|礼物)|礼包(?:记录|背包|仓库)|已领取|领过|领到的|领取记录|领了什么|领了啥|(?:领的|收到的|送的).*(?:在哪|去哪里|去哪了|怎么用)/.test(
      s,
    )
  )
    return 'wallet'
  if (
    /^(?:的)?报告(?:呢)?$|(?:赛后|退游|性能|对局|游戏|帧数|战绩)报告|跑分|赛后总结|(?:查看|看看|这把|上局|上把|上一局|上次|我的).*报告/.test(
      s,
    )
  )
    return 'report'
  if (
    /(?:游戏|游玩|累计|在线|我的|上机)时长|游戏时间|(?:玩|上机)(?:了|过)?(?:多久|多长时间|多少个?小时|几个?小时)|^的?时长/.test(
      s,
    )
  )
    return 'time'
  if (/特权|网吧权益|全英雄/.test(s)) return 'pass'
  if (/改枪(?:码|代码)?|配枪|准[心星]|攻略|瞄准码/.test(s)) return 'guide'
  if (/吐槽游戏|玩家评价|差评|避雷|劝退|不推荐|steam(?:评价|评论)|好玩吗|值得[买玩]/.test(s)) return 'review'
  if (/礼包|礼物|送我|福利|领券|白嫖|给我.*礼/.test(s)) return 'gift'
  if (/租号|租(?:个|一个)?(?:账号|帐号|号)|账号租赁/.test(s)) return 'rent'
  if (/陪玩|陪练/.test(s)) return !named && s === '找陪玩' ? 'services' : 'play'
  if (/加速|网络提速/.test(s)) return 'boost'
  if (/怎么(?:才能)?上分|如何上分|教我上分|上分技巧|上分建议|怎么练|怎么提升|给点建议|怎么打/.test(s))
    return 'coach'
  if (
    /战绩|复盘|锐评|这把|玩得怎么样|刚才那局|这局|上一局|上把|上一把|喷我|夸我|点评|分析|数据|吐槽|打得|打的如何/.test(
      s,
    )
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
const topics = new Set([
  'gift',
  'review',
  'roast',
  'coach',
  'squad',
  'services',
  'pass',
  'guide',
  'play',
  'rent',
  'boost',
  'report',
  'time',
])
const aliases = {
  val: ['瓦', '瓦罗兰特'],
  lol: ['撸啊撸', '联盟'],
  delta: ['三角洲'],
  steam2358720: ['黑神话', '悟空'],
}
const names = new WeakMap()
function namesFor(catalog) {
  if (!names.has(catalog)) {
    const list = catalog.flatMap((g) =>
      [
        ...new Set(
          [g.name, g.en, g.id, ...(g.alias || []), ...(aliases[g.id] || [])].filter(Boolean).map(clean),
        ),
      ]
        .filter((k) => (k.length > 1 || k === '瓦') && k !== '英雄')
        .map((k) => [k, g.id]),
    )
    names.set(
      catalog,
      list.sort(([a], [b]) => b.length - a.length),
    )
  }
  return names.get(catalog)
}

export function resolve20(input, catalog, current, previousKind) {
  const s = clean(input)
  const english = new Set(input.toLowerCase().match(/[a-z0-9]+/g))
  const found = namesFor(catalog).find(([name]) => {
    const at = s.indexOf(name)
    if (at < 0) return false
    // Short English aliases (OW, CS, VAL) must not match unrelated words like "show" or "value".
    if (/^[a-z0-9]+$/.test(name)) {
      const before = s[at - 1] || ''
      const after = s[at + name.length] || ''
      return english.has(name) || !/[a-z0-9]/.test(before + after)
    }
    if (name === '瓦' && /瓦片|千瓦|瓦特|瓦斯|瓦解|瓦房|瓦罐/.test(s)) return false
    return true
  })
  if (!found) return { id: current, kind: intent20(s) }
  const [name, id] = found
  const [before, after] = [s.slice(0, s.indexOf(name)), s.slice(s.indexOf(name) + name.length)]
  // Only a clear change of game inherits the previous topic. Never repeat a transaction or mute.
  if (
    /^(?:米辣)?(?:那|再|也|请|帮我|给我|换成|换到|换个|切到|切换到|看看|看下|看一下)*$/.test(before) &&
    /^(?:的)?(?:呢|吧|呗|也来一个|也看看)?$/.test(after)
  ) {
    const topic = previousKind === 'sent' ? 'gift' : previousKind === 'library' ? 'time' : previousKind
    return { id, kind: topics.has(topic) || isStatKind202(topic) ? topic : 'hi' }
  }
  return { id, kind: intent20(before + after, true) }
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
    : ['valdown', 'farm', 'delta'].includes(key)
      ? 'laugh'
      : 'idle'
  let tipKey = 'tipGeneral'
  if (id === 'val' || id === 'cs2') {
    const highAccuracy = r.extra >= (id === 'val' ? 25 : 50)
    tipKey = r.kills < r.deaths ? 'tipTrade' : highAccuracy ? 'tip' : 'tipAim'
  }
  if (id === 'lol') tipKey = r.score >= 65 ? 'tipRiver' : 'tipMap'
  if (id === 'delta') tipKey = r.score <= 0 ? 'tipSave' : 'tipLeave'
  const tip = tipKey === 'tipGeneral' ? d.tip : lines20[tipKey]
  return { key, pose, fact: r.role + ' · ' + fact, contrast, tip, tipKey }
}
