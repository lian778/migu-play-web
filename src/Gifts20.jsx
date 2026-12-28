import React, { useMemo, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Check, Gift, TicketCheck } from 'lucide-react'
import { Modal, useApp } from './base'
import { games } from './data'
import { Contents19, gifts19 } from './FeedOffers19'
import './gifts20.css'
import { trackFeed10 } from './FeedStats10'

export const giftItems20 = gifts19.map((item) => ({
  ...item,
  category: '服务礼包',
  art: item.shot == null ? games[item.game].hero : games[item.game].shots[item.shot],
  ratio: 0.63,
}))
const byGame = new Map(giftItems20.map((item) => [item.game, item]))
export const hasGift20 = (id) => byGame.has(id)

// Same seat, one wallet. A sessionStorage write does not fire a storage event in this tab.
const changed = 'migu:rewards20'
const subscribe = (refresh) => {
  window.addEventListener(changed, refresh)
  return () => window.removeEventListener(changed, refresh)
}
function snapshot(key) {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}
function parse(raw) {
  try {
    const { states, hidden } = JSON.parse(raw || '{}')
    return {
      states: states && typeof states === 'object' ? states : {},
      hidden: Array.isArray(hidden) ? hidden : [],
    }
  } catch {
    return { states: {}, hidden: [] }
  }
}

export function useRewards20() {
  const { token, toast } = useApp()
  const key = 'migu.rewards.' + token
  const raw = useSyncExternalStore(subscribe, () => snapshot(key))
  const wallet = useMemo(() => parse(raw), [raw])
  function save(change) {
    const next = { ...parse(snapshot(key)), ...change }
    try {
      sessionStorage.setItem(key, JSON.stringify(next))
    } catch {
      toast('本次记录无法保存在当前浏览器')
      return false
    }
    window.dispatchEvent(new Event(changed))
    return true
  }
  function advance(item) {
    const { states } = parse(snapshot(key))
    const old = states[item.id]
    // Only advance from the state the player saw. Another click cannot silently redeem a new gift.
    if (old === 'used' || old !== wallet.states[item.id]) return false
    const state =
      old === 'ready'
        ? 'used'
        : old === 'joined'
          ? 'ready'
          : item.category === '游戏活动'
            ? 'joined'
            : 'ready'
    if (!save({ states: { ...states, [item.id]: state } })) return false
    if (state === 'used') trackFeed10('redeem', item)
    toast(
      {
        used: '已模拟兑换，记录保存在我的礼包',
        joined: '报名成功，可在我的礼包查看进度',
        ready: '已收进我的礼包',
      }[state],
    )
    return true
  }
  return { ...wallet, save, advance }
}

export function useGift20(id) {
  const { states, advance } = useRewards20()
  const item = byGame.get(id)
  const stage = item ? states[item.id] || 'available' : null
  const available = stage === 'available'
  function claim() {
    if (!available) return false
    return advance(item)
  }
  return { item, stage, available, claim }
}

export function GiftBadge20({ id }) {
  const { item, available } = useGift20(id)
  if (!available) return null
  return (
    <span className="giftBadge20" aria-hidden="true" title={'可领取 · ' + item.title}>
      <Gift size={12} strokeWidth={2.35} />
    </span>
  )
}

export function GiftButton20({ id }) {
  const { item, stage, available } = useGift20(id)
  const [opened, setOpened] = useState(null)
  if (!item) return null
  const label = available ? '领取' : stage === 'ready' ? '待兑换' : '已兑换'
  const title = item.title.split(' · ').at(-1)
  const Glyph = available ? Gift : stage === 'ready' ? TicketCheck : Check
  return (
    <>
      <button
        type="button"
        className="giftButton20"
        data-stage={stage}
        aria-label={available ? '领' + title + ' · 领礼包' : title + ' · ' + label}
        title={item.items.map(([, name, n]) => name + ' × ' + n).join('，') + ' · ' + label}
        aria-haspopup="dialog"
        onClick={() => setOpened(id)}
      >
        <Glyph size={17} strokeWidth={2} />
        <span className="giftTitle20">{available ? '领' + title : label}</span>
        <span className="giftShort20">{available ? '领礼包' : label}</span>
      </button>
      {opened === id && <GiftDialog20 id={id} onClose={() => setOpened(null)} />}
    </>
  )
}

