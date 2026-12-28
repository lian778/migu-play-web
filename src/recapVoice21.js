import { spokenNumber202 } from './commentary202.js'
import { score18 } from './eventScore18.js'

// A round ID is only used to match local receipts. The speech API never gets
// it, an event/member ID, other players' scores or a free-form sentence.
export function recapPacket21(r, event, award) {
  const m = r?.match19
  if (!m || !['val', 'lol'].includes(r.game)) return null
  const { kills, deaths, assists, score, penta } = m
  const packet = { kind: 'recap21', id: r.game, kills, deaths, assists, score, penta, activity: null }
  const start = r.inPlay?.challenge
  if (
    !r.uid ||
    !start?.id ||
    (m.key != null && m.key !== r.uid) ||
    kills !== start.kills ||
    deaths !== start.deaths ||
    penta !== start.penta
  )
    return packet

  // A settled reward survives event expiry or a subsequent pause. An event
  // with changed rules must never be used to speculate on an old match.
  const paid = award?.id === r.uid && award.event === start.id && award.game === r.game
  const live =
    event?.id === start.id &&
    event.version === start.version &&
    event.game === r.game &&
    event.active !== false &&
    !event.expired
  if (!paid && !live) return packet
  const { rule, target, cents } = paid ? award : event
  const attempt = live && event.myAttempts21?.find((a) => a.id === r.uid && a.score === score18(event, m))
  const rank =
    live && event.board && (rule !== 'penta' || penta) && (attempt || paid)
      ? (event.rows?.find((row) => row.me === true)?.rank ?? null)
      : null
  // The rank belongs to the player's current best, not necessarily this round.
  const status = paid ? 'paid' : event.earned ? 'taken' : event.remaining === 0 ? 'full' : 'open'
  const improved = attempt?.bestBefore != null && attempt.score > attempt.bestBefore && rule !== 'penta'
  packet.activity = { rule, target, cents, status, submitted: paid || !!attempt, rank, improved }
  return packet
}

const exact = (value, keys) =>
  value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).length === keys.length &&
  keys.every((k) => Object.hasOwn(value, k))
const integer = (n, low, high) => Number.isInteger(n) && n >= low && n <= high
const metric = (n, low, high) => Number.isFinite(n) && n >= low && n <= high && +n.toFixed(2) === n

function validActivity(packet, a) {
  if (!exact(a, ['rule', 'target', 'cents', 'status', 'submitted', 'rank', 'improved'])) return false
  const { rule, target, cents, status, submitted, rank, improved } = a
  const supported =
    (rule === 'penta' && target === 1) ||
    (rule === 'kills' && integer(target, 1, 100)) ||
    (rule === 'kd' && metric(target, 0.1, 30))
  if (
    !supported ||
    !integer(cents, 100, 100000) ||
    cents % 100 !== 0 ||
    !['paid', 'taken', 'full', 'open'].includes(status) ||
    typeof submitted !== 'boolean' ||
    typeof improved !== 'boolean' ||
    (improved && (!submitted || rule === 'penta' || !score18(a, packet))) ||
    (rank !== null && (!submitted || !integer(rank, 1, 1000000) || (rule === 'penta' && !packet.penta)))
  )
    return false
  const qualified = score18(a, packet) >= target
  if (status === 'paid') return submitted && qualified
  return !(status === 'open' && submitted && qualified)
}

function line(text, tone) {
  const speech = text.replace(/\d+(?:\.\d+)?%?/g, (part, i) => {
    if (part.endsWith('%')) return '百分之' + spokenNumber202(Number(part.slice(0, -1)))
    if (part === '2' && /[次个元]/.test(text[i + 1])) return '两'
    return spokenNumber202(Number(part))
  })
  return { text, speech: speech.replaceAll('K/D ', '击杀死亡比是'), tone }
}

