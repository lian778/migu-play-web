import { comparison19, games19, hasStats19 } from './records19.js'

// One source sentence for the caption and the recording. Avoid reading a score
// as a serial number, or a difference in percentage points as a percentage.
const digits = '零一二三四五六七八九'
const place = ['', '十', '百', '千']
function readBlock(n) {
  let out = ''
  const parts = String(n)
  for (let i = 0; i < parts.length; i++) {
    const digit = parts[i]
    const position = parts.length - i - 1
    if (digit === '0') out += '零'
    else out += digits[Number(digit)] + place[position]
  }
  return out.replace(/零+/g, '零').replace(/零$/, '')
}

export function spokenNumber202(n) {
  if (!Number.isFinite(n) || Math.abs(n) > 1e8) return ''
  const value = Math.abs(+n.toFixed(2))
  const sign = n < 0 && value ? '负' : ''
  if (value === 1e8) return sign + '一亿'
  const [integer, decimal] = String(value).split('.')
  const high = Math.floor(integer / 10000)
  const low = integer % 10000
  const bridge = high && low && low < 1000 ? '零' : ''
  const whole = (high ? readBlock(high) + '万' : '') + bridge + readBlock(low)
  const tail = decimal ? '点' + [...decimal].map((d) => digits[Number(d)]).join('') : ''
  return sign + (whole || '零').replace(/^一十/, '十') + tail
}

function speak(text, tone) {
  const speech = text.replace(/-?\d+(?:\.\d+)?%?/g, (match, at) => {
    if (match.endsWith('%')) return '百分之' + spokenNumber202(Number(match.slice(0, -1)))
    if (match === '2' && /^[局场次个人]/.test(text[at + 1])) return '两'
    return spokenNumber202(Number(match))
  })
  return { text, speech, tone }
}

// Captions may use only these numbers, never free text from a player, a record
// or an external provider. A missing secondary metric must not turn into zero.
const valid = (n) => Number.isFinite(n) && Math.abs(n) <= 1e6
const number = (n) => (valid(n) && n >= 0 ? +n.toFixed(2) : null)
const count = (n) => (Number.isInteger(n) ? number(n) : null)

function gap(cmp, unit) {
  const others = cmp.count === 1 ? '另一局' : '另外' + cmp.count + '局'
  if (!cmp.delta) return '跟' + others + (cmp.count === 1 ? '持平' : '的均值持平')
  const suffix = unit === '点' && !Number.isInteger(cmp.delta) ? '' : unit
  const degree = cmp.delta > 0 ? '高了' : '低了'
  return '比' + others + (cmp.count === 1 ? '' : '平均') + degree + Math.abs(cmp.delta) + suffix
}

