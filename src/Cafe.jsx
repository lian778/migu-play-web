import { Start15 } from './Pilot15'
import { products, ongoing, statusText } from './providerData'
import { isExtra } from './Pool'
import './cafe-detail.css'
import { offers, openRecord, stages, coveredByStore } from './offers'
import React, { useRef, useLayoutEffect } from 'react'
import {
  Activity,
  BookOpen,
  Trophy,
  Gift,
  Ellipsis,
  Download,
  Zap,
  SlidersHorizontal,
  Users,
  Play,
} from 'lucide-react'
import { Icon, useApp } from './base'

export function ClubStatus({ id }) {
  const { commerce, pref, open, nav } = useApp()
  const current = commerce.orders.filter((o) => o.game === id && openRecord(o, commerce.now))
  const partner = (pref.partnerOrders || []).filter((o) => products[o.item]?.game === id && ongoing(o))
  if (!current.length && !partner.length) return null
  return (
    <div className="cafe-orders" aria-label="本次服务进度">
      {current.map((o) => (
        <button key={o.id} onClick={() => open('shop', { kind: o.kind, id: o.id })}>
          {offers[o.kind]?.title} ·{' '}
          {o.until > commerce.now && ['done', 'settled'].includes(o.status)
            ? '剩余 ' + Math.ceil((o.until - commerce.now) / 60000) + ' 分钟'
            : stages[o.status]}
        </button>
      ))}
      {partner.map((o) => (
        <button key={o.id} onClick={() => nav('mall/orders')}>
          {products[o.item].name} · {statusText(o)}
        </button>
      ))}
      <small>演练</small>
    </div>
  )
}

function launchState(id, pool) {
  if (id === 'gta6') return { launch: true, label: '模拟启动' }
  if (!isExtra(id)) return { launch: true, label: '启动游戏' }
  const item = pool.data?.items.find((i) => i.id === id)
  if (pool.error) return { label: '重新检测' }
  if (!item) return { label: '检查安装' }
  if (item.status === 'ready') return { launch: true, label: '启动游戏' }
  if (item.status === 'loading') return { label: '查看进度' }
  if (item.status === 'waiting') return { label: '查看排队' }
  return { label: '查看安装' }
}

function jump(key) {
  const tab = document.querySelector('[data-section18="' + key + '"]')
  if (tab) {
    tab.click()
    requestAnimationFrame(() =>
      document
        .querySelector(
          key === 'ranks12' && document.querySelector('.race18 .r18-card') ? '.race18' : '.contextTabs18',
        )
        ?.scrollIntoView({ block: 'start' }),
    )
    return
  }
  const block = document.getElementById(key)
  if (!block) return
  block.scrollIntoView({ block: 'start' })
  if (key === 'cafe-install') block.querySelector('button')?.focus({ preventScroll: true })
}

export function GameAction({ id }) {
  const { open, pool } = useApp()
  if (id === 'lol') return <Start15 />
  const { label, launch } = launchState(id, pool)
  const run = () => {
    if (launch) return open('run', id)
    if (pool.error || !pool.data) pool.reload()
    jump('cafe-install')
  }
  return (
    <button className="whiteCta" onClick={run}>
      {launch ? <Play size={15} fill="currentColor" /> : <Download size={16} />}
      {label}
    </button>
  )
}

export function Dock({ g }) {
  const bar = useRef(null)
  useLayoutEffect(() => {
    const el = bar.current,
      parent = el.closest('.gameDetails')
    const measure = () => {
      const rect = parent.getBoundingClientRect()
      el.style.setProperty('--left19', rect.left + 'px')
      el.style.setProperty('--width19', rect.width + 'px')
      parent.style.setProperty('--height19', el.offsetHeight + 'px')
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(parent)
    watch.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      watch.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])
  const { open, nav, commerce, rooms, mine } = useApp(),
    id = g.id
  const room = rooms.find((r) => !r.demo && r.game === id && r.members.length < r.cap)
  const teamLabel =
    mine?.game === id
      ? '我的小队'
      : !mine && room
        ? '同店缺 ' + (room.cap - room.members.length) + ' 人'
        : '组队'
  const services = []
  if (offers.boost.games.includes(id) && commerce.enabled.boost) {
    const active = commerce.orders.find(
      (o) =>
        o.game === id &&
        openRecord(o, commerce.now) &&
        (o.kind === 'boost' ||
          (o.kind === 'event' && ['done', 'settled'].includes(o.status) && o.until > commerce.now)),
    )
    const boostLabel = active ? '加速订单' : coveredByStore(commerce.plan, id) ? '已含加速' : '加速'
    services.push([
      Zap,
      boostLabel,
      () => open('shop', active ? { kind: active.kind, id: active.id } : { kind: 'boost', game: id }),
    ])
  }
  return (
    <div ref={bar} className="dock8" role="group" aria-label="游戏启动栏">
      <Icon id={id} size={36} />
      <strong title={g.name}>{g.name}</strong>
      <div>
        {[
          [Gift, '活动福利', () => jump('events12')],
          [Trophy, '排行榜', () => jump('ranks12')],
          [BookOpen, '攻略', () => jump('tips12')],
          [Activity, '配置与性能', () => nav('performance/' + id)],
          ...(g.cap > 1 ? [[Users, teamLabel, () => open('playTogether', id)]] : []),
          ...services,
          [Ellipsis, '更多服务', () => open('more', id)],
          [SlidersHorizontal, '启动设置', () => open('plan', id)],
        ].map(([Glyph, name, action]) => (
          <button key={name} aria-label={name} title={name} onClick={action}>
            <Glyph size={16} />
            <span className="tool-wide">{name}</span>
            <span className="tool-small">
              {{
                更多服务: '更多',
                活动福利: '福利',
                排行榜: '榜单',
                配置与性能: '性能',
                启动设置: '设置',
                我的小队: '小队',
                加速订单: '订单',
                已含加速: '加速',
              }[name] || (name.startsWith('同店缺') ? '组队' : name)}
            </span>
          </button>
        ))}
      </div>
      <GameAction id={id} />
    </div>
  )
}

export function Profile({ id }) {
  const { pref } = useApp()
  return pref.display8?.[id] ? (
    <p className="hint">
      游戏设置 ·{' '}
      {[
        ...pref.display8[id],
        pref.games17?.[id]?.window,
        pref.games17?.[id]?.dpi && pref.games17[id].dpi + ' DPI',
        pref.games17?.[id]?.sens && '灵敏度 ' + pref.games17[id].sens,
      ]
        .filter(Boolean)
        .join(' / ')}
      。请在游戏中核对。
    </p>
  ) : null
}
