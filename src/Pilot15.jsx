import { PassOps17 } from './Pass17'
import { EventOps17 } from './Events17'
import { perksFor } from './Perks'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronRight, Crown, Gift, Play, ShieldCheck, Ticket, LockKeyhole } from 'lucide-react'
import { useApp, Modal } from './base'
import { ownedGames } from './accountData'
import { trackFeed10 } from './FeedStats10'
import { Operator15 } from './Operator15'
import { Ops } from './Market'
import './pilot-player15.css'

const names = { lin: '小林', chen: '阿晨', new: '小新', ning: '小宁', yu: '小雨' }
const fmt = (t) =>
  new Date(t).toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
const blank = { remaining: 0, enabled: false }
export function usePilot15(token, staff, toast) {
  const [data, set] = useState(blank),
    [busy, lock] = useState(false)
  const guard = useRef(false),
    seq = useRef(0)
  const apply = useCallback(
    async (action = null) => {
      if (guard.current) return null
      const n = ++seq.current
      if (action) {
        lock(true)
        guard.current = true
      }
      try {
        const res = await fetch('/api/pilot15' + (staff ? '?view=ops' : ''), {
          method: action ? 'POST' : 'GET',
          headers: {
            'X-Player': token,
            'Content-Type': 'application/json',
            ...(staff ? { 'X-Migu-Staff': sessionStorage.getItem('migu.op15') || '' } : {}),
          },
          body: action ? JSON.stringify(action) : undefined,
          signal: AbortSignal.timeout(4200),
        })
        const d = await res.json()
        if (n !== seq.current) return null
        if (!res.ok) {
          if (res.status === 403 && staff) set({ ...blank, staff, denied: true })
          if (action) toast(d.error || '请重新核对活动状态')
          return null
        }
        set({ ...d, staff })
        return d
      } catch {
        if (n === seq.current) set((old) => ({ ...old, offline: true }))
        if (action) toast('未收到结果，请联网后查询原单')
        return null
      } finally {
        if (action) {
          guard.current = false
          lock(false)
        }
      }
    },
    [token, staff, toast],
  )
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) apply()
    }
    apply()
    const id = setInterval(refresh, 3200)
    window.addEventListener('focus', refresh)
    return () => {
      ++seq.current
      clearInterval(id)
      window.removeEventListener('focus', refresh)
    }
  }, [apply])
  const model = data.staff === staff ? data : blank
  return {
    ...model,
    busy,
    act: apply,
    refresh: () => apply(),
    canJoin: !!(
      model.enabled &&
      !model.offline &&
      !model.order &&
      model.eligible !== false &&
      model.remaining > 0
    ),
  }
}

export function PilotOps() {
  const { pilot, nav } = useApp()
  const [tab, show] = useState('门店包月')
  const leave = () => {
    sessionStorage.removeItem('migu.op15')
    location.replace('/?guest=1#home')
  }
  if (!sessionStorage.getItem('migu.op15') || pilot.denied)
    return (
      <div className="gate15">
        <LockKeyhole size={28} />
        <h2>店员专用入口</h2>
        <p>请回到运行本店服务的电脑，打开启动目录里的「店员入口.command」或「staff-windows.cmd」。</p>
        <button className="secondary" onClick={() => nav('home')}>
          返回玩家首页
        </button>
      </div>
    )
  return (
    <div className="staff15">
      <div className="bar15">
        {['门店包月', '网吧活动', '厂商活动', '机房与服务'].map((name) => (
          <button key={name} aria-pressed={tab === name} onClick={() => show(name)}>
            {name}
          </button>
        ))}
        <button onClick={leave}>退出工作台</button>
      </div>
      {tab === '门店包月' ? (
        <PassOps17 />
      ) : tab === '网吧活动' ? (
        <EventOps17 />
      ) : tab === '厂商活动' ? (
        pilot.offline ? (
          <p>连接中断，请检查本机服务</p>
        ) : (
          <Operator15 pilot={pilot} />
        )
      ) : (
        <Ops />
      )}
    </div>
  )
}

