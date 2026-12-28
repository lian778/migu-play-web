import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ChevronRight,
  CheckCircle2,
  Play,
  Trophy,
  Plus,
  Wallet,
  ArrowLeft,
  Clock3,
  Medal,
  ChevronDown,
  Gamepad2,
} from 'lucide-react'
import { Icon, Modal, useApp, Toggle } from './base'
import { games } from './data'
import './events17.css'

const empty = { events: [], balance: 0, awards: [], signedIn: false, loading: true }
const money = (c) => '¥' + (c / 100).toLocaleString('zh-CN')
const heading = (e) =>
  e.rule === 'penta'
    ? '单局拿下五杀'
    : e.rule === 'kills'
      ? '单局击杀 ' + e.target + ' 人'
      : '单局 K/D ≥ ' + e.target.toFixed(2)
const display = (e, n) =>
  e.rule === 'penta' ? (n ? '五杀' : '未达成') : e.rule === 'kills' ? n + ' 击杀' : n.toFixed(2) + ' K/D'
const dateInput = (t) => new Date(t + 8 * 3600000).toISOString().slice(0, 10)
const expiry = (e) =>
  dateInput(e.end - 1)
    .slice(5)
    .replace('-', '月') + '日截止'
const rewardLabel = (e) => (e.earned ? '已到账' : e.remaining ? '达标送' : '已发完')
const available = ['lol', 'val', 'delta', 'cs2', 'dota', 'pubg', 'apex', 'naraka']
const allowFive = (game) => ['lol', 'val', 'dota'].includes(game)
const defaults = { kd: 2, penta: 1, kills: 20 }
export function useEvents17(token, staff, toast) {
  const [data, set] = useState(empty),
    [busy, lock] = useState(false)
  const guard = useRef(false),
    seq = useRef(0)
  const run = useCallback(
    async (action = null) => {
      if (!token || guard.current) return null
      const now = ++seq.current
      if (action) {
        guard.current = true
        lock(true)
      }
      try {
        const res = await fetch('/api/events17' + (staff ? '?view=ops' : ''), {
          method: action ? 'POST' : 'GET',
          headers: {
            'X-Player': token,
            'Content-Type': 'application/json',
            ...(staff ? { 'X-Migu-Staff': sessionStorage.getItem('migu.op15') || '' } : {}),
          },
          signal: AbortSignal.timeout(4800),
          body: action ? JSON.stringify(action) : undefined,
        })
        const json = await res.json()
        if (now !== seq.current) return null
        if (!res.ok) {
          if (action) {
            toast(json.error || '请重新检查活动')
            return null
          }
          throw Error('不可用')
        }
        const signature = JSON.stringify([json.events, json.awards, json.signedIn])
        set((v) =>
          v.signature === signature && v.token === token && v.staff === staff
            ? v
            : { ...json, signature, staff, token },
        )
        return json
      } catch {
        if (now === seq.current) {
          set({ ...empty, loading: false, offline: true, token, staff })
          if (action) toast('未收到结果，请刷新后查看入账记录')
        }
        return null
      } finally {
        if (action) {
          guard.current = false
          lock(false)
        }
      }
    },
    [staff, token, toast],
  )
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) run()
    }
    run()
    window.addEventListener('focus', refresh)
    const timer = setInterval(refresh, 6000)
    return () => {
      seq.current++
      guard.current = false
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [run])
  return {
    ...(data.token === token && data.staff === staff ? data : empty),
    busy,
    act: run,
    refresh: () => run(),
  }
}

