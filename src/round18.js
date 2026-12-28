import { score18 } from './eventScore18.js'
// This fixture is independent of the game video. It never writes a receipt during a round.
export const template18 = (id) => id === 'val' || id === 'lol'
export const shortcut18 = (ev) =>
  !ev.isComposing &&
  !ev.metaKey &&
  !ev.ctrlKey &&
  !ev.shiftKey &&
  ev.altKey &&
  (ev.code === 'KeyG' || ev.key?.toLowerCase() === 'g')
export const shortcutName18 = () => (/Mac/.test(navigator.platform) ? '⌥ G' : 'Alt + G')

// The preset changes the entire demo outcome. It never increments kills across rounds.
const valorantResults = [
  { step: 0, kills: 17, deaths: 10, penta: false },
  { step: 'near', kills: 19, deaths: 10, penta: false },
  { step: 3, kills: 20, deaths: 10, penta: false },
  { step: 'record', kills: 23, deaths: 10, penta: false },
]
const leagueResults = [
  { step: 0, kills: 7, deaths: 3, penta: false },
  { step: 'near', kills: 11, deaths: 3, penta: false },
  { step: 3, kills: 12, deaths: 3, penta: true },
]
export function resultChoices21(id, event) {
  if (id === 'val' && event?.rule === 'kills' && event.target === 20) return valorantResults
  if (id === 'lol' && event?.rule === 'penta' && event.target === 1) return leagueResults
  return []
}

export function round18(id, step, event) {
  const sample = resultChoices21(id, event).find((row) => row.step === step)
  if (sample) return { kills: sample.kills, deaths: sample.deaths, penta: sample.penta }
  const goal = event || (id === 'val' ? { rule: 'kills', target: 20 } : { rule: 'penta', target: 1 })
  const met = step === 3
  if (goal.rule === 'penta') return { kills: met ? 12 : 7, deaths: 3, penta: met }
  const kd = goal.rule === 'kd'
  const deaths = kd ? 4 : 10
  const target = kd ? Math.ceil((Math.round(goal.target * 100) * deaths) / 100) : goal.target
  return { kills: met ? target : Math.max(0, target - 3), deaths, penta: false }
}
export function matchAction18(event) {
  if (event.rule === 'penta') return '演示一次五杀'
  if (event.rule === 'kd' || event.target < 3) return '演示达标'
  return '演示三次击杀'
}
export function eventAtStart18(state, id, started) {
  if (state.loading || state.offline) return undefined
  return state.events.find((e) => e.game === id && e.start <= started && e.end > started) || null
}
export function challenge18(event, match) {
  if (!event) return null
  const kd = event.rule === 'kd',
    multi = event.rule === 'penta'
  const value = score18(event, match)
  const target = event.target
  const name = multi ? '单局五杀' : kd ? '单局 K/D ≥ ' + target : '单局击杀 ' + target + ' 人'
  const status = multi
    ? match.penta
      ? '五杀达成'
      : '尚未五杀'
    : kd
      ? 'K/D ' + value.toFixed(2)
      : match.kills + ' / ' + target + ' 击杀'
  const reward = event.earned
    ? '本期奖励已领取'
    : event.remaining
      ? '达标送 ¥' + event.cents / 100 + ' 网费'
      : '奖励已发完'
  const hint =
    multi && event.earned
      ? event.board === false
        ? '本期不重复发奖'
        : '已领奖 · 保留首次名次'
      : value >= target
        ? event.earned
          ? '已达标 · 可更新成绩'
          : !event.remaining
            ? '已达标 · 奖励发完'
            : '已达标 · 赛后确认'
        : multi
          ? '本局模拟战绩'
          : kd
            ? '目标 ' + target.toFixed(2)
            : '还差 ' + (target - value) + ' 次击杀'
  return { status, name, value, met: value >= target, ratio: Math.min(1, value / target), reward, hint }
}
export function intent18(raw, id) {
  const s = raw.trim().toLowerCase()
  if (!s) return null
  if (/关闭|收起|回到游戏|继续游戏/.test(s)) return 'close'
  if (/kook|组队语音|语音|麦克风|开麦|闭麦/.test(s)) return 'kook'
  if (/战绩|对局数据|游戏数据|比赛记录|胜率|胜负|kda|战斗评分|参团率/.test(s)) return 'stats'
  if (/活动|五杀|网费|挑战|人头|击杀/.test(s)) return 'event'
  if (/名次|排名|排行|反超|冲榜|榜单|第几/.test(s)) return 'rank'
  if (/温度|延迟|帧|处理器|显卡|硬件|网络|性能|fps|gpu|cpu|ping/.test(s)) return 'perf'
  if (/陪玩|下局|租号|皮肤|服务|陪练/.test(s)) return 'services'
  if (id === 'val' && /准[心星]|十字|tenz/.test(s)) return 'tool'
  if (id === 'lol' && /计时|倒计|提醒|分钟/.test(s)) return 'tool'
  return null
}

export function metricFor18(text) {
  const s = text.toLowerCase()
  if (/延迟|网络|ping/.test(s)) return 'ping'
  if (/温度/.test(s)) return /处理器|cpu/.test(s) ? 'cpuTemp' : 'gpuTemp'
  if (/显卡|gpu/.test(s)) return 'gpu'
  if (/处理器|cpu/.test(s)) return 'cpu'
  if (/最长帧/.test(s)) return 'maxMs'
  if (/帧时间/.test(s)) return 'ms'
  return 'fps'
}
