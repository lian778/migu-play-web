import React, { useState, useRef } from 'react'
import {
  ChevronDown,
  Clock3,
  RefreshCw,
  TicketCheck,
  SlidersHorizontal,
  Check,
  Search,
  RotateCcw,
  ReceiptText,
  CirclePause,
  CirclePlay,
} from 'lucide-react'
import './operator15.css'

const day = 86400000
const stamp = (t) => (t ? new Date(t + 8 * 3600000).toISOString().slice(5, 16).replace('T', ' ') : '—')
const local = (t) => (t ? new Date(t + 8 * 3600000).toISOString().slice(0, 16) : '')
const time = (s) => (s ? Date.parse(s + ':00+08:00') : 0)
const state = (o) =>
  o.review
    ? '待冲正'
    : o.redeemPending
      ? '抵扣待核查'
      : {
          joined: '等候开局',
          pending: '待核验',
          issuing: '待补发',
          issued: '已到账',
          redeemed: '已核销',
          void: '已撤销',
          expired: '已过期',
        }[o.status]
const basis = (o) => (o.basis === 'match' ? '有效完局' : '实际核销')
const pending = (o) =>
  o.review || o.redeemPending || o.ticket || o.status === 'issuing' || o.status === 'pending'
const charge = (o) =>
  !o.review && !o.ticket && o.status !== 'void' && !!(o.basis === 'match' ? o.proof : o.redemption)