export function BenefitLine15() {
  const { commerce, open } = useApp()
  const p = perksFor(commerce, 'lol')
  if (!p.available) return <span className="meta14">5v5 团队竞技 · 召唤师峡谷</span>
  return (
    <button
      className="v7-benefit passLine15"
      onClick={() => open('pass17', 'lol')}
      aria-label="英雄联盟 · 查看网吧特权"
    >
      <Crown size={17} /> 本店已包月 <i /> {p.skins ? '全英雄与轮换皮肤' : '全英雄体验'}{' '}
      <ChevronRight size={15} />
    </button>
  )
}

export function Start15() {
  const { commerce, open } = useApp()
  return (
    <button
      className={'whiteCta' + (perksFor(commerce, 'lol').available ? ' gold15' : '')}
      onClick={() => open('run', 'lol')}
    >
      <Play size={14} fill="currentColor" />
      立即开玩
    </button>
  )
}

export function Platform15({ g }) {
  const { pref } = useApp()
  const item = ownedGames(pref).find((x) => x.id === g.id && x.provider === 'steam' && !x.demo)
  const appid = { delta: 2507950, naraka: 1203220, rocket: 252950 }[g.id]
  if (!appid || (!item && g.id !== 'naraka')) return null
  return (
    <div className="channel15">
      <b>Steam 渠道 · {item ? '已导入清单' : '安装状态待确认'}</b>
      <p>清单只确认游戏名称。请在 Steam 核对版本、登录账号及游戏资格，网页无法确认机位授权。</p>
      <a className="secondary" href={'steam://rungameid/' + appid}>
        尝试打开 Steam 版
      </a>
    </div>
  )
}

export function progress15(p) {
  const o = p.order
  if (!o) return '查看资格'
  if (o.review) return '店员核查中'
  if (o.redeemPending) return '抵扣待确认'
  return {
    joined: '已报名 · 去开玩',
    pending: '对局核验中',
    issuing: '已完成 · 发券中',
    issued: p.now >= o.usableAt ? '30 分钟券可用' : '已到账 · 次日起可用',
    expired: '机时券已过期',
    redeemed: '已抵扣 30 分钟',
    void: '活动已结束',
  }[o.status]
}
export function RewardRow15({ recap = false }) {
  const { pilot: p, open } = useApp()
  if (recap ? !p.order : !p.canJoin && !p.order) return null
  return (
    <button className="rewardRow15" onClick={() => open('reward15', { source: recap ? '退游' : '详情' })}>
      <Gift size={21} />
      <span>
        <b>峡谷回归礼</b>
        <small>{p.order ? progress15(p) : '回归玩家完成一局，领本店下次上机 30 分钟券'}</small>
      </span>
      <em>{p.order ? '查看记录' : '查看资格'}</em>
      <ChevronRight size={16} />
    </button>
  )
}

