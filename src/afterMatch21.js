import { challenge18 } from './round18.js'
import { recapPacket21 } from './recapVoice21.js'

export function previous21(r, plays) {
  if (!r.from21 || r.from21 === r.uid) return null
  const previous = plays.find((x) => x.uid === r.from21 && x.game === r.game && x.endedAt <= r.endedAt)
  if (!previous?.match19 || !previous.demo) return null
  return previous.match19
}

export function result21(r, state) {
  const start = r.inPlay?.challenge
  const event =
    start &&
    !state.offline &&
    state.events.find(
      (e) =>
        e.id === start.id &&
        e.game === r.game &&
        e.version === start.version &&
        e.active !== false &&
        !e.expired,
    )
  const award = start && state.awards.find((a) => a.id === r.uid && a.event === start.id && a.game === r.game)
  const packet = recapPacket21(r, event, award)
  if (!packet?.activity || !event) return { packet, start, award: packet?.activity ? award : null }
  const p = challenge18(event, start)
  const attempt = event.myAttempts21?.find((a) => a.id === r.uid && a.score === p.value)
  const { status, submitted } = packet.activity
  const eligible = status === 'open' && p.met
  const penta = event.rule === 'penta'
  const improves = event.board && (!penta || p.met) && (event.best == null || p.value > event.best)
  const action =
    !state.signedIn || submitted
      ? null
      : eligible
        ? '确认并领网费'
        : improves
          ? event.best == null
            ? '提交上榜'
            : '更新成绩'
          : status === 'open'
            ? '记录本局'
            : null
  const result = p.met ? '本局达标' : '本局未达标'
  const reward = '¥' + event.cents / 100 + ' 模拟网费'
  const note = award
    ? '本局 ¥' + award.cents / 100 + ' 模拟网费已到账'
    : status === 'taken'
      ? result + ' · 本期已领取，不重复发放'
      : status === 'full'
        ? result + ' · 活动名额已满'
        : !state.signedIn
          ? '登录后可提交战绩'
          : eligible
            ? '确认后可领 ' + reward
            : (submitted ? '已记录 · ' : '') + '本局未达标 · 达标送 ' + reward
  return { start, event, award, packet, p, attempt, note, action, eligible, submitted }
}

export function scoreLabel21(e, score) {
  if (e.rule === 'penta') return score ? '五杀' : '未达成'
  return e.rule === 'kd' ? score.toFixed(2) + ' K/D' : score + ' 杀'
}

export function rankHint21({ event: e, attempt }) {
  const me = e.rows.find((row) => row.me)
  if (!me) return e.rule === 'penta' ? '按首次五杀提交时间排名' : '每人取单局最佳，同分先提交者优先'
  const moved = attempt?.rankBefore && attempt.rankBefore > attempt.rankAfter && me.rank === attempt.rankAfter
  if (moved) return '本局从第 ' + attempt.rankBefore + ' 名升至第 ' + me.rank + ' 名'
  if (e.rule === 'penta') return '按首次五杀提交时间排名'
  if (me.rank === 1) return '你暂列第一 · 取单局最佳'
  const above = e.ahead21
  if (!above) return '每人取单局最佳'
  const goal = +(above.score + (e.rule === 'kd' ? 0.01 : 1)).toFixed(2)
  return '冲第 ' + above.rank + ' 名 · 单局需 ' + scoreLabel21(e, goal)
}

export function retry21(game, from, plays, event) {
  if (!from || !event) return null
  const prior = plays.find((x) => x.uid === from && x.demo && x.game === game)
  const start = prior?.inPlay?.challenge
  if (!start || start.id !== event.id || start.version !== event.version || event.game !== game) return null
  const last = challenge18(event, start)
  const me = event.board && event.rows.find((row) => row.me)
  const rank = me ? me.rank : null
  const attempt = event.myAttempts21?.find((a) => a.id === prior.uid)
  const canWin = !event.earned && event.remaining > 0
  const previous =
    '上局 ' +
    (event.rule === 'penta'
      ? start.kills + ' 杀' + (start.penta ? ' · 五杀' : ' · 未五杀')
      : scoreLabel21(event, last.value))
  let goal
  if (canWin && !attempt && last.met) goal = '上局达标，可回到上局报告确认领取'
  else if (canWin)
    goal =
      event.rule === 'penta'
        ? '本局争取五杀，按首次提交时间排名'
        : '本局冲 ' + scoreLabel21(event, event.target) + ' · 单局成绩不累加'
  else if (rank && event.rule !== 'penta')
    goal = rank === 1 ? '你暂列第一 · 继续刷新个人最佳' : rankHint21({ event })
  else if (event.earned)
    goal = event.board && event.rule === 'penta' ? '奖励已领 · 首次五杀名次保留' : '奖励已领 · 每人限领一次'
  else goal = '奖励已发完' + (event.board ? ' · 仍可提交成绩' : '')
  if (!event.board && event.rule === 'penta' && canWin && !last.met) goal = '本局争取拿下五杀'
  return { previous, goal, rank }
}