function league(r, cmp, coaching, other) {
  const { score, assists, extra, penta, won } = r
  const rate = '参团率' + score + '%'
  const owner = other ? '这位' : ''
  if (coaching) {
    if (extra !== null && extra >= 7 && score < 55)
      return speak(owner + '每分钟补' + extra + '刀。下次收完线，先瞄一眼河道再回城。', 'coach')
    if (score < 65) return speak(owner + rate + '。下次打龙，咱提前一波清线，往河道靠。', 'coach')
    if (assists >= 15)
      return speak(owner + assists + '次助攻。下次大招留一手，看看能不能顺便保住后排。', 'coach')
    if (score >= 80) return speak(owner + rate + '。下次打龙前先把线推进去，别白亏一波兵。', 'coach')
    if (extra !== null && extra < 3)
      return speak(owner + rate + '。下回要抢视野，先等队友一起进河道。', 'coach')
    const first = assists ? owner + '拿了' + assists + '次助攻' : owner + rate
    return speak(first + '。下次接团前，先看队友跟不跟得上。', 'coach')
  }
  if (penta && (r.kills === null || r.kills >= 5))
    return speak(
      owner + '五杀！' + rate + '。' + (other ? '这局值得翻出来看看。' : '先别关，截图了没？'),
      won ? 'cheer' : 'warm',
    )
  const start = owner + rate
  if (won && score === 100) return speak(start + '！全队每一次击杀都有份，这全勤奖得发。', 'cheer')
  if (won && assists >= 15)
    return speak(owner + assists + '次助攻，' + rate + '。这么多助攻，队友谢得过来吗？', 'tease')
  if (won && score >= 80 && cmp?.delta >= 10)
    return speak(start + '，' + gap(cmp, '个百分点') + '。住团里啦？', 'tease')
  if (cmp && (won || cmp.delta > 0))
    return speak(
      start +
        '，' +
        gap(cmp, '个百分点') +
        (!won ? '。输了也别小看这把。' : cmp.delta > 0 ? '，真忙啊！' : '。这局拿下了！'),
      !won ? 'comfort' : cmp.delta > 0 ? 'cheer' : 'warm',
    )
  if (assists && assists >= 10)
    return speak(
      owner +
        '拿了' +
        assists +
        '次助攻，' +
        rate +
        '。' +
        (won ? '这把没少帮忙啊！' : '这个助攻数可不丢人。'),
      won ? 'cheer' : 'comfort',
    )
  if (extra !== null && extra >= 7 && score < 50)
    return speak(
      owner + '每分钟补' + extra + '刀，' + rate + '。兵线和团战，真难选啊。',
      won ? 'tease' : 'comfort',
    )
  return speak(
    start +
      '。' +
      (score >= 70
        ? '峡谷里哪儿热闹，哪儿就有' + (other ? '这位' : '你') + '呀！'
        : '想多赶上几次团，先看看队友往哪儿走。'),
    won ? 'warm' : 'comfort',
  )
}

function shooter(r, cmp, coaching, other, val) {
  const { score, extra, kills, deaths, won } = r
  const accurate = extra !== null && extra >= (val ? 25 : 50)
  const exposed = kills !== null && deaths !== null && kills < deaths
  const metric = val ? '战斗评分' : '回合均伤'
  const value = metric + score + (val ? '分' : '点')
  const owner = other ? '这位' : ''
  if (coaching) {
    if (exposed)
      return speak(owner + '这把阵亡' + deaths + '次。下把跟队友隔一个身位，他先打，咱补枪。', 'coach')
    const head = extra !== null ? '爆头率' + extra + '%' : value
    if (won && kills >= 20 && deaths === 0)
      return speak(owner + kills + '杀，一次没倒。下一把也给自己留个能撤的角度。', 'coach')
    if (!accurate && extra !== null && extra < (val ? 22 : 40))
      return speak(owner + head + '。下把先别急着扫，试试停稳再点两枪。', 'coach')
    const tip = accurate
      ? '下次拿到首杀，马上换个架枪位，别等人来补。'
      : '下一局就练一件事，出掩体前，准星先放头线。'
    return speak(owner + head + '。' + tip, 'coach')
  }
  const first = kills === null ? owner + value : owner + kills + '杀'
  if (kills > 0 && deaths === 0)
    return speak(first + '，一次没倒。' + value + '，这条命可真值钱。', won ? 'cheer' : 'warm')
  if (cmp && !exposed) {
    const change = (kills === null ? '' : metric) + gap(cmp, val ? '分' : '点')
    let end = '。赢了就好！'
    if (!won) end = cmp.delta > 0 ? '。输了也有亮点。' : '。别跟一场输赢较劲。'
    else if (kills === 19) end = '。差一杀就二十啦！'
    else if (kills === 20 && cmp.delta > 0) end = '。鼠标烫手了吧？'
    else if (cmp.delta > 0)
      end = other ? '。手感真烫啊！' : accurate && kills >= 20 ? '。这叫没手感？' : '。可以啊！'
    return speak(first + '，' + change + end, !won ? 'comfort' : cmp.delta > 0 ? 'cheer' : 'warm')
  }
  if (exposed)
    return speak(
      first +
        '，阵亡' +
        deaths +
        '次。' +
        (won ? '好在这局拿下了，下一把试试多打补枪。' : '这把先放下，下局咱找个人一起进点。'),
      won ? 'warm' : 'comfort',
    )
  if (extra !== null)
    return speak(
      first +
        '，爆头率' +
        extra +
        '%。' +
        (accurate && won ? '这准星是粘在头上了吧？' : '回看的时候，留意一下第一枪。'),
      won ? (accurate ? 'tease' : 'warm') : 'comfort',
    )
  return speak(owner + value + '。想看枪法，咱再看看首轮交火。', 'warm')
}

