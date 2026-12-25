import React, { useState } from 'react'
import { Ticket, ChevronRight } from 'lucide-react'
import { products } from './providerData'
import { skinSets } from './skinSets10'
import { games } from './data'
import { Icon } from './base'

const amounts = { play: 10, rent: 2 }
export function useNewCustomer(token, orders) {
  const storage = 'migu.mall16.' + token
  const [taken, set] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storage)) || {}
    } catch {
      return {}
    }
  })
  const claim = (kind) => {
    const next = { ...taken, [kind]: true }
    set(next)
    try {
      sessionStorage.setItem(storage, JSON.stringify(next))
    } catch {}
  }
  const coupon = (kind) => {
    const value = orders.some((o) => o.kind === kind && o.status !== 'back') ? 0 : amounts[kind]
    return { kind, value, active: !!(value && taken[kind]), claim: () => claim(kind) }
  }
  return { play: coupon('play'), rent: coupon('rent') }
}
export function Deal({ offer, review }) {
  if (!offer.value) return null
  if (!offer.active && review) return null
  return (
    <div className="pm-deal16">
      <Ticket size={17} />
      <span>
        {offer.kind === 'play' ? '陪玩' : '租号'}首单立减 ¥{offer.value}
      </span>
      {offer.active ? <b>已抵扣</b> : <button onClick={offer.claim}>领取并使用</button>}
    </div>
  )
}
export const priority16 = {
  play: [
    'p1',
    'p2',
    'p17',
    'p3',
    'p7',
    'p5',
    'p0',
    'p13',
    'p9',
    'p19',
    'p22',
    'p11',
    'p23',
    'p6',
    'p21',
    'p14',
  ],
  rent: ['r4', 'r1', 'r10', 'r14', 'r0', 'r2', 'r15', 'r21', 'r20', 'r6', 'r8', 'r12'],
}
export function sortFeatured16(items, kind) {
  const rank = (item) => {
    const n = priority16[kind].indexOf(item.id)
    return n < 0 ? 100 : n
  }
  return items.slice().sort((a, b) => rank(a) - rank(b))
}
// These are local sample bundles only. Avatar and skin sources are listed with the bundled images.
const hosts = {
  delta: ['p13', '跑一趟航天基地', '一起认路、找物资、练撤离'],
  val: ['p2', '一起练急停和预瞄', '普通话开麦，实战后一起看回放'],
  lol: ['p1', '下路双排，辅助就位', '主玩辅助，开麦配合你的节奏'],
  naraka: ['p9', '三排还差一位？', '粤语开麦，补位一起玩'],
  cs2: ['p17', '一起练常用道具', '从练烟到实战，开麦讲解'],
  pubg: ['p5', '海岛新手第一局', '从选点到转移，慢慢找回手感'],
}
const items = {
  cs2: ['r4', '渐变之色 · 蝴蝶刀', '另含 AWP、M4A1 消音版等', 0],
  val: ['r14', '离子武器 · 狂徒', '另含幻影、爪刀和冥驹', 1],
  lol: ['r0', '峡谷典藏号', '外观体验 · 电信一区'],
  delta: ['r8', '干员体验号', '国服 · 多套角色外观'],
  naraka: ['r17', '英雄典藏号', '国服 · 英雄与武器外观'],
  pubg: ['r16', '海岛车库号', '亚洲 · 多款载具涂装'],
}
function Feature({ show, offer, selection, slot }) {
  const [id, title, subtitle, index] = selection
  const i = products[id],
    play = i.kind === 'play',
    gear = skinSets[id]
  const picture = play ? '/hosts/' + id.slice(1) + '.jpg' : gear ? gear.art[index] : games[i.game].hero
  const first = offer.value > 0
  const mins = i.minimum || 1
  const price = i.price * mins - offer.value
  return (
    <button
      className={'pm-feature16 ' + (play ? 'person16' : gear ? 'weapon16 gear-' + id : 'collect16')}
      data-feature={id}
      onClick={() => {
        if (first && !offer.active) offer.claim()
        show(i, slot, index)
      }}
    >
      <img className="pm-feature-art16" data-actor={id} src={picture} alt={gear ? gear.names[index] : ''} />
      <span className="pm-feature-body16">
        <span className="pm-kicker16">
          <Icon id={i.game} size={20} />
          {games[i.game].name} · {play ? '游戏陪玩' : '游戏租号'}
        </span>
        <strong>{title}</strong>
        <span className="pm-sub16">
          {play ? i.name + ' · ' : ''}
          {subtitle}
        </span>
        <span className="pm-value16">
          <span className="pm-hero-price16">
            ¥{price}
            <small> / {mins === 1 ? '小时' : mins + ' 小时'}</small>
          </span>
          {first && (
            <span className="pm-off16">
              {offer.active ? '已领' : '首单减'} ¥{offer.value}
            </span>
          )}
        </span>
        <span className="pm-x16">
          {first && !offer.active ? '领券' : ''}
          {play ? '预约' : '试租'}
          <ChevronRight size={15} />
        </span>
      </span>
    </button>
  )
}
export function Showcase({ play, game, show, offers, paused, slotFor }) {
  const first = hosts[game || 'delta'],
    second = items[game || (play ? 'cs2' : 'val')]
  const promos = play ? [first, second] : [second, first]
  const usable = promos.filter(([id]) => !paused?.[products[id].kind] && slotFor(products[id]))
  if (!usable.length) return null
  return (
    <section aria-label="本店精选" className={'pm-head16' + (usable.length === 1 ? ' pm-single16' : '')}>
      {usable.map((x) => (
        <Feature
          key={x[0]}
          selection={x}
          show={show}
          slot={slotFor(products[x[0]])}
          offer={offers[products[x[0]].kind]}
        />
      ))}
    </section>
  )
}
