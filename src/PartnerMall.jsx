import { perksFor } from './Perks'
import { QuickStats19 } from './Stats19'
import { Gallery18, Picker18 } from './Gallery18'
import { ServiceNav17 } from './ServiceNav17'
import React, { useState, useEffect } from 'react'
import { Headphones, KeyRound, ClipboardList, ChevronRight, Star } from 'lucide-react'
import { useApp, Modal, Icon, Empty, Toggle } from './base'
import { games } from './data'
import { offers, stages, openRecord, money } from './offers'
import { listings, products, mallGames, ongoing, statusText, splitOrder } from './providerData'
import { Catalog, Portrait, ExtraInfo, availableAt, starts, Choices } from './Mall10'
import { Deal, useNewCustomer } from './ShopFaces16'
import './partner-mall.css'
import './shop16.css'
const format = (t) =>
  new Date(t).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
const amount = (v) => '¥' + v.toFixed(2)
const supplier = (kind) => (kind === 'play' ? '陪玩俱乐部 A · 模拟' : '租赁服务商 B · 模拟')
const art = (i) => {
  const g = games[i.game]
  if (Number(i.id.slice(1)) >= 6 && g.shots?.length)
    return g.shots[i.kind === 'play' ? 0 : g.shots.length - 1]
  return i.kind === 'play' ? g.hero : g.art
}
const current = (p) => (p.partnerOrders || []).filter((o) => products[o.item])
const tabs = [
  ['play', '游戏陪玩', Headphones],
  ['rent', '游戏租号', KeyRound],
  ['orders', '我的订单', ClipboardList],
]
function Pick({ label, options, choice, set }) {
  return (
    <div className="pm-pick">
      <b>{label}</b>
      <div>
        {options.map((x) => (
          <button aria-pressed={x === choice} key={x} onClick={() => set(x)}>
            {x}
          </button>
        ))}
      </div>
    </div>
  )
}
function Checkout({ item: i, close, place, orders, initialTime, initialSlide, offer }) {
  const play = i.kind === 'play'
  const { nav, commerce } = useApp()
  const slots = starts(i)
  const [time, book] = useState(initialTime || slots[0]),
    [length, extend] = useState((i.minimum || 1) + ' 小时'),
    [style, setStyle] = useState('正常交流'),
    [checked, agree] = useState(false),
    [review, quote] = useState(false)
  const sale = !play && parseInt(length) >= 4 && i.discount < 1
  const subtotal = Math.round(i.price * parseInt(length) * (sale ? i.discount : 1) * 100) / 100
  const saving = offer.active ? offer.value : 0
  const total = Math.round((subtotal - saving) * 100) / 100
  const blocked = !availableAt(i, orders, time, length)
  const nextTime = slots.find((t) => availableAt(i, orders, t))
  return (
    <Modal title={review ? '确认订单' : play ? '预约陪玩' : '租号详情'} onClose={close} wide="pm-modal">
      <div className="pm-box">
        <div
          className="pm-intro"
          style={{
            backgroundImage: 'linear-gradient(90deg,#08080afa,#12121696 60%,#0003),url(' + art(i) + ')',
          }}
        >
          {play && <Portrait item={i} />}
          <div>
            <small>
              {games[i.game].name} · {i.type} · {i.voice}
            </small>
            <h3>{i.name}</h3>
            <small>
              {play
                ? i.rating +
                  ' 分 · 完成 ' +
                  i.count +
                  ' 单 · ' +
                  (nextTime === '现在' ? '接单中' : nextTime ? '可预约' : '已约满')
                : i.intro + ' · 剩 ' + availableAt(i, orders) + ' 个'}
            </small>
          </div>
        </div>
        {!review ? (
          <>
            <ExtraInfo item={i} initialSlide={initialSlide} />
            {play ? (
              <p>{i.intro} 本人持号同玩。人物照片仅作示意，服务为模拟。</p>
            ) : (
              <p>仅模拟库存、计时与退款，不提供真实账号或登录服务。</p>
            )}
            {perksFor(commerce, i.game).available && !play && (
              <button className="pm-link" onClick={() => nav('perks')}>
                本店已包月，先看免费权益
                <ChevronRight size={14} />
              </button>
            )}
            {play && (
              <>
                <Pick label="开始时间" choice={time} set={book} options={slots} />
                <Pick
                  label="交流偏好"
                  choice={style}
                  set={setStyle}
                  options={['正常交流', '少说多玩', '全程文字']}
                />
              </>
            )}
            {!play && i.discount < 1 && <small className="rent-tip10">租 4 小时享 9 折，可叠加首单券</small>}
            <Pick
              label={play ? '陪玩时长' : '租用时长'}
              options={(play ? [1, 2, 3] : [1, 2, 4].filter((t) => t >= i.minimum)).map((t) => t + ' 小时')}
              choice={length}
              set={extend}
            />
          </>
        ) : (
          <>
            <div className="pm-slip">
              <p>
                <span>服务方</span>
                {supplier(i.kind)}
              </p>
              <p>
                <span>开始方式</span>
                {time}
              </p>
              {play && (
                <p>
                  <span>交流偏好</span>
                  {style}
                </p>
              )}
              <p>
                <span>时长</span>
                {length}
              </p>
            </div>
            <p>可在「我的订单」申请全额模拟退款。本次仅在本机演练，不扣款、不向第三方传输资料。</p>
            <label className="pm-agree">
              <input type="checkbox" checked={checked} onChange={(e) => agree(e.target.checked)} />
              我已满 18 岁，确认仅模拟下单
            </label>
          </>
        )}
        <Deal offer={offer} review={review} />
        <div className="pm-total">
          <span>
            ¥{i.price} × {parseInt(length)} 小时{sale ? ' × 9 折' : ''}
            {saving > 0 ? ' − ¥' + saving : ''}
          </span>
          <b>{amount(total)}</b>
        </div>
        {blocked && (
          <small>
            {play ? '该时段与已有预约重叠，请换个时段。' : '这款体验号暂时没有剩余库存。'}
            可在「我的订单」查看。
          </small>
        )}
        <div className="pm-cta">
          <button className="secondary" onClick={() => (review ? quote(false) : close())}>
            {review ? '修改' : '取消'}
          </button>
          <button
            className="primary"
            disabled={blocked || (review && !checked)}
            onClick={() =>
              review
                ? place({
                    item: i.id,
                    kind: i.kind,
                    time,
                    length,
                    style: play ? style : null,
                    total,
                    saving,
                    subtotal,
                  })
                : quote(true)
            }
          >
            {review ? '模拟支付 ' + amount(total) : '核对订单'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
function Receipt({ order: o, close, patch }) {
  const [refund, request] = useState(false),
    [why, reason] = useState('临时有事')
  const i = products[o.item],
    play = o.kind === 'play'
  const next = (value) => {
    request(false)
    patch(o.id, value)
  }
  const timeline = {
    waiting: play ? '等待陪玩确认预约。' : '等待虚拟库存分配。',
    active: play ? '预约已确认，可模拟双方完成服务。' : '模拟体验中，不会提供游戏账号或登录信息。',
    done: '已完成模拟履约，可评价或申请售后。',
    reviewing: '服务商正在核对申请，暂不计入结算。',
    back: '已全额模拟退回，订单不再计入结算。',
  }
  return (
    <Modal title={refund ? '申请退款' : '商城订单'} onClose={close} wide="pm-modal">
      <div className="pm-box">
        <div className="pm-summary">
          <Icon id={i.game} size={46} />
          <div>
            <h3>
              {i.name} · {statusText(o)}
            </h3>
            <small>
              {games[i.game].name} · {i.type} · {o.length}
            </small>
          </div>
        </div>
        <div className="pm-slip">
          <p>
            <span>订单号</span>
            {o.id}
          </p>
          <p>
            <span>下单时间</span>
            {format(o.created)}
          </p>
          <p>
            <span>服务方</span>
            {supplier(o.kind)}
          </p>
          <p>
            <span>开始方式</span>
            {o.time}
            {o.style ? ' · ' + o.style : ''}
          </p>
          {o.saving > 0 && (
            <p>
              <span>首单优惠</span>
              {amount(o.subtotal)} − {amount(o.saving)}
            </p>
          )}
          <p>
            <span>模拟金额</span>
            {amount(o.total)}
          </p>
          {o.reason && (
            <p>
              <span>退款原因</span>
              {o.reason}
            </p>
          )}
        </div>
        {refund ? (
          <>
            <Pick
              label="退款原因"
              options={['临时有事', '未按时开始', '服务不符']}
              choice={why}
              set={reason}
            />
            <p>仅演练原路全额退款，需服务商审核。</p>
            <div className="pm-cta">
              <button className="secondary" onClick={() => request(false)}>
                返回
              </button>
              <button
                className="primary"
                onClick={() => next({ status: 'reviewing', before: o.status, reason: why })}
              >
                提交退款申请
              </button>
            </div>
          </>
        ) : (
          <>
            <p>
              {timeline[o.status]}
              {o.saving > 0 && o.status === 'back' ? '首单券已退回，本次上机可再使用。' : ''}
            </p>
            {o.status === 'done' && (
              <div className="pm-rate">
                服务评价{' '}
                {[1, 2, 3, 4, 5].map((n) => (
                  <button aria-label={n + ' 星'} key={n} onClick={() => next({ rating: n })}>
                    <Star size={21} fill={o.rating >= n ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            )}
            <div className="pm-cta">
              {o.status !== 'reviewing' && o.status !== 'back' && (
                <button className="secondary" onClick={() => request(true)}>
                  申请退款
                </button>
              )}
              {o.status === 'waiting' && (
                <button className="primary" onClick={() => next({ status: 'active' })}>
                  {play ? '模拟接单' : '模拟分配'}
                </button>
              )}
              {o.status === 'active' && (
                <button className="primary" onClick={() => next({ status: 'done' })}>
                  {play ? '确认服务完成' : '结束模拟体验'}
                </button>
              )}
              {o.status === 'reviewing' && (
                <>
                  <button className="secondary" onClick={() => next({ status: o.before, reason: null })}>
                    撤回申请
                  </button>
                  <button className="primary" onClick={() => next({ status: 'back' })}>
                    模拟同意退款
                  </button>
                </>
              )}
              {['done', 'back'].includes(o.status) && (
                <button className="primary" onClick={close}>
                  完成
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
// 仅合并列表展示。商城以元计价，门店服务以分计价，详情和售后沿用各自的订单流程。
function partnerRow(o) {
  const item = products[o.item]
  return {
    id: o.id,
    created: o.created,
    type: o.kind === 'play' ? '游戏陪玩' : '游戏租号',
    game: item.game,
    title: item.name + ' · ' + item.type,
    note: games[item.game].name + ' · ' + o.length,
    price: amount(o.total),
    status: statusText(o),
    group: ['reviewing', 'back'].includes(o.status) ? '退款与售后' : ongoing(o) ? '进行中' : '已完成',
  }
}
function serviceRow(o, now) {
  const activity = o.kind === 'event'
  const game = o.kind === 'event' ? 'gta6' : o.game
  const active = openRecord(o, now)
  const fulfilled = ['done', 'settled'].includes(o.status)
  const label = offers[o.kind].title
  return {
    id: o.id,
    created: o.created,
    service: o.kind,
    type: activity ? '游戏活动' : label,
    game,
    title: label,
    note:
      o.kind === 'event' ? (fulfilled ? games[o.game].name + ' · 加速体验' : '存档挑战') : games[game].name,
    price: o.price ? money(o.price) : o.included ? '本店包月' : '免费',
    status: fulfilled ? (active ? '使用中' : '已完成') : stages[o.status],
    group: ['refund', 'returned'].includes(o.status)
      ? '退款与售后'
      : active
        ? '进行中'
        : fulfilled
          ? '已完成'
          : '已关闭',
  }
}
function Orders({ orders, show }) {
  const { nav, open, commerce: c } = useApp()
  const [filter, select] = useState('全部')
  const [type, choose] = useState('全部类型')
  const rows = [...orders.map(partnerRow), ...c.orders.map((o) => serviceRow(o, c.now))].sort(
    (a, b) => b.created - a.created,
  )
  const visible = rows.filter(
    (o) => (filter === '全部' || o.group === filter) && (type === '全部类型' || o.type === type),
  )
  const loading = !c.now && !c.offline
  return (
    <>
      <div className="pm-order-tools">
        <div className="pm-filter">
          {['全部', '进行中', '已完成', '退款与售后', '已关闭'].map((x) => (
            <button key={x} onClick={() => select(x)} aria-pressed={filter === x}>
              {x}
            </button>
          ))}
        </div>
        <Choices
          name="订单类型"
          items={['全部类型', '游戏陪玩', '游戏租号', '游戏加速器', '游戏活动']}
          value={type}
          set={choose}
        />
      </div>
      <div className="pm-note">
        <span aria-live="polite">本次上机 · {visible.length} 条记录 · 仅供演练</span>
        <button className="pm-link" onClick={() => nav('services/tools')}>
          查看游戏工具 <ChevronRight size={14} />
        </button>
      </div>
      {c.offline && (
        <p className="pm-note" role="status">
          门店服务连接中断，加速及活动记录可能未更新。
          <button className="pm-link" onClick={() => c.act()}>
            重新连接
          </button>
        </p>
      )}
      {loading && (
        <p className="pm-note" role="status">
          正在同步门店服务记录…
        </p>
      )}
      {!visible.length &&
        !loading &&
        (!rows.length ? (
          <Empty title="这里还没有订单" desc="本次上机的陪玩、租号、加速和活动记录会显示在这里。">
            <button className="secondary" onClick={() => nav('mall/play')}>
              去逛逛
            </button>
          </Empty>
        ) : (
          <Empty title="没有符合条件的订单">
            <button
              className="secondary"
              onClick={() => {
                select('全部')
                choose('全部类型')
              }}
            >
              清空筛选
            </button>
          </Empty>
        ))}
      {visible.map((o) => (
        <button
          key={o.id}
          className="pm-order"
          data-partner-order={o.service ? undefined : o.id}
          data-service-order={o.service ? o.id : undefined}
          onClick={() => (o.service ? open('shop', { kind: o.service, id: o.id }) : show(o.id))}
        >
          <Icon id={o.game} size={40} />
          <span>
            <b>{o.title}</b>
            <small>
              {o.note} · {format(o.created)}
            </small>
          </span>
          <span>
            <b>{o.price}</b>
            <small>{o.status}</small>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
    </>
  )
}
function Store({ section: sectionArg, gameId, initialListing }) {
  const featured = sectionArg === 'featured'
  const section =
    featured || Object.hasOwn(listings, sectionArg) || sectionArg === 'orders' ? sectionArg : 'play'
  const { pref, update, nav, commerce: c, token, toast, clearListing16 } = useApp()
  const orders = current(pref)
  const offers16 = useNewCustomer(token, orders)
  const [initialSlide, setSlide] = useState(0)
  const [game, choose] = useState(mallGames.includes(gameId) ? gameId : ''),
    [item, setItem] = useState(() =>
      Object.hasOwn(products, initialListing) ? products[initialListing] : null,
    ),
    [initialTime, setInitialTime] = useState(null),
    [number, detail] = useState(null),
    [info, about] = useState(false)
  useEffect(() => {
    if (initialListing && Object.hasOwn(products, initialListing)) {
      detail(null)
      setSlide(0)
      setInitialTime(null)
      setItem(products[initialListing])
    }
  }, [initialListing])
  function show(value, time = null, slide = 0) {
    if (!value && initialListing) clearListing16()
    setSlide(slide)
    setItem(value)
    setInitialTime(time)
  }
  const serving = orders.find((o) => o.id === number)
  const play = section === 'play'
  const paused = pref.pausedServices?.[section]
  const create = (choice) => {
    if (
      pref.pausedServices?.[choice.kind] ||
      !availableAt(products[choice.item], orders, choice.time, choice.length)
    ) {
      toast('档期或库存已更新，请重新选择')
      show(null)
      return
    }
    const id =
      'M' + Date.now().toString(36).toUpperCase() + '-' + crypto.randomUUID().slice(0, 4).toUpperCase()
    update((p) => ({
      partnerOrders: [{ ...choice, id, created: Date.now(), status: 'waiting' }, ...current(p)],
    }))
    show(null)
    detail(id)
  }
  const patch = (id, change) =>
    update((p) => ({ partnerOrders: current(p).map((o) => (o.id === id ? { ...o, ...change } : o)) }))
  const count = orders.filter(ongoing).length + c.orders.filter((o) => openRecord(o, c.now)).length
  return (
    <div className="page pm-page">
      <ServiceNav17 active={section} about={about} game={game} count={count}>
        {featured && <Picker18 game={game} choose={choose} />}
      </ServiceNav17>
      {!featured && section !== 'orders' && (
        <div className="pm-label16">仅限成年玩家 · 照片仅作示意，商品、价格与订单均为模拟</div>
      )}
      {featured ? (
        <>
          <QuickStats19 game={game} />
          <Gallery18 {...{ orders, offers16, show, game }} />
        </>
      ) : paused && section !== 'orders' ? (
        <Empty title={play ? '陪玩暂时停止接单' : '租号暂时停止接单'}>
          <p className="pm-note">已有订单仍可继续服务和申请退款。</p>
          <button className="secondary" onClick={() => nav('mall/orders')}>
            查看订单
          </button>
        </Empty>
      ) : section === 'orders' ? (
        <Orders orders={orders} show={detail} />
      ) : (
        <Catalog {...{ play, gameId, game, choose, show, orders, offers16 }} />
      )}
      {info && (
        <Modal title="服务说明" onClose={() => about(false)}>
          <div className="pm-box">
            <h3>谁来提供服务？</h3>
            <p>
              计划由东东电竞等第三方提供陪玩、履约与售后。租号供应方待独立审核。当前未接入任何商家，均为本机演练。
            </p>
            <h3>下单前</h3>
            <p>
              服务仅面向成年人。陪玩须本人持号，全程不索取登录凭据。真实租号须先取得游戏方许可，当前只有虚拟商品和模拟订单。
            </p>
            <h3>新人专享</h3>
            <p>
              本次上机陪玩首单减 10 元，租号首单减 2
              元。下单前可领，确认订单按券后金额模拟支付，全额退款后返券。演练数据下机清除。
            </p>
            <h3>退款与结算</h3>
            <p>
              陪玩和租号按所选时长计价。前往「我的订单」查看本次上机的商城与门店服务记录，按订单类型申请售后。演示不扣费，下机后下一位玩家无法查看。
            </p>
            <button className="primary" onClick={() => about(false)}>
              知道了
            </button>
          </div>
        </Modal>
      )}
      {item && !pref.pausedServices?.[item.kind] && (
        <Checkout
          item={item}
          offer={offers16[item.kind]}
          initialSlide={initialSlide}
          initialTime={initialTime}
          close={() => show(null)}
          place={create}
          orders={orders}
        />
      )}
      {serving && <Receipt key={number} order={serving} close={() => detail(null)} patch={patch} />}
    </div>
  )
}
export function PartnerMall({ section = 'play', gameId, initialListing }) {
  return (
    <Store initialListing={initialListing} key={section + '-' + gameId} section={section} gameId={gameId} />
  )
}
export function MallHistory() {
  const { pref, nav, update } = useApp()
  const orders = current(pref),
    paid = orders.filter((o) => o.status === 'done')
  const total = (k) =>
    amount(paid.reduce((sum, o) => sum + (k === 'total' ? o.total : splitOrder(o.total)[k]), 0))
  return (
    <section className="pm-history">
      <div>
        <h3>第三方商城 · 本次上机</h3>
        <button className="pm-link" onClick={() => nav('mall/orders')}>
          查看 {orders.length} 笔订单
          <ChevronRight size={15} />
        </button>
      </div>
      <p>模拟完成 {paid.length} 单，退款审核和已退订单不计。仅看当前会话，独立于门店其他服务流水。</p>
      <div className="pm-figures">
        {[
          ['已完成金额', 'total'],
          ['服务商', 'provider'],
          ['门店', 'store'],
          ['平台', 'platform'],
        ].map(([name, k]) => (
          <div key={name}>
            <small>{name}</small>
            <b>{total(k)}</b>
          </div>
        ))}
      </div>
      <div className="pm-control">
        {tabs.slice(0, 2).map(([id, label]) => (
          <div key={id}>
            <span>
              {label}
              <small>{pref.pausedServices?.[id] ? '暂停接单，保留售后' : '允许模拟下单'}</small>
            </span>
            <Toggle
              label={label + '接单'}
              value={!pref.pausedServices?.[id]}
              set={(on) => update((p) => ({ pausedServices: { ...p.pausedServices, [id]: !on } }))}
            />
          </div>
        ))}
      </div>
      <small>分账示例按已完成金额的 15% 计渠道费，门店分得渠道费的 30%。无真实收付。</small>
    </section>
  )
}