function extraction(r, cmp, coaching, other) {
  const { score, extra } = r
  const owner = other ? '这位' : ''
  if (score < 0 && score > -30)
    return speak(
      owner +
        '这趟亏了' +
        Math.abs(score) +
        '万。' +
        (coaching ? '下次把撤离路线先想好，再决定走哪条路搜。' : '先缓缓，下局咱可别上头。'),
      coaching ? 'coach' : 'comfort',
    )
  if (score < 0)
    return speak(
      owner +
        '这趟亏了' +
        Math.abs(score) +
        '万。' +
        (coaching ? '下局先给装备定个预算，回本就撤。' : '别急着翻本，仓库里的家底先留着。'),
      coaching ? 'coach' : 'comfort',
    )
  if (!score)
    return speak(
      owner +
        '这把净收益是0，刚好回本。' +
        (coaching ? '下次先看投入，再定撤离线。' : '这趟算是免费逛了一圈。'),
      coaching ? 'coach' : 'warm',
    )
  const profit = '净赚' + score + '万'
  if (coaching && score < 100)
    return speak(owner + '这趟' + profit + '。下回给背包定个数，装够了就走。', 'coach')
  if (coaching) return speak(owner + '这趟' + profit + '。下把贵的先放安全箱，再决定要不要接架。', 'coach')
  if (extra >= 100 && extra >= score && score < 100)
    return speak(owner + '带出' + extra + '万，扣完投入还剩' + score + '万。可以加个鸡腿啦！', 'cheer')
  if (cmp && cmp.delta > 0 && score < 100)
    return speak(owner + profit + '，' + gap(cmp, '万') + '。这趟没白跑！', 'warm')
  if (cmp && cmp.delta > 0)
    return speak(owner + profit + '，' + gap(cmp, '万') + '。仓库还塞得下吗？', 'tease')
  if (extra !== null && extra >= score)
    return speak(
      owner +
        '带出' +
        extra +
        '万，' +
        profit +
        '。' +
        (score >= 100 ? '这包我都想帮忙拎了！' : '落袋的才叫存款嘛。'),
      score >= 100 ? 'cheer' : 'warm',
    )
  return speak(owner + '这趟' + profit + '。进了仓库，这下才算踏实了。', 'warm')
}