function Config({ config, act, busy, close }) {
  const [draft, set] = useState(config)
  const change = (k, v) => set((s) => ({ ...s, [k]: v }))
  const option = (label, k, values) => (
    <label>
      {label}
      <select value={draft[k]} onChange={(e) => change(k, e.target.value)}>
        {values.map(([id, name]) => (
          <option value={id} key={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        if (await act({ ...draft, type: 'config' })) close()
      }}
      className="op15-form"
    >
      <div>
        {option('适用机位', 'seats', [
          ['全店授权机位', '全店授权机位'],
          ['电竞区授权机位', '电竞区授权机位'],
        ])}
        <label>
          活动总份数
          <input
            type="number"
            min="1"
            max="9999"
            required
            value={draft.capacity || ''}
            onChange={(e) => change('capacity', Number(e.target.value))}
          />
        </label>
        {option('券成本承担方', 'cost', [
          ['本店', '本店'],
          ['活动方', '活动方'],
        ])}
        {option('单笔结算依据', 'basis', [
          ['match', '有效完局'],
          ['coupon', '实际核销'],
        ])}
        {[
          ['start', '开放报名 · 留空不限'],
          ['end', '截止时间 · 留空不限'],
        ].map(([k, v]) => (
          <label key={k}>
            {v}
            <input
              type="datetime-local"
              value={local(draft[k])}
              onChange={(e) => change(k, time(e.target.value))}
            />
          </label>
        ))}
      </div>
      <p>玩家预览　·　峡谷回归礼</p>
      <strong>
        过去 30 天未完成对局，报名后 2 小时内完成一场指定匹配或排位，送本店下次上机 30 分钟券。次日起 7
        天有效，每期一次。
      </strong>
      <p>
        {draft.seats} · 共 {draft.capacity} 份 · 北京时间 · 修改仅对新单生效，原有订单保留原规则。
      </p>
      <button disabled={busy} className="op15-strong" type="submit">
        <Check size={15} />
        保存演练配置
      </button>{' '}
      <button type="button" onClick={close}>
        取消
      </button>
    </form>
  )
}

function Line({ o, p, act, busy, confirm }) {
  const btn = (type, name, options = {}) => (
    <button disabled={busy} onClick={() => act({ type, id: o.id, ...options })}>
      {name}
    </button>
  )
  const correct = (type, name) => (
    <button
      className="op15-danger"
      disabled={busy}
      onClick={() =>
        confirm({
          type,
          id: o.id,
          reverse: true,
          label: name,
          tip:
            type === 'void'
              ? '保留原核验凭据。已用券需另行人工核查，未用券将失效。'
              : '仅冲正本笔演练结果，不扣减任何真实机时。',
        })
      }
    >
      {name}
    </button>
  )
  const overdue = o.status === 'pending' && p.now > (o.waitedAt || o.deadline) + day
  return (
    <details className="op15-line">
      <summary>
        <span>
          <strong>{o.id}</strong>
          <small>
            {o.player} · {o.source} · 规则 {o.version}
          </small>
        </span>
        <span>
          {stamp(o.joinedAt)}
          <small>
            {basis(o)} · {o.cost}承担券成本
          </small>
        </span>
        <span className={pending(o) ? 'op15-warn' : ''}>
          {state(o)}
          <small>
            {overdue ? '已等待 24 小时' : o.ticket ? '工单处理中' : charge(o) ? '可核对 1 笔' : '未计入'}
          </small>
        </span>
        <ChevronDown size={16} />
      </summary>
      <div className="op15-detail">
        <div>
          {o.history.map(({ time, label }, i) => (
            <div key={i} className="op15-event">
              <time>{stamp(time)}</time>
              {label}
            </div>
          ))}
        </div>
        <div>
          {[
            ['完局截止', o.deadline && stamp(o.deadline)],
            ['实际完局', stamp(o.endedAt)],
            ['厂商回执', o.proof],
            ['机时券', o.coupon],
            ['抵扣凭据', o.redemption],
            ['撤销凭据', o.reversal],
            ['核查工单', o.ticket],
          ].map(([label, id]) =>
            id && id !== '—' ? (
              <div key={label} className="op15-ref">
                <span>{label}</span>
                {id}
              </div>
            ) : null,
          )}
        </div>
      </div>
      {o.status === 'pending' && (
        <p>
          等待模拟厂商回传。已有对局可在玩家端提交回执，门店不能代判完局。未提交对局且超时满一天后可查原单。
        </p>
      )}
      {o.status === 'issuing' && <p>门店发券结果未确认。按原单查询后补发，不会重复生成。</p>}
      {o.review && <p>已使用的机时券需人工核对，处理前暂停本单结算。</p>}
      <div className="op15-actions">
        {o.status === 'issuing' && btn('resend', '查询并模拟补发')}
        {o.redeemPending && btn('checkRedeem', '查询抵扣结果')}
        {overdue && !o.endedAt && btn('checkMatch', '查询超时原单')}
        {!o.ticket && o.status !== 'void' && btn('ticket', '登记工单')}
        {(o.ticket || o.review) && btn('resolve', '核查完成 · 保留原单')}
        {o.proof &&
          !o.redeemPending &&
          o.status !== 'void' &&
          (o.review ? correct('resolve', '复核并冲正') : correct('void', '模拟厂商纠错'))}
      </div>
    </details>
  )
}

export function Operator15({ pilot: p }) {
  const [tab, select] = useState('待处理'),
    [search, find] = useState(''),
    [edit, setEdit] = useState(false),
    [confirm, setConfirm] = useState(null)
  const [period, setPeriod] = useState(0),
    [localBusy, lock] = useState(false),
    [message, show] = useState('')
  const inFlight = useRef(false)
  if (!p?.config || !p?.orders) return <section className="op15">正在读取本店演练数据…</section>
  const busy = p.busy || localBusy,
    c = p.config,
    orders = p.orders,
    summary = p.summary
  async function act(a) {
    if (inFlight.current || p.busy) return null
    inFlight.current = true
    lock(true)
    show('')
    try {
      const ok = await p.act(a)
      if (ok) {
        setConfirm(null)
        if (a.type === 'reset') {
          setEdit(false)
          find('')
          select('待处理')
          setPeriod(0)
        }
        show(
          {
            toggle: a.open ? '新报名已恢复' : '新报名已暂停，已有订单继续履约',
            resend: '已按原单查询并确认补发',
            reset: '本店演练已重置',
            advance: '演练时间已更新',
            config: '已保存本期规则',
          }[a.type] || '订单已更新',
        )
      }
      return ok
    } finally {
      inFlight.current = false
      lock(false)
    }
  }
  const all = orders.filter(
    (o) =>
      (!period || p.now - o.joinedAt < period * day) &&
      (!search.trim() ||
        [o.id, o.coupon, o.proof, o.redemption, o.ticket]
          .join(' ')
          .toLowerCase()
          .includes(search.trim().toLowerCase())),
  )
  const list = all.filter((o) => (tab === '待处理' ? pending(o) : tab === '可核对' ? charge(o) : true))
  const n = (fn) => all.filter(fn).length
  return (
    <section className="op15">
      <div className="op15-head">
        <div>
          <span className="op15-kicker">{p.store}　/　独立演练数据</span>
          <h1>厂商活动</h1>
        </div>
        <div className="op15-actions">
          <button disabled={busy} onClick={() => p.refresh()}>
            <RefreshCw size={15} />
            刷新
          </button>
          <button
            disabled={busy}
            onClick={() =>
              setConfirm({
                type: 'reset',
                label: '重置演练',
                tip: '清空本店所有测试身份的回归活动、机时券和演练时间，恢复初始配置。不影响真实业务或其他模块。',
              })
            }
          >
            <RotateCcw size={15} />
            重置演练
          </button>
        </div>
      </div>
      <div className="op15-clock">
        <span>
          <Clock3 size={15} /> {stamp(p.now)}　北京时间
        </span>
        <div className="op15-actions">
          <span>推进全店时间</span>
          {[
            [121, '+ 2 小时 1 分'],
            [1440, '模拟次日'],
            [8 * 1440, '+ 8 天'],
          ].map(([minutes, label]) => (
            <button key={minutes} disabled={busy} onClick={() => act({ type: 'advance', minutes })}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="op15-banner">
        <div className="op15-head">
          <div>
            <span className="op15-kicker">英雄联盟　/　WeGame 国服</span>
            <h2>
              峡谷回归礼　
              <small>
                {!c.open ? '已停投' : !p.enabled ? '非报名时段' : !p.remaining ? '已满额' : '开放报名'}
              </small>
            </h2>
            <p>
              {c.seats} · 剩余 {p.remaining} / {c.capacity} 份 · 按{basis(c)}核对
            </p>
          </div>
          <div className="op15-actions">
            <button disabled={busy} onClick={() => setEdit(!edit)}>
              <SlidersHorizontal size={15} />
              {edit ? '收起配置' : '活动配置'}
            </button>
            <button
              disabled={busy}
              className="op15-strong"
              onClick={() => act({ type: 'toggle', open: !c.open })}
            >
              {c.open ? <CirclePause size={15} /> : <CirclePlay size={15} />}
              {c.open ? '停投 · 暂停新报名' : '恢复投放'}
            </button>
          </div>
        </div>
        {edit && <Config config={c} act={act} busy={busy} close={() => setEdit(false)} />}
      </div>
      <div role="status" className="op15-status">
        {p.offline ? '连接已断开，当前显示上次数据' : message}
      </div>
      <div className="op15-metrics">
        {[
          ['报名', summary.joined],
          ['有效完局', summary.qualified],
          ['券已到账', summary.issued],
          ['已核销', summary.redeemed],
          ['撤销', summary.void],
          ['可核对', summary.net],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <p>
        本期全店累计 · 完局凭据独立留存。每单按报名时规则只核对一种结果，剔除撤销与争议。演练不产生应收款。
      </p>
      <div className="op15-head op15-inbox">
        <div className="op15-actions">
          {['待处理', '全部订单', '可核对'].map((name) => (
            <button key={name} aria-pressed={name === tab} onClick={() => select(name)}>
              {name}
              {name === '待处理' ? ' ' + n(pending) : ''}
            </button>
          ))}
        </div>
        <div className="op15-actions">
          <label className="op15-search">
            <Search size={15} />
            <input
              type="search"
              aria-label="搜索活动单号"
              placeholder="单号、凭据或券号"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </label>
          <select aria-label="报名时间" value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
            <option value="0">全部时间</option>
            <option value="1">近 24 小时</option>
            <option value="7">近 7 天</option>
          </select>
        </div>
      </div>
      <div className="op15-orders">
        {list.map((o) => (
          <Line key={o.id} o={o} p={p} act={act} busy={busy} confirm={setConfirm} />
        ))}
        {!list.length && (
          <div className="op15-empty">
            <TicketCheck size={29} />
            <strong>{tab === '待处理' && !search ? '没有待处理事项' : '暂无匹配记录'}</strong>
            <span>
              {!orders.length
                ? '通过玩家入口报名峡谷回归礼，活动单会出现在这里。'
                : '可切换时间范围或查看全部订单。'}
            </span>
            {orders.length > 0 && (
              <button
                onClick={() => {
                  setPeriod(0)
                  find('')
                  select('全部订单')
                }}
              >
                查看全部订单
              </button>
            )}
          </div>
        )}
      </div>
      <div className="op15-foot">
        <ReceiptText size={16} />
        当前检索 {all.length} 单 · 按完局可核对 {n((o) => charge(o) && o.basis === 'match')} 笔 · 按核销可核对{' '}
        {n((o) => charge(o) && o.basis === 'coupon')} 笔 · 不含厂商实收与门店分成
      </div>
      {confirm && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal()
          }}
          className="op15-confirm"
          aria-label={confirm.label}
          onCancel={() => setConfirm(null)}
        >
          <h2>{confirm.label}</h2>
          <p>{confirm.tip}</p>
          <div className="op15-actions">
            <button disabled={busy} onClick={() => setConfirm(null)}>
              取消
            </button>
            <button
              className="op15-danger"
              disabled={busy}
              onClick={() => act({ type: confirm.type, id: confirm.id, reverse: confirm.reverse })}
            >
              确认{confirm.label}
            </button>
          </div>
        </dialog>
      )}
    </section>
  )
}