// Reuse local art; targets, amounts and availability come from the active store rules.
const looks18 = {
  lol: ['#ffe4a4', '#9e583c', 'core/lol-hero', '57% 38%', 'lol-white'],
  val: ['#ffbec9', '#9d314f', 'val', '70% 37%', 'val-cn'],
  delta: ['#97f1d5', '#15755a', 'delta', '68% 35%'],
  cs2: ['#ffe4a4', '#9c5a13', 'cs2', '75% 42%'],
  naraka: ['#ffc6c1', '#9f3934', 'naraka', '46% 34%'],
  apex: ['#adffee', '#16675d', 'apex', '79% 47%'],
  dota: ['#ffcdb4', '#8e2b32', 'dota', '62% 39%'],
  pubg: ['#ffdd98', '#87532e', 'pubg', '50% 39%'],
}
function look18(e) {
  const [color, shade, art, position] = looks18[e.game]
  return {
    '--ev-color': color,
    '--ev-glow': shade,
    '--ev-art': 'url(/art/' + art + '.jpg)',
    '--ev-position': position,
  }
}
const rank18 = (e) => e.rows.find((r) => r.me)?.rank
// Remember only the last rank the member actually viewed on this seat.
// endSeat15 clears the migu.* namespace on seat changes and logout.
function priorKey18(member, e) {
  return member && e.board && rank18(e) ? 'migu.ev18.' + member + '.' + e.id : null
}
function priorRank18(k) {
  if (!k) return
  try {
    const n = Number(sessionStorage.getItem(k))
    return Number.isInteger(n) && n > 0 ? n : undefined
  } catch {
    return
  }
}
export function activityPosition18(member, e) {
  if (!e?.board) return null
  const pos = rank18(e)
  if (!pos) return null
  const prior = priorRank18(priorKey18(member, e))
  const diff = prior ? prior - pos : 0
  return '活动第 ' + pos + ' 名' + (diff ? (diff > 0 ? ' ↑' : ' ↓') + Math.abs(diff) : '')
}
function useRankShift18(e) {
  const { billing17 } = useApp()
  const key = priorKey18(billing17?.member, e)
  const [before] = useState(() => priorRank18(key))
  const now = rank18(e)
  useEffect(() => {
    if (!key || !now) return
    try {
      sessionStorage.setItem(key, String(now))
    } catch {
      /* Rank updates still work with storage disabled. */
    }
  }, [key, now])
  return before && now ? before - now : 0
}
const tip18 = (e) => {
  if (e.best >= e.target) return e.earned ? '目标已达成' : '已达标 · 奖励发完'
  if (e.rule === 'penta') return '尚未达成五杀'
  return e.rule === 'kills'
    ? '距目标差 ' + (e.target - e.best) + ' 击杀'
    : '距目标差 ' + (e.target - e.best).toFixed(2)
}
function Artwork18({ e }) {
  return <span aria-hidden="true" className="evt18-image" data-art={e.game} />
}
function Poster18({ e }) {
  const mark = looks18[e.game][4] || e.game
  return (
    <div className="evt18-top">
      <Artwork18 e={e} />
      <div className="evt18-mark">
        <img alt={games[e.game].name} src={'/art/logos14/' + mark + '.png'} data-game={e.game} />
        <span>本店挑战</span>
      </div>
      <h3>{heading(e)}</h3>
      <div className="evt18-coupon">
        <div>
          <em>¥</em>
          {e.cents / 100}
        </div>
        <span>
          {e.earned ? <CheckCircle2 size={19} /> : null}
          {e.earned ? '网费已到账' : !e.remaining ? '奖励已发完' : '网费奖励'}
        </span>
      </div>
      <div className="evt18-clock">
        <Clock3 size={13} />
        {expiry(e)}
        <i />
        剩余 {e.remaining} / {e.limit} 份
      </div>
    </div>
  )
}
function Progress18({ e }) {
  const me = rank18(e)
  const shift = useRankShift18(e)
  const width = Math.min(100, ((e.best || 0) * 100) / e.target)
  const status = e.best === null ? '暂无战绩' : display(e, e.best)
  const ahead = me && me > 1 ? e.ahead21 || e.rows.find((r) => r.rank === me - 1) : null
  const behind = me === 1 ? e.rows.find((r) => r.rank === 2) : null
  const rival = ahead || behind
  const gap = rival ? Math.round(Math.abs(rival.score - e.best) * 100) / 100 : 0
  const unit = e.rule === 'kills' ? ' 击杀' : ' K/D'
  const comparison =
    rival && e.rule !== 'penta'
      ? gap > 0
        ? (ahead ? '距上一名差 ' : '领先第二名 ') + gap + unit
        : ahead
          ? '与上一名同分，达成稍晚'
          : '同分，率先达成'
      : shift === 0
        ? '活动第 ' + me + ' 名'
        : null
  return (
    <div className="evt18-tracker">
      <div>
        <strong>我的最佳</strong>
        <b>{status}</b>
      </div>
      <div
        className="evt18-meter"
        role="progressbar"
        aria-label="挑战进度"
        aria-valuenow={Math.floor(width)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: width + '%' }} />
      </div>
      <div>
        <small>{e.best === null ? '完成本店对局后更新' : tip18(e)}</small>
        {e.board && me && comparison && <small>{comparison}</small>}
      </div>
      {shift !== 0 && (
        <small className="evt18-shift" role="status">
          活动第 {me} 名 · 较上次查看{shift > 0 ? '上升' : '下降'} {Math.abs(shift)} 名
        </small>
      )}
    </div>
  )
}
function Board({ e }) {
  if (!e.board) return null
  return (
    <section className="ev17-board">
      <div>
        <b>
          <Trophy size={16} />
          本店活动榜
        </b>
        <small>{e.count} 人上榜 · 单局最佳</small>
      </div>
      {!e.rows.length && (
        <div className="evt18-empty">
          <Medal size={18} />{' '}
          {e.rule === 'penta' ? '首个达成五杀的玩家将登上榜首' : '还没有人上榜，等你拿下第一名'}
        </div>
      )}
      {e.rows.map((r) => (
        <div key={r.rank} className={r.me ? 'self' : ''}>
          <em data-rank={r.rank}>{r.rank}</em>
          <span>{r.label}</span>
          <b>{display(e, r.score)}</b>
        </div>
      ))}
    </section>
  )
}
function Rules18({ e }) {
  return (
    <details className="evt18-rules">
      <summary>
        活动规则 <ChevronDown size={14} />
      </summary>
      <p>本店玩家在截止日前单局达标，模拟网费自动记入计费账户。每人限一次，先到先得，名额发完即止。</p>
      {e.rule === 'kd' && <p>K/D 为击杀数除以死亡数，零死亡按 1 次计算，保留两位小数并截尾。</p>}
      {e.board && (
        <p>
          {e.rule === 'penta' ? '达成五杀后按首次达成时间排名。' : '按单局最佳成绩排名，同分先达成者在前。'}
          每个会员只占一个名次，重复回执不计入榜单。仅展示前五名和你的名次，其他玩家使用匿名昵称。
        </p>
      )}
    </details>
  )
}