function matchOnly(p) {
  if (p.id === 'lol') {
    if (p.penta) return line('五杀！参团率' + p.score + '%。快说，刚才谁喊得最大声？', 'cheer')
    if (p.assists >= 10)
      return line(p.assists + '次助攻，参团率' + p.score + '%。队友排队说谢谢了吗？', 'tease')
    return p.score >= 70
      ? line('参团率' + p.score + '%。峡谷里哪儿热闹，哪儿就有你！', 'warm')
      : line('参团率' + p.score + '%。下把打龙前，咱们早点往河道靠。', 'coach')
  }
  return p.kills > p.deaths
    ? line(p.kills + '杀，战斗评分' + p.score + '。手挺热啊，下一枪别急着拉出去。', 'tease')
    : line(p.kills + '杀，战斗评分' + p.score + '。下一把，跟队友一起拉出去补枪。', 'coach')
}

export function recapVoice21(p) {
  const a = p?.activity
  if (
    !exact(p, ['kind', 'id', 'kills', 'deaths', 'assists', 'score', 'penta', 'activity']) ||
    p.kind !== 'recap21' ||
    !['val', 'lol'].includes(p.id) ||
    ![p.kills, p.deaths, p.assists].every((n) => integer(n, 0, 200)) ||
    !metric(p.score, 0, p.id === 'lol' ? 100 : 5000) ||
    typeof p.penta !== 'boolean' ||
    (p.penta && (p.kills < 5 || (p.id === 'val' && a?.rule !== 'penta')))
  )
    return null
  if (a === null) return matchOnly(p)
  if (!validActivity(p, a)) return null
  const value = score18(a, p)
  const kd = a.rule === 'kd'
  const pentas = a.rule === 'penta'
  const rank = a.rank ? '活动榜暂列第' + a.rank + '名。' : ''
  const money = a.cents / 100 + '元模拟网费'
  const fact = kd ? 'K/D ' + value : pentas ? (p.penta ? '五杀' : p.assists + '次助攻') : p.kills + '杀'
  if (a.status === 'paid') {
    return line(fact + '！' + money + '已到账。' + (rank || (p.penta ? '截图了没？' : '这波漂亮！')), 'cheer')
  }
  if (a.status === 'taken')
    return line(
      fact +
        (a.improved ? '，刷新个人最佳！' : '，') +
        '本期网费领过啦。' +
        (rank || (p.penta ? '名场面可不嫌多！' : '这局就看手感啦。')),
      'warm',
    )
  if (a.status === 'full')
    return line(
      fact + '，这期奖励发完了。' + (rank || (p.penta ? '五杀值得留个念！' : '成绩咱照样能看。')),
      'warm',
    )
  if (value >= a.target) {
    if (pentas) return line('五杀！截图了没？确认这局战绩，别错过' + money + '。', 'cheer')
    return line(
      fact + '，达标啦！' + (p.id === 'val' ? '先别收枪，' : '') + '确认这局战绩，领' + money + '。',
      'cheer',
    )
  }
  if (pentas && p.id === 'val')
    return line(p.kills + '杀，战斗评分' + p.score + '。单回合拿下五杀才算，下一把再来！', 'coach')
  if (pentas && p.kills >= 10)
    return line(p.kills + '杀，参团率' + p.score + '%。击杀挺多，五杀得一口气拿呀！', 'tease')
  if (pentas)
    return p.assists
      ? line(p.assists + '次助攻，参团率' + p.score + '%。这把给队友铺路，下把自己拿五杀？', 'tease')
      : line('参团率' + p.score + '%。下把冲五杀，记得跟队友打个招呼！', 'warm')
  if (kd)
    return line(
      fact +
        '，离目标差' +
        +(a.target - value).toFixed(2) +
        '。' +
        (rank || (p.id === 'val' ? '下把别单走，跟队友补枪。' : '下把开团前看一眼队友的位置。')),
      'coach',
    )
  const gap = a.target - value
  const target = '下把冲单局' + a.target + '杀？'
  if (gap === 1) return line(fact + '，就差一个！' + (rank || money + '还在，') + target, 'tease')
  return line(fact + '，差' + gap + '个。' + rank + (p.id === 'lol' ? '下把接团别落单。' : target), 'coach')
}