// Each game has its own metric, comparison unit, and a follow-up decision.
const notes = {
  naraka: [
    '打了#点伤害',
    '点',
    '撑了#分钟',
    '进了前十，刀挺忙啊！',
    '下次进场留个钩锁，给自己留条退路。',
    '下次先等对面交了闪避，再试着追击。',
  ],
  pubg: [
    '打了#点伤害',
    '点',
    '活了#分钟',
    '挤进前十了，漂亮！',
    '下次转移先找车，别跟毒圈赛跑。',
    '下次进圈先看掩体，再决定接不接这波枪。',
  ],
  apex: [
    '打了#点伤害',
    '点',
    '拿了#次助攻',
    '前十到手，这把有看头！',
    '下次落地别离队友太远，够得着补枪就好。',
    '下次破甲先报点，等队友一起压上去。',
  ],
  dota: [
    '每分钟进账#金',
    '金',
    '每分钟拿了#点经验',
    '这钱包挺忙啊！',
    '下次刷钱前，先看看哪条线能安全收。',
    '下个大件到手，先看看队友能不能一起推塔。',
  ],
  rocket: [
    '进了#个球',
    '球',
    '扑救了#次',
    '拿下这场球了！',
    '下次前压前，先看看身后有没有人补位。',
    '下次打完门就回防，给队友让出射门角度。',
  ],
  steam2357570: [
    '每十分钟消灭#人',
    '人',
    '每十分钟阵亡#次',
    '这局拿下了，辛苦啦！',
    '下次复活等队友到齐，咱再出门。',
    '下次准备开大，先看队友能不能跟上。',
  ],
  steam2767030: [
    '打了#点伤害',
    '点',
    '拿到#次最终击杀',
    '这局拿下了！',
    '下次开打先跟队友说好，咱们先集火谁。',
    '下次追残血之前，先看一眼队友的位置。',
  ],
  steam359550: [
    '爆头率#%',
    '个百分点',
    '拿了#次首杀',
    '这局拿下，手感来了呀！',
    '下一局先探点，再把准星架到头线。',
    '下次打完一枪换个角度，别让人预瞄到。',
  ],
  steam1938090: [
    '每分钟拿#分',
    '分',
    '目标得分#分',
    '这把拿下，记上一笔！',
    '下次进点前先清一下侧面。',
    '下次换点提前动身，先占个好位置。',
  ],
  steam1085660: [
    '效率是#',
    '',
    '拿了#次强能击杀',
    '这局拿下了！',
    '下次别急着追，先回掩体把盾养好。',
    '下次跟队友架同个方向，试试一起集火。',
  ],
  steam1240440: [
    '这把拿了#分',
    '分',
    '拿了#次助攻',
    '这把到手，漂亮！',
    '下把交火先找掩体，护盾回满再露头。',
    '下次看队友打谁，跟上去补一枪。',
  ],
}

function otherGame(id, r, cmp, coaching, other) {
  const [metric, unit, secondary, celebration, hold, push] = notes[id]
  const first = (other ? '这位' : '') + metric.replace('#', r.score)
  const detail = r.extra === null ? '' : secondary.replace('#', r.extra)
  const ahead = cmp && cmp.delta > 0
  if (coaching)
    return speak(
      (detail && !ahead ? (other ? '这位' : '') + detail : first) +
        '。' +
        (ahead || (!cmp && r.won) ? push : hold),
      'coach',
    )
  const second = cmp ? gap(cmp, unit) : detail
  if (r.won && id === 'rocket' && r.score >= 3 && r.extra > 0)
    return speak(first + '，还' + detail + '。两个球门都得管啊？', 'tease')
  const end = r.won ? celebration : games19[id].br ? '没进前十，咱再试试。' : '一局而已，别泄气。'
  const tone = !r.won ? 'comfort' : ahead ? 'cheer' : 'warm'
  const comparison = speak(first + (second ? '，' + second : '') + '。' + end, tone)
  // A pair of five-digit damage numbers sounds better in the chart than spoken.
  if (detail && comparison.speech.length > 36)
    return speak(first + '，' + detail.replace(/^每分钟拿了/, '还有') + '。' + end, tone)
  return comparison
}

export function commentary202(id, active, rows = [], kind = 'roast', other = false) {
  if (typeof id !== 'string' || !hasStats19(id) || !['coach', 'roast'].includes(kind)) return null
  if (!Array.isArray(rows)) return null
  const selected = active || rows[0]
  const validScore = (s) => valid(s) && (id === 'delta' || s >= 0) && (games19[id].unit !== '%' || s <= 100)
  if (!validScore(selected?.score)) return null
  const extra = number(selected.extra)
  const r = {
    score: +selected.score.toFixed(2),
    kills: count(selected.kills),
    deaths: count(selected.deaths),
    assists: count(selected.assists),
    extra: games19[id].extraUnit === '%' && extra > 100 ? null : extra,
    won: selected.won === true,
    penta: selected.penta === true,
  }
  if (typeof selected.won !== 'boolean' && id !== 'delta') return null
  const cmp = comparison19(
    selected,
    rows.filter((row) => validScore(row?.score)),
  )
  const coaching = kind === 'coach'
  if (id === 'lol') return league(r, cmp, coaching, other)
  if (id === 'val' || id === 'cs2') return shooter(r, cmp, coaching, other, id === 'val')
  if (id === 'delta') return extraction(r, cmp, coaching, other)
  return otherGame(id, r, cmp, coaching, other)
}
