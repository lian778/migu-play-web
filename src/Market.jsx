import { FeedStats10, trackFeed10 } from './FeedStats10'
import { MallHistory } from './PartnerMall'
import { PoolOps } from './Pool'
import { StoreControls } from './Perks'
import { coveredByStore, billable } from './offers'
import React, { useState, useEffect, useRef, useCallback } from 'react'
import { ArrowUpRight, ChevronRight, Keyboard, ArrowDownToLine } from 'lucide-react'
import { useApp, Heading, Toggle, Modal } from './base'
import { games } from './data'

import { offers, cap, openRecord, money, stages, existingBoost } from './offers'

const blank = { orders: [], ledger: [], enabled: {}, now: 0, remaining: 0 }
const time = (t) => new Date(t).toLocaleTimeString('zh-CN', { hour12: false })
const shortDate = (t) => new Date(t).toLocaleString('zh-CN', { hour12: false })
const labels = {
  event: '游戏活动',
  boost: '游戏加速器',
}
export function useCommerce(ops, toast, visit) {
  const [state, set] = useState(blank),
    guard = useRef(false),
    [busy, lock] = useState(false),
    seq = useRef(0)
  const fetchState = useCallback(
    async (action) => {
      if (guard.current) return
      const id = ++seq.current
      if (action) {
        guard.current = true
        lock(true)
      }
      try {
        const resp = await fetch('/api/market' + (ops ? '?view=ops' : ''), {
          method: action ? 'POST' : 'GET',
          headers: {
            'X-Player': visit,
            ...(ops ? { 'X-Migu-Staff': sessionStorage.getItem('migu.op15') || '' } : {}),
            'Content-Type': 'application/json',
          },
          body: action ? JSON.stringify(action) : undefined,
          signal: AbortSignal.timeout(5500),
        })
        const result = await resp.json()
        if (id !== seq.current) return
        if (!resp.ok) {
          toast(result.error || '请重新打开服务')
          return
        }
        set({ ...result, ops })
        return result
      } catch {
        if (id === seq.current) set((prev) => ({ ...prev, offline: true }))
        if (action) toast('请连接本机服务，核实最新订单后重试')
      } finally {
        if (action) {
          guard.current = false
          lock(false)
        }
      }
    },
    [ops, toast, visit],
  )
  useEffect(() => {
    fetchState()
    const handler = () => {
      if (!document.hidden) fetchState()
    }
    const timer = setInterval(handler, 4500)
    window.addEventListener('focus', handler)
    return () => {
      seq.current++
      clearInterval(timer)
      window.removeEventListener('focus', handler)
    }
  }, [fetchState])
  return { ...(state.ops === ops ? state : blank), offline: state.offline, busy, act: fetchState }
}

export function DeviceCheck() {
  const { token } = useApp()
  const [devices, set] = useState(null),
    [busy, lock] = useState(false)
  async function inspect() {
    lock(true)
    try {
      const res = await fetch('/api/devices', {
        method: 'POST',
        headers: { 'X-Player': token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'inspect' }),
        signal: AbortSignal.timeout(6000),
      })
      set((await res.json()).devices || [])
    } catch {
      set([])
    } finally {
      lock(false)
    }
  }
  return (
    <div className="market-devices">
      <button className="secondary" disabled={busy} onClick={inspect}>
        <Keyboard size={18} />
        {busy ? '正在识别' : devices ? '重新识别' : '识别本机键鼠'}
      </button>
      {devices?.map((d) => (
        <p key={d.type + d.name}>
          <b>{d.type}</b>　{d.name}
        </p>
      ))}
      {devices?.length === 0 && <p>无法读取具体型号，仍可使用下方按键测试。</p>}
      <small>点击后只在本机读取系统报告的设备名称，不保存结果。云机上可能只显示虚拟设备。</small>
    </div>
  )
}