export function Reward15({ arg }) {
  const { pilot: p, open, close } = useApp()
  const [id, choose] = useState('lin'),
    [confirm, ask] = useState(false),
    [consent, agree] = useState(false)
  const o = p.order
  const status = o?.status
  const run = async (type, more = {}) => {
    const r = await p.act({ type, id: o?.id, ...more })
    if (!r) return
    if (type === 'join' && arg?.promotion && r.order) trackFeed10('claim', arg.promotion)
    ask(false)
    if (type === 'logout') agree(false)
  }
  const button = (label, onClick, primary = true, disabled = false) => (
    <button className={primary ? 'primary' : 'secondary'} onClick={onClick} disabled={p.busy || disabled}>
      {label}
    </button>
  )
  return (
    <Modal title="峡谷回归礼" wide="dialog15">
      <div className="coupon15">
        <small>
          <Ticket size={16} /> 厂商活动 · 英雄联盟　·　{p.store || '本店'}
        </small>
        <h3>
          30 <span>分钟</span>
        </h3>
        <b>{o ? progress15(p) : '完成一局，领下次上机券'}</b>
      </div>
      {p.offline && <p className="alert15">暂时未连接。请联网后查原单，避免重复提交。</p>}
      {!o && (
        <p className="desc">
          过去 30 天未完成对局，报名后 2 小时内完成一场匹配或排位。核验通过自动发券，次日起 7
          天内本店可用。每个账号限一次。
        </p>
      )}
      {!o && (
        <p className="hint">
          {p.seats || '本店授权机位'} ·{' '}
          {p.enabled ? '剩余 ' + p.remaining + ' / ' + p.capacity + ' 份' : '仅查询历史记录'}
        </p>
      )}
      {!p.identity ? (
        <>
          <label className="select15">
            演练身份
            <select
              value={id}
              onChange={(e) => {
                choose(e.target.value)
                agree(false)
              }}
            >
              {Object.entries(names).map(([k, v]) => (
                <option key={k} value={k}>
                  {v} · {k === 'new' ? '活跃' : '回归'}样例
                </option>
              ))}
            </select>
          </label>
          <label className="agree15">
            <input type="checkbox" checked={consent} onChange={(e) => agree(e.target.checked)} />
            同意模拟核验回归资格、对局与本店券记录
          </label>
          <div className="actions">
            {button('直接开玩', () => open('run', 'lol'), false)}
            {button('查看资格', () => run('identify', { identity: id }), true, !consent)}
          </div>
        </>
      ) : (
        <>
          <div className="who15">
            <span>
              <ShieldCheck size={16} />
              {names[p.identity]} · {p.eligible ? '回归资格已核验' : '本期不符合回归条件'}
            </span>
            <button onClick={() => run('logout')}>切换身份</button>
          </div>
          {!o ? (
            <>
              {!p.canJoin && (
                <p className="hint">
                  {!p.enabled ? '已暂停新报名' : !p.remaining ? '本期名额已满' : '仍可正常开玩'}
                </p>
              )}
              <div className="actions">
                {button('直接开玩', () => open('run', 'lol'), false)}
                {p.canJoin && button('确认报名', () => run('join', { source: arg?.source || '首页' }))}
              </div>
            </>
          ) : (
            <>
              {status === 'joined' && (
                <p className="desc">
                  请在 {fmt(o.deadline)} 前完成一局匹配或排位，退游后查看核验结果。还剩{' '}
                  {Math.max(0, Math.ceil((o.deadline - p.now) / 60000))} 分钟。
                </p>
              )}
              {status === 'pending' && (
                <p className="desc">等待厂商回执。关掉菜单也会保留进度，用相同演练身份回来查询即可。</p>
              )}
              {status === 'issuing' && (
                <p className="desc">对局已确认，无需再打一局。请查询原单或由店员补发。</p>
              )}
              {o.coupon && (
                <p className="desc">
                  {o.coupon}　·　{fmt(o.usableAt)} 至 {fmt(o.expiresAt - 1)} 可用
                </p>
              )}
              <div className="actions">
                {status === 'joined' && button('去开玩', () => open('run', 'lol'))}
                {status === 'pending' && o.endedAt && button('模拟收到完局回执', () => run('finish'))}
                {status === 'issuing' && button('查原单并补发', () => run('retry'))}
                {status === 'issued' && o.redeemPending && button('查原单确认抵扣', () => run('redeem'))}
                {status === 'issued' &&
                  !o.redeemPending &&
                  p.now >= o.usableAt &&
                  button(confirm ? '确认抵扣 30 分钟' : '使用 30 分钟券', () =>
                    confirm ? run('redeem') : ask(true),
                  )}
                {confirm && button('取消', () => ask(false), false)}
                {['redeemed', 'expired', 'void'].includes(status) && button('完成', close)}
              </div>
              <div className="history15">
                {o.history
                  .slice()
                  .reverse()
                  .map(({ label, time }, i) => (
                    <p key={i}>
                      <span>{label}</span>
                      <time>{fmt(time)}</time>
                    </p>
                  ))}
              </div>
              <small className="receipt15">活动单号　{o.id}</small>
              {['pending', 'issued'].includes(status) && (
                <div className="sim15">
                  {status === 'pending' &&
                    o.endedAt &&
                    button('模拟完局已确认，发券延迟', () => run('finish', { delay: true }), false)}
                  {status === 'issued' &&
                    p.now < o.usableAt &&
                    button('演练次日到店', () => run('advance', { minutes: 1440 }), false)}
                  {confirm && button('演练抵扣回执延迟', () => run('redeem', { delay: true }), false)}
                </div>
              )}
            </>
          )}
        </>
      )}
      <div className="note15">试点演示 · 不增加实际机时，推进时间会同步到本店演练窗口</div>
    </Modal>
  )
}