// A gift can be opened over a post-game recap. Close the previous route's
// dialog too, then select the wallet on both mounted and newly mounted feeds.
export function useWallet20() {
  const { nav } = useApp()
  return function viewWallet() {
    nav('discover')
    history.replaceState(
      { ...history.state, scroll: 0, feedOffset: 0, feedFilter: '我的礼包', feedLength: 16, feedGame: '', feedFormat: '' },
      '',
      '#discover',
    )
    window.dispatchEvent(new CustomEvent('migu-feed', { detail: '我的礼包' }))
  }
}

export function GiftDialog20({ id, onClose }) {
  const viewWallet = useWallet20()
  const { states, advance } = useRewards20()
  const item = byGame.get(id)
  if (!item) return null
  return createPortal(
    <Reward10
      item={item}
      stage={states[item.id]}
      advance={advance}
      onClose={onClose}
      viewWallet={() => {
        onClose()
        viewWallet()
      }}
    />,
    document.body,
  )
}

export function Reward10({ item, stage, advance, onClose, viewWallet }) {
  const { nav, open } = useApp()
  const isEvent = item.category === '游戏活动'
  const cta =
    stage === 'used'
      ? '查看游戏'
      : stage === 'ready'
        ? '模拟兑换'
        : stage === 'joined'
          ? '模拟完成挑战'
          : isEvent
            ? '立即报名'
            : '领取礼包'
  return (
    <Modal title={item.title} wide="reward10" onClose={onClose}>
      <div className="preview10" data-preview={item.game}>
        <img alt="" src={item.art} />
      </div>
      <div className="voucher10">
        <TicketCheck size={25} />
        <span>
          <small>
            {item.partner} · 本店专享{item.ad ? ' · 广告' : ''}
          </small>
          {item.items ? <Contents19 item={item} /> : <strong>{item.prize}</strong>}
        </span>
        <b>
          {stage === 'used'
            ? '已兑换'
            : stage === 'ready'
              ? '待兑换'
              : stage === 'joined'
                ? '已报名'
                : isEvent
                  ? '报名中'
                  : '可领取'}
        </b>
      </div>
      <p>{item.rule}</p>
      <p className="note10">本机演示 · 每次上机限领一次。进度保存在「我的礼包」，不发放真实奖励。</p>
      {isEvent && (
        <div className="steps10">
          {['报名', '完成挑战', '兑换奖励'].map((s, i) => (
            <span key={s} className={['joined', 'ready', 'used'].indexOf(stage) >= i ? 'checked' : ''}>
              <Check size={14} />
              {s}
            </span>
          ))}
        </div>
      )}
      <footer>
        {(stage === 'ready' || stage === 'used') && viewWallet ? (
          <button className="secondary" onClick={viewWallet}>
            <Gift size={15} />
            我的礼包
          </button>
        ) : stage !== 'used' ? (
          <button
            className="secondary"
            onClick={() => {
              onClose()
              if (stage === 'joined') open('run', item.game)
              else nav('game/' + item.game)
            }}
          >
            {stage === 'joined' ? '启动游戏' : '游戏详情'}
          </button>
        ) : null}
        <button
          className="primary"
          onKeyDown={(e) => {
            if (e.repeat && e.key === 'Enter') e.preventDefault()
          }}
          onClick={(e) => {
            // Double-clicking 领取 must never immediately activate 模拟兑换 in the same button.
            if (e.detail > 1) return
            if (stage !== 'used') return advance(item)
            onClose()
            nav('game/' + item.game)
          }}
        >
          {cta}
        </button>
      </footer>
    </Modal>
  )
}