function TicketDetails({ o, initial }) {
  const { commerce: c, open } = useApp()
  const [confirm, ask] = useState(false)
  const [game, choose] = useState(
    o.status === 'earned' && offers.event.games.includes(initial) ? initial : o.game,
  )
  const spec = offers[o.kind]
  const actions = (type) => c.act({ type, id: o.id, game })
  const conflict =
    o.status === 'earned' && (existingBoost(c.orders, game, c.now) || coveredByStore(c.plan, game))
  const remaining = Math.ceil((o.until - c.now) / 60000)
  const message = {
    joined: '打开 GTA VI 启动演示，完成一次存档载入演练即可领取加速券。活动为本机模拟。',
    earned: '选一款游戏使用加速体验券，仅模拟核销。',
    paid: '已模拟付款。等待服务商回执，10 分钟未履约将自动原路退回。',
    done: o.included ? '本店包月已覆盖，玩家支付 ¥0。此单不计佣金。' : '已收到模拟服务回执。',
    settled: '已完成模拟对账，仍可申请售后。',
    refund: '售后已受理，待经营端核准。核准前暂停结算。',
    returned: '模拟款项已原路退回。',
    void: '活动核销已撤销，体验券已失效。',
    expired: '已超过活动时间，未核销。',
    ended: '本次上机权益已结束。',
  }
  return (
    <>
      <div className="mk-ticket">
        <small>{spec.vendor} · 演练</small>
        <h3>
          {spec.title} · {stages[o.status]}
        </h3>
        <p>{message[o.status]}</p>
        {['joined', 'earned'].includes(o.status) && <p>请在 {time(o.until)} 前完成挑战并使用。</p>}
        {['done', 'settled'].includes(o.status) && (
          <p>
            {games[o.game].name} · {remaining > 0 ? '体验剩余约 ' + remaining + ' 分钟' : '体验已结束'}
          </p>
        )}
        {o.price > 0 && (
          <b>
            {games[o.game].name}　{money(o.price)}
          </b>
        )}
      </div>
      {o.status === 'earned' && <GameSelect spec={spec} game={game} choose={choose} />}
      {conflict && <p className="hint">这款游戏已有加速服务，请换一款游戏使用体验券。</p>}
      <div className="mk-facts">
        <div>
          <span>体验单号</span>
          {o.id}
        </div>
        {o.receipt && (
          <div>
            <span>履约回执</span>
            {o.receipt}
          </div>
        )}
        {o.history.map((x, i) => (
          <div key={i}>
            <span>{stages[x.status]}</span>
            {shortDate(x.time)}
          </div>
        ))}
      </div>
      <div className="mk-actions">
        {o.status === 'joined' && (
          <button className="primary" onClick={() => open('concept')}>
            载入示例存档
          </button>
        )}
        {o.status === 'earned' && (
          <button disabled={c.busy || conflict} className="primary" onClick={() => actions('redeem')}>
            使用 30 分钟体验券
          </button>
        )}
        {o.status === 'paid' && !confirm && (
          <button
            className="primary"
            disabled={c.busy || !c.enabled[o.kind] || (o.kind === 'boost' && coveredByStore(c.plan, o.game))}
            onClick={() => actions('fulfil')}
          >
            {o.kind === 'boost' && coveredByStore(c.plan, o.game)
              ? '本店已包月，请退款'
              : c.enabled[o.kind]
                ? '模拟服务商履约'
                : '已暂停，可退款'}
          </button>
        )}
        {o.price > 0 &&
          ['paid', 'done', 'settled'].includes(o.status) &&
          (confirm ? (
            <>
              <button
                className="danger"
                disabled={c.busy}
                onClick={() => {
                  ask(false)
                  actions('refund')
                }}
              >
                确认全额退款
              </button>
              <button className="secondary" onClick={() => ask(false)}>
                取消
              </button>
            </>
          ) : (
            <button className="secondary" onClick={() => ask(true)}>
              申请退款
            </button>
          ))}
        <button className="text green" onClick={() => open('shop', { kind: 'orders' })}>
          我的订单
          <ChevronRight size={16} />
        </button>
      </div>
    </>
  )
}
function GameSelect({ spec, game, choose }) {
  const { commerce: c } = useApp()
  return (
    <label className="mk-select">
      适用游戏
      <select value={game} onChange={(e) => choose(e.target.value)}>
        {spec.games.map((k) => (
          <option key={k} value={k}>
            {games[k].name}
            {(spec === offers.boost || spec === offers.event) && coveredByStore(c.plan, k)
              ? ' · 本店已包月'
              : ''}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Shop({ arg }) {
  const { kind, id } = arg
  const { commerce: c, open } = useApp()
  const spec = offers[kind]
  const [game, choose] = useState(spec?.games.includes(arg.game) ? arg.game : spec?.games[0])
  const included = kind === 'boost' && coveredByStore(c.plan, game)
  const [selected, select] = useState(id)
  const order = c.orders.find((x) =>
    selected ? x.id === selected : x.kind === kind && (kind === 'event' || openRecord(x, c.now)),
  )
  useEffect(() => {
    if (order && !selected) select(order.id)
  }, [order?.id, selected])
  const start = async () => {
    const newState = await c.act({
      type: 'start',
      kind,
      game,
      included,
    })
    const created = newState?.orders[0]
    if (created) {
      select(created.id)
      if (event && arg.promotion?.shop === created.kind) trackFeed10('claim', arg.promotion)
    }
  }
  const event = kind === 'event'
  const soldOut = event && offers.event.games.every((g) => coveredByStore(c.plan, g))
  const allowed = c.enabled[kind] && !c.offline && !soldOut
  const covered = kind === 'boost' && existingBoost(c.orders, game, c.now)
  const otherBoost =
    kind === 'boost' && arg.game === game && order && order.game !== game && openRecord(order, c.now)
  const coupon =
    kind === 'boost' &&
    c.enabled.event &&
    offers.event.games.includes(game) &&
    c.orders.some((x) => x.status === 'earned')
  return (
    <Modal title={labels[kind]} wide="market-modal">
      <>
        <div className="mk-notice">
          {c.offline ? '本机服务未连接，最新状态待确认' : '本机演练 · 不收费，不开通真实服务'}
        </div>
        {order ? (
          <>
            {otherBoost && (
              <p className="desc" role="status">
                {games[game].name}加速未启用。请等{games[order.game].name}
                的加速订单结束后再试。下方是原订单，本次没有新增费用。
              </p>
            )}
            <TicketDetails o={order} initial={arg.game} />
          </>
        ) : (
          <>
            {event ? (
              <>
                <div className="mk-ticket mk-event">
                  <small>GTA VI 存档体验</small>
                  <h3>载入示例存档，领 30 分钟加速券</h3>
                  <p>报名后 30 分钟内完成挑战并兑换，限本次上机一次。可用于 CS2、Apex 英雄或绝地求生。</p>
                </div>
                <p className="desc">
                  {soldOut
                    ? '本店已包月覆盖所有适用游戏，无需领券。'
                    : '本期还可报名 ' + c.remaining / spec.fee + ' 人。已包月游戏不重复用券。'}
                </p>
              </>
            ) : (
              <>
                <div className="mk-ticket">
                  <small>{spec.vendor} · 演练价</small>
                  <h3>
                    {included ? '本店已包月 · ¥0' : money(spec.price)} <small> / 2 小时</small>
                  </h3>
                  <p>
                    {included
                      ? '本机已覆盖此游戏，不扣个人时长或体验券。仅模拟启用。'
                      : '按次使用，不自动续费。仅演练游戏选择与服务激活，不修改本机网络。'}
                  </p>
                </div>
                <GameSelect spec={spec} game={game} choose={choose} />
                {coupon && !covered && !included && (
                  <button className="text green" onClick={() => open('shop', { kind: 'event', game })}>
                    有一张 30 分钟加速券，去使用
                    <ChevronRight size={16} />
                  </button>
                )}
                {included && !covered ? (
                  <p className="hint">使用门店套餐不产生个人订单费用。</p>
                ) : covered ? (
                  <p className="desc">这款游戏已有加速服务，无需重复购买。可在「我的订单」查看剩余时间。</p>
                ) : (
                  <p className="hint">
                    确认后生成模拟支付单，只记录游戏和服务信息。未履约可直接退款，已履约可申请全额退款并由经营端审核。
                  </p>
                )}
              </>
            )}
            <div className="mk-actions">
              <button
                className="primary"
                disabled={c.busy || covered || !allowed || (event && !c.remaining)}
                onClick={start}
              >
                {included && !covered && allowed
                  ? '启用本店加速'
                  : covered
                    ? '已享加速'
                    : !allowed
                      ? '当前暂不可用'
                      : event
                        ? c.remaining
                          ? '报名挑战'
                          : '本期已满'
                        : '模拟支付 ' + money(spec.price)}
              </button>
              <button className="text green" onClick={() => open('shop', { kind: 'orders' })}>
                我的订单
                <ChevronRight size={16} />
              </button>
            </div>
          </>
        )}
      </>
    </Modal>
  )
}

function exportLedger(rows) {
  const content = [
    ['演练批次', '时间', '体验单号', '履约回执', '项目', '渠道费（元）', '门店（元）', '平台（元）'],
    ...rows.map((x) => [
      x.batch,
      shortDate(x.time),
      x.order,
      x.receipt,
      labels[x.kind],
      ...[x.fee, x.store, x.platform].map((y) => (y / 100).toFixed(2)),
    ]),
  ]
    .map((r) => r.join(','))
    .join('\r\n')
  const file = URL.createObjectURL(new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = file
  link.download = 'migu_本机演练分账.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(file), 1500)
}
export function Ops() {
  const { commerce: c, nav } = useApp()
  const [filter, select] = useState('全部')
  const [managePool, showPool] = useState(false)
  const [review, ask] = useState(null)
  const totals = (key) => c.ledger.reduce((t, l) => t + l[key], 0)
  const orders = c.orders.filter(
    (x) =>
      filter === '全部' ||
      (filter === '待核对' && x.status === 'done' && billable(x)) ||
      (filter === '售后' && ['refund', 'returned', 'void'].includes(x.status)),
  )
  const pending = c.orders.filter((x) => x.status === 'refund').length
  const prompts = {
    approve: '核准全额退款',
    void: '撤销活动核销',
    settle: '确认对账',
  }
  function button(type, o) {
    return (
      <button key={type} className="secondary" disabled={c.busy} onClick={() => ask({ type, o })}>
        {prompts[type]}
      </button>
    )
  }
  return (
    <div className="page market-ops">
      <Heading label="经营演练">
        <button className="secondary" onClick={() => nav('services')}>
          玩家视角
        </button>
        <a className="primary" href="/value.html" target="_blank" rel="noreferrer">
          测算收益
          <ArrowUpRight size={16} />
        </a>
      </Heading>
      <div className="pc-opsbar">
        <button className="secondary" aria-expanded={managePool} onClick={() => showPool(!managePool)}>
          {managePool ? '收起机房管理' : '机房游戏管理'}
        </button>
        <a href="/sizing.html" target="_blank" rel="noreferrer" className="text green">
          容量试算 <ArrowUpRight size={15} />
        </a>
      </div>
      {managePool && <PoolOps />}
      <p className="desc">
        本店运营演练 · 服务订单与厂商活动分别核对。金额均为演练值，不产生真实收款或转账。
      </p>
      {c.offline && <p className="offline">本机连接中断，数据可能过期。</p>}
      <section className="mk-metrics">
        {[
          ['待审核退款', pending + ' 笔'],
          ['渠道费净额', money(totals('fee'))],
          ['门店分成', money(totals('store'))],
          ['平台留存', money(totals('platform'))],
        ].map(([label, val]) => (
          <div key={label}>
            <small>{label}</small>
            <strong>{val}</strong>
          </div>
        ))}
      </section>
      <FeedStats10 />
      <StoreControls />
      <MallHistory />
      <div className="mk-split">
        <h3>服务准入</h3>
        <button className="text green" onClick={() => ask('terms')}>
          合作与结算条件
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="mk-switches">
        {Object.entries(offers).map(([k, spec]) => (
          <div key={k}>
            <span>
              <b>{spec.title}</b>
              <small>
                {
                  {
                    event: '每核销 ¥2 · 剩余 ' + c.remaining / spec.fee + ' 个名额',

                    boost: '¥6 / 次 · 渠道费 20%',
                  }[k]
                }
              </small>
            </span>
            <Toggle
              label={spec.title}
              value={c.enabled[k]}
              set={(on) => c.act({ type: 'toggle', kind: k, on })}
            />
          </div>
        ))}
      </div>
      <p className="hint">
        加速券活动演练预算 {money(cap)}
        ，报名先占名额，超时未用自动释放。暂停后停止新单，保留售后。陪玩和租号均为模拟，未接通真实交易。
      </p>
      <div className="mk-split">
        <h3>服务记录</h3>
        <div className="segments">
          {['全部', '待核对', '售后'].map((k) => (
            <button key={k} aria-pressed={k === filter} onClick={() => select(k)}>
              {k}
            </button>
          ))}
        </div>
      </div>
      <div className="mk-table">
        {orders.length === 0 && (
          <div className="mk-none">
            {filter === '全部' ? '切换到玩家视角，报名挑战或模拟购买加速服务。' : '暂无符合条件的记录。'}
          </div>
        )}
        {orders.map((o) => (
          <div key={o.id} className="mk-tr">
            <div>
              <b>{offers[o.kind].title}</b>
              <small>
                {games[o.kind === 'event' && !o.receipt ? 'gta6' : o.game].name} · {time(o.created)}
              </small>
            </div>
            <div>
              <b>{o.id}</b>
              <small>{o.receipt || '暂无回执'}</small>
            </div>
            <div>
              <b>{stages[o.status]}</b>
              <small>{o.price ? money(o.price) : '玩家免费'}</small>
            </div>
            <div className="mk-actions">
              {o.status === 'done' && billable(o) && button('settle', o)}
              {o.included && <small>权益使用 · 不计佣</small>}
              {o.status === 'refund' && button('approve', o)}
              {o.kind === 'event' && ['done', 'settled'].includes(o.status) && button('void', o)}
            </div>
          </div>
        ))}
      </div>
      <div className="mk-split">
        <h3>分账流水</h3>
        <button className="secondary" disabled={!c.ledger.length} onClick={() => exportLedger(c.ledger)}>
          <ArrowDownToLine size={16} />
          导出 CSV
        </button>
      </div>
      <p className="hint">
        核对后入账，门店分得渠道费的 30%。退款或撤销按原单冲回，平台留存尚未扣除运营与特权成本。
      </p>
      <div className="mk-table">
        {c.ledger.length === 0 && <div className="mk-none">确认第一笔对账后，在这里核对分成明细。</div>}
        {c.ledger.map((x) => (
          <div className="mk-tr" key={x.batch}>
            <div>
              <b>
                {x.fee < 0 ? '冲回' : '入账'} · {labels[x.kind]}
              </b>
              <small>
                {x.batch} · {time(x.time)}
              </small>
            </div>
            <div>
              <b>{x.order}</b>
              <small>{x.receipt}</small>
            </div>
            <div>
              <b>{money(x.fee)}</b>
              <small>渠道费</small>
            </div>
            <div>
              <b>平台 {money(x.platform)}</b>
              <small>门店 {money(x.store)}</small>
            </div>
          </div>
        ))}
      </div>
      {review === 'terms' ? (
        <PartnerTerms close={() => ask(null)} />
      ) : (
        review && (
          <Modal title={prompts[review.type]} onClose={() => ask(null)}>
            <div className="mk-notice">本机演练</div>
            <h3>
              {offers[review.o.kind].title} · {review.o.id}
            </h3>
            <p className="desc">
              {review.o.receipt || '活动方回传'} ·{' '}
              {review.type === 'settle'
                ? '按回执计入渠道费 ' + money(offers[review.o.kind].fee)
                : '如已对账，将按原记录冲回门店及平台分成。'}
            </p>
            <div className="mk-actions">
              <button className="secondary" onClick={() => ask(null)}>
                取消
              </button>
              <button
                className="primary"
                disabled={c.busy}
                onClick={async () => {
                  await c.act({ type: review.type, id: review.o.id })
                  ask(null)
                }}
              >
                确认
              </button>
            </div>
          </Modal>
        )
      )}
    </div>
  )
}
const terms = [
  [
    '腾讯游戏人生与网吧特权',
    '待书面确认',
    '英雄联盟由门店向中国电信直接采购。咪咕不转卖、不加价、不捆绑。展示与云机适配需另核权。',
  ],
  [
    '活动方与游戏发行商',
    '首单候选',
    '一笔预算只对应一个来源。按通过去重与验收的核销回执结算。约定库存、发奖、重试和补发责任，预算耗尽停投。',
  ],
  [
    '游戏加速服务商',
    '首单候选',
    '先排除门店包时和已有权益。验证云机至游戏服链路，激活失败全退。按已履约且扣除退款的实付金额分成。',
  ],
  [
    'Steam 与 WeGame',
    '授权待核',
    '身份、游戏库和战绩逐项申请。仅按用户请求查看，解绑后清理会话数据。用户清单不交给商业伙伴。',
  ],
  [
    '键鼠与外设服务商',
    '本地验证',
    '先分清门店实物和远程虚拟设备。品牌活动应另获许可，按核实的体验结果计费。设备识别本身不产生收入。',
  ],
  [
    '开黑陪玩服务商',
    '二期预演',
    '双方成年核验、行为管理、举报处理及迟到退款通过后开放。仅支持本人账号同玩。',
  ],
  [
    '租号及账号交易',
    '暂不准入',
    '无权利方明确许可的账号不展示、不开单、不导流。优先洽谈官方网吧许可、试玩或明确获准的道具服务。',
  ],
]
function PartnerTerms({ close }) {
  return (
    <Modal title="合作与结算条件" onClose={close} wide="market-modal">
      <p className="mk-notice">以下均为拟议合作，不代表签约或获得授权。</p>
      <div className="mk-partners">
        {terms.map(([label, status, text]) => (
          <details key={label}>
            <summary>
              <b>{label}</b>
              <span>{status}</span>
              <ChevronRight size={16} />
            </summary>
            <p className="desc">{text}</p>
          </details>
        ))}
      </div>
      <p className="hint">上线前逐项核对资质、真实报价、回执、对账样单和紧急下线联系人。</p>
    </Modal>
  )
}