export function Challenge18({ id, close, initialMatch, readOnly = false }) {
  const { events17: state } = useApp()
  const e = state.events.find((v) => v.id === id)
  const [match, set] = useState(() =>
      initialMatch && e && !(e.rule === 'penta' && e.earned)
        ? {
            version: initialMatch.version ?? e.version,
            match: initialMatch.match || crypto.randomUUID(),
            penta: !!initialMatch.penta,
            kills: initialMatch.kills ?? (initialMatch.penta ? 5 : 0),
            deaths: initialMatch.deaths ?? 0,
            frozen: true,
          }
        : null,
    ),
    [result, done] = useState(null)
  const opening = useRef(match).current
  const blocked = state.offline || !e
  const kd = e?.rule === 'kd',
    penta = e?.rule === 'penta'
  const next = (ok) => {
    const kills = kd ? Math.ceil(e.target * 4) : penta ? 5 : e.target
    set({
      version: e.version,
      match: crypto.randomUUID(),
      kills: ok ? kills : kills - 1,
      deaths: 4,
      penta: ok && penta,
    })
    done(null)
  }
  const send = async () => {
    const res = await state.act({
      type: 'demoMatch',
      id,
      match: match.match,
      version: match.version,
      penta: match.penta,
      kills: Number(match.kills),
      deaths: Number(match.deaths),
    })
    if (res) {
      set(null)
      done({ ...res.result, record: e.best != null && res.result.score > e.best })
    }
  }
  const invalid =
    match && [match.kills, match.deaths].some((v) => v === '' || !Number.isInteger(+v) || +v < 0 || +v > 200)
  const value =
    match && !invalid
      ? penta
        ? Number(match.penta)
        : kd
          ? Math.trunc((+match.kills * 100) / Math.max(1, +match.deaths)) / 100
          : +match.kills
      : null
  const canImprove = e?.board && (!penta || !e.best)
  const canTry =
    !readOnly && state.signedIn && !initialMatch && (canImprove || (!e?.earned && e?.remaining > 0))
  return (
    <Modal title="本店活动" wide={blocked ? 'ev17-sheet' : 'ev17-sheet evt18-challenge'} onClose={close}>
      {blocked ? (
        <p>
          {state.offline ? '活动服务暂不可用，请稍后重试。' : '这场活动已暂停或结束，已入账的奖励不受影响。'}
        </p>
      ) : (
        <div className="evt18-surface" style={look18(e)}>
          <Poster18 e={e} />
          <div className="evt18-body">
            {match ? (
              <section className="ev17-edit">
                <div className="ev17-row">
                  <button onClick={() => set(null)} disabled={state.busy}>
                    <ArrowLeft size={15} />
                    活动详情
                  </button>
                  <small>模拟本局结算 · 不读取游戏账号</small>
                </div>
                {match.frozen ? (
                  <div className="evt18-final">
                    <b>本局成绩</b>
                    <strong>{value === null ? '无效' : display(e, value)}</strong>
                    <span>{value >= e.target ? '已达标' : '未达标'}</span>
                  </div>
                ) : (
                  <>
                    <div className="ev17-segs">
                      {[false, true].map((ok) => (
                        <button
                          key={String(ok)}
                          onClick={() => next(ok)}
                          disabled={state.busy}
                          aria-pressed={!invalid && (ok ? value >= e.target : value < e.target)}
                        >
                          {ok ? '达标样例' : '未达标样例'}
                        </button>
                      ))}
                    </div>
                    {penta ? (
                      <div className="ev17-row">
                        <b>本局含五杀</b>
                        <Toggle
                          label="含五杀"
                          value={match.penta}
                          set={(v) => set({ ...match, kills: v ? 5 : 4, penta: v })}
                        />
                      </div>
                    ) : (
                      <div className="ev17-grid">
                        {(kd ? ['kills', 'deaths'] : ['kills']).map((k) => (
                          <label key={k}>
                            {k === 'kills' ? '击杀次数' : '死亡次数'}
                            <input
                              type="number"
                              value={match[k]}
                              min="0"
                              max="200"
                              step="1"
                              disabled={state.busy}
                              onChange={(ev) => set({ ...match, [k]: ev.target.value })}
                            />
                          </label>
                        ))}
                      </div>
                    )}
                  </>
                )}
                {invalid ? (
                  <p role="alert">请输入 0 到 200 的整数。</p>
                ) : kd ? (
                  <small>本局 K/D 为 {value.toFixed(2)}，零死亡按 1 次计算。</small>
                ) : null}
                {match.version !== e.version ? (
                  <p>规则已更新，请返回后再试。</p>
                ) : (
                  <button className="ev17-action" disabled={state.busy || invalid} onClick={send}>
                    {state.busy ? '结算中…' : '提交模拟战绩'}
                  </button>
                )}
              </section>
            ) : (
              <>
                {result && (
                  <div role="status" className="ev17-status">
                    {result.credit
                      ? '达标！' + money(result.credit) + ' 模拟网费已到账'
                      : result.duplicate
                        ? '本局已结算'
                        : result.earned
                          ? result.record
                            ? '刷新个人最佳！'
                            : '本局已记录，保留个人最佳'
                          : result.score < e.target
                            ? '这局未达标，下局再试'
                            : result.full
                              ? '本期奖励已发完'
                              : '战绩已记录'}
                  </div>
                )}
                <Progress18 e={e} />
                <Board e={e} />
                <div className="evt18-help">
                  <span>
                    {e.earned
                      ? '每人限领一次，奖励不重复发放'
                      : !e.remaining
                        ? '本期奖励已发完'
                        : '首次达标自动到账，每人限一次'}{' '}
                    · 演示
                  </span>
                  <Rules18 e={e} />
                </div>
                {opening?.frozen && !result && opening.version === e.version ? (
                  <button className="ev17-action" onClick={() => set(opening)}>
                    返回本局结算
                  </button>
                ) : canTry ? (
                  <button className="ev17-action" onClick={() => next(true)}>
                    <Gamepad2 size={18} />
                    {e.earned || !e.remaining ? '模拟一局冲榜' : '模拟一场对局'}
                  </button>
                ) : !state.signedIn ? (
                  <p>绑定上机账号后可参与。</p>
                ) : (
                  <button className="ev17-action" onClick={close}>
                    完成
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}

function ActivityRow({ e, game = false, children }) {
  const [active, set] = useState(false)
  const g = games[e.game]
  const { billing17 } = useApp()
  const meta = activityPosition18(billing17?.member, e) || (e.best !== null ? tip18(e) : expiry(e))
  return (
    <>
      {typeof children === 'function' ? (
        children(e, () => set(true))
      ) : (
        <button
          className={'evt18-link' + (game ? ' ev17-game' : '')}
          style={look18(e)}
          onClick={() => set(true)}
        >
          <Artwork18 e={e} />
          <span className="evt18-copy">
            <small>
              <Trophy size={13} />
              {game ? '本店活动' : g.name} <i /> {meta}
            </small>
            <b>{heading(e)}</b>
          </span>
          <span className="evt18-amount">
            {e.earned ? <CheckCircle2 size={15} /> : null}
            {rewardLabel(e)} <strong>{money(e.cents)}</strong> 网费
          </span>
          <ChevronRight size={16} />
        </button>
      )}
      {active && <Challenge18 id={e.id} close={() => set(false)} />}
    </>
  )
}
export function GameEvent17({ g, children }) {
  const { events17: s } = useApp()
  const event = s.events.find((e) => e.game === g.id)
  return event ? (
    <ActivityRow key={event.id} e={event} game>
      {children}
    </ActivityRow>
  ) : null
}
function History({ s }) {
  return (
    <>
      <div className="ev17-sum">
        <Wallet size={19} />
        活动网费余额 <b>{money(s.balance)}</b>
      </div>
      <small>计费账户 · 模拟入账，未连接真实计费系统。</small>
      {s.awards.length ? (
        <div className="ev17-log">
          {s.awards.map((a) => (
            <div className="ev17-row" key={a.event}>
              <Icon id={a.game} size={32} />
              <span>
                <b>
                  {games[a.game].name} · {heading(a)}
                </b>
                <small>
                  {new Date(a.at).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })}
                </small>
              </span>
              <strong>+{money(a.cents)}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p>暂无入账记录。完成本店活动后，奖励会出现在这里。</p>
      )}
    </>
  )
}
function Retry() {
  const { events17: s } = useApp()
  return (
    <button className="ev17-wallet" onClick={s.refresh}>
      活动暂不可用 · 重新加载
    </button>
  )
}
function Personal({ s }) {
  const [tab, change] = useState(false)
  return (
    <div className="ev17-page">
      <div className="ev17-segs">
        <button aria-pressed={!tab} onClick={() => change(false)}>
          进行中
        </button>
        <button aria-pressed={tab} onClick={() => change(true)}>
          网费记录 · {money(s.balance)}
        </button>
      </div>
      {tab ? (
        <History s={s} />
      ) : s.events.length ? (
        s.events.map((e) => <ActivityRow key={e.id} e={e} />)
      ) : (
        <p>当前没有进行中的活动。</p>
      )}
    </div>
  )
}
export function MyEvents17() {
  const { events17: s } = useApp()
  if (s.offline) return <Retry />
  if (s.loading) return null
  return (
    <div className="ev17-mine">
      <section className="ev17-page ev17-credits">
        <History s={s} />
      </section>
      <section className="ev17-page">
        <h3>进行中</h3>
        {s.events.length ? (
          s.events.map((e) => <ActivityRow key={e.id} e={e} />)
        ) : (
          <p>当前没有进行中的活动。</p>
        )}
      </section>
    </div>
  )
}
export function EventTeaser17({ events, lead, selected, onSelect, pending }) {
  const { events17: s, open } = useApp()
  const [visible, show] = useState(false)
  const [active, select] = useState(null)
  const e = events.find((row) => row.id === selected) || lead
  if (!e && !active && !visible) return null
  const reached = e?.earned
  const available = e?.remaining > 0
  const touched = e?.best != null
  return (
    <>
      {e && (
        <section className="stage203" style={look18(e)} aria-label="本店活动">
          <button className="evt18-feature" onClick={() => select(e.id)}>
            <span key={e.game} className="art203" data-art={e.game} />
            <span className="info203">
              <small>
                <Trophy size={15} />
                本店活动
                <i />
                {games[e.game].name}
              </small>
              <strong>{heading(e)}</strong>
              <span className="prize203">
                <b>
                  {reached ? '已到账' : available ? '赢' : '已发完'} {money(e.cents)} 网费
                </b>
                <span>
                  {reached
                    ? '本次挑战已完成'
                    : !available
                      ? '本期名额已用完'
                      : touched
                        ? tip18(e)
                        : expiry(e)}
                </span>
              </span>
              <span className="cta203">
                {reached ? '查看成绩' : touched ? '查看进度' : '查看挑战'}
                <ChevronRight size={14} />
              </span>
            </span>
          </button>
          <button className="ev17-feed" onClick={() => show(true)}>
            全部活动
            <ChevronRight size={14} />
          </button>
          {!pending && events.length > 1 && (
            <div className="switch203" role="group" aria-label="切换本店活动">
              {events.map((row) => (
                <button
                  key={row.id}
                  aria-label={'切换到' + games[row.game].name + '挑战'}
                  title={games[row.game].name + ' · ' + heading(row)}
                  aria-pressed={row.id === e.id}
                  onClick={() => onSelect(row.id)}
                >
                  <Icon id={row.game} size={36} />
                </button>
              ))}
            </div>
          )}
        </section>
      )}
      {pending && e && (
        <div className="resume203">
          <Icon id={e.game} size={40} />
          <div>
            <strong>{games[e.game].name}</strong>
            <span>
              {e.rule === 'penta' ? '本局需拿下五杀' : '个人最佳 ' + display(e, e.best)}
              {rank18(e) && ' · 活动第 ' + rank18(e) + ' 名'}
              {e.rule !== 'penta' && ' · 单局成绩不累加'}
            </span>
          </div>
          <button className="whiteCta" onClick={() => open('run', e.game)}>
            <Play size={14} fill="currentColor" /> 继续挑战
          </button>
        </div>
      )}
      {pending && events.length > 1 && (
        <div className="other203">
          {events
            .filter((row) => row.id !== e?.id)
            .map((row) => (
              <ActivityRow key={row.id} e={row} />
            ))}
        </div>
      )}
      {active && <Challenge18 id={active} close={() => select(null)} />}
      {visible && (
        <Modal title="本店活动" wide="ev17-sheet evt18-directory" onClose={() => show(false)}>
          <Personal s={s} />
        </Modal>
      )}
    </>
  )
}

function Settings({ before, close }) {
  const { events17: s } = useApp()
  const [draft, set] = useState(() =>
    before
      ? { ...before, yuan: before.cents / 100, expiry: dateInput(before.end - 1) }
      : {
          game:
            available.find((id) => !s.events.some((e) => e.game === id && e.active && !e.expired)) || 'lol',
          rule: 'kills',
          target: 20,
          limit: 30,
          yuan: 5,
          board: true,
          expiry: dateInput(Date.now() + 86400000 * 6),
        },
  )
  const change = (patch) => set((d) => ({ ...d, ...patch }))
  const submit = async (ev) => {
    ev.preventDefault()
    const data = await s.act({
      type: 'configure',
      id: before?.id,
      version: before?.version,
      game: draft.game,
      rule: draft.rule,
      target: Number(draft.target),
      limit: Number(draft.limit),
      cents: Number(draft.yuan) * 100,
      board: draft.board,
      end: Date.parse(draft.expiry + 'T00:00:00+08:00') + 86400000,
    })
    if (data) close()
  }
  const taken = s.events.some((e) => e.id !== before?.id && e.game === draft.game && !e.expired && e.active)
  return (
    <Modal title={before ? '编辑活动' : '发布本店活动'} wide="ev17-sheet" onClose={close}>
      <form className="ev17-edit" onSubmit={submit}>
        <div className="ev17-grid">
          <label>
            游戏
            <select
              value={draft.game}
              onChange={(e) =>
                change({
                  game: e.target.value,
                  ...(!allowFive(e.target.value) && draft.rule === 'penta'
                    ? { rule: 'kills', target: 20 }
                    : {}),
                })
              }
            >
              {available.map((id) => (
                <option key={id} value={id}>
                  {games[id].name}
                </option>
              ))}
            </select>
          </label>
          <label>
            单局条件
            <select
              value={draft.rule}
              onChange={(e) => change({ rule: e.target.value, target: defaults[e.target.value] })}
            >
              <option value="kills">击杀数</option>
              <option value="kd">K/D</option>
              {allowFive(draft.game) && <option value="penta">五杀</option>}
            </select>
          </label>
          {draft.rule !== 'penta' ? (
            <label>
              达标值 ≥
              <input
                type="number"
                required
                min={draft.rule === 'kills' ? 1 : 0.1}
                max={draft.rule === 'kills' ? 100 : 30}
                step={draft.rule === 'kills' ? 1 : 0.01}
                value={draft.target}
                onChange={(e) => change({ target: e.target.value })}
              />
            </label>
          ) : (
            <label>
              达标值
              <input disabled value="1 次" />
            </label>
          )}
          <label>
            奖励网费（元）
            <input
              type="number"
              min="1"
              max="1000"
              step="1"
              required
              value={draft.yuan}
              onChange={(e) => change({ yuan: e.target.value })}
            />
          </label>
          <label>
            名额（人）
            <input
              type="number"
              min="1"
              max="1000"
              step="1"
              required
              value={draft.limit}
              onChange={(e) => change({ limit: e.target.value })}
            />
          </label>
          <label>
            截止日（北京时间）
            <input
              required
              min={dateInput(Date.now())}
              max={dateInput(Date.now() + 365 * 86400000)}
              type="date"
              value={draft.expiry}
              onChange={(e) => change({ expiry: e.target.value })}
            />
          </label>
        </div>
        <div className="ev17-row">
          <b>展示本店活动榜</b>
          <Toggle label="展示本店活动榜" value={draft.board} set={(v) => change({ board: v })} />
        </div>
        <div className="ev17-row">
          <span>最大奖励支出</span>
          <b>{money(Number(draft.yuan) * Number(draft.limit) * 100)}</b>
        </div>
        <small>
          同款游戏同时只开放一场。首次达标自动入账，每个计费账户限一次。收到战绩后规则锁定，可暂停或另建活动。
        </small>
        {taken && <p role="alert">请先暂停该游戏原有活动。</p>}
        <button className="ev17-action" disabled={s.busy || taken}>
          {before ? '保存规则' : '发布活动'}
        </button>
      </form>
    </Modal>
  )
}
export function EventOps17() {
  const { events17: s } = useApp()
  const [edit, show] = useState(null),
    [view, select] = useState(null)
  if (s.offline) return <Retry />
  if (s.loading) return null
  const e = s.events.find((e) => e.id === view)
  return (
    <section className="ev17-admin">
      <div className="ev17-row">
        <h3>本店活动</h3>
        <button className="secondary" onClick={() => show('new')}>
          <Plus size={14} />
          新建活动
        </button>
      </div>
      <p>按单局成绩发网费，独立于门店包月。以下均为本地演示。</p>
      {s.events.map((item) => (
        <div key={item.id} className="ev17-adminline">
          <Icon id={item.game} size={38} />
          <span>
            <b>
              {games[item.game].name} · {heading(item)}
            </b>
            <small>
              {money(item.cents)} / 人 · {expiry(item)} ·{' '}
              {item.expired ? '已结束' : item.active ? '进行中' : '已暂停'}
            </small>
          </span>
          <span>
            <b>已发 {money(item.paid * item.cents)}</b>
            <small>
              {item.paid} / {item.limit} 人 · {item.receipts} 场
            </small>
          </span>
          <div>
            {item.board && <button onClick={() => select(item.id)}>榜单</button>}
            {!item.expired && (
              <>
                {!item.receipts && <button onClick={() => show(item)}>编辑</button>}
                <button
                  disabled={s.busy}
                  onClick={() =>
                    s.act({ type: 'toggle', id: item.id, version: item.version, active: !item.active })
                  }
                >
                  {item.active ? '暂停' : '恢复'}
                </button>
              </>
            )}
          </div>
        </div>
      ))}
      {edit && <Settings before={edit === 'new' ? null : edit} close={() => show(null)} />}
      {e && (
        <Modal wide="ev17-sheet" title={games[e.game].name + ' · ' + heading(e)} onClose={() => select(null)}>
          <Board e={e} />
        </Modal>
      )}
    </section>
  )
}
