import React, { useEffect, useState } from 'react'
import { ArrowUpRight, ChevronRight, ThumbsUp, UsersRound, RefreshCw } from 'lucide-react'
import { Modal, useApp } from './base'
import './steam17.css'

const stamp = (time, long = false) =>
  new Date(time).toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: long ? 'numeric' : undefined,
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
const fmt = (n) => n.toLocaleString('zh-CN')
const duration = 90000
const sourceNames = { steam: 'Steam Web API', steamdb: 'SteamDB', charts: 'Steam Charts' }
function Details({ g, reviews, players, close, busy, reload }) {
  const app = g.steam
  const links = {
    reviews: 'https://steamdb.info/app/' + app + '/charts/',
    players: 'https://steamcharts.com/app/' + app,
  }
  const targets = {
    reviews: 'https://partner.steamgames.com/doc/webapi/IUserReviewsService',
    players: 'https://partner.steamgames.com/doc/webapi/ISteamUserStats#GetNumberOfCurrentPlayers',
  }
  return (
    <Modal title={g.name + ' · Steam'} wide="steam17-modal" onClose={close}>
      {[
        ['reviews', reviews, '玩家好评率'],
        ['players', players, '同时在线人数'],
      ].map(([key, item, label]) => (
        <div className="steam17-fact" key={key}>
          <strong>{item ? (key === 'reviews' ? item.pct + '%' : fmt(item.count)) : '—'}</strong>
          <b>{label}</b>
          <p>
            {item
              ? key === 'reviews'
                ? item.total
                  ? 'Steam 购买渠道 · 全语言，共 ' +
                    fmt(item.total) +
                    ' 条评测，' +
                    fmt(item.positive) +
                    ' 条推荐。'
                  : '按 SteamDB 记录的 Steam 商店好评比例展示。'
                : '该时点在 Steam 上游玩的人数，不含其他平台。'
              : busy
                ? '正在同步…'
                : '暂未取得数据'}
          </p>
          {item && (
            <div>
              <small>
                {item.cached ? '历史快照' : '同步于'} · {stamp(item.at, true)}
              </small>
              <a href={item.via === 'steam' ? targets[key] : links[key]} target="_blank" rel="noreferrer">
                {sourceNames[item.via]}
                <ArrowUpRight size={13} />
              </a>
            </div>
          )}
        </div>
      ))}
      <small>时间按北京时间显示。好评率标注读取时间，在线人数为对应时点记录，Steam 接口可能存在缓存。</small>
      <div className="actions">
        <button className="secondary" disabled={busy} onClick={reload}>
          <RefreshCw size={14} />
          {busy ? '同步中' : '检查更新'}
        </button>
        <a
          className="primary"
          href={'https://store.steampowered.com/app/' + app + '/?l=schinese#app_reviews_hash'}
          target="_blank"
          rel="noreferrer"
        >
          查看玩家评测
          <ArrowUpRight size={15} />
        </a>
      </div>
    </Modal>
  )
}
function SteamPanel({ g }) {
  const { token } = useApp()
  const [show, setShow] = useState(false)
  const [data, set] = useState(null)
  const [reload, bump] = useState(0)
  const [busy, pending] = useState(true)
  useEffect(() => {
    const ctl = new AbortController()
    let timer
    async function read(pass = 0) {
      if (document.hidden) {
        timer = setTimeout(() => read(), 15000)
        return
      }
      pending(true)
      try {
        const response = await fetch('/api/steam17?game=' + encodeURIComponent(g.id), {
          headers: { 'X-Player': token },
          signal: ctl.signal,
        })
        if (!response.ok) throw Error()
        const next = await response.json()
        if (next.appid !== g.steam || ctl.signal.aborted) return
        set(next)
        if (next.refreshing && pass < 3) {
          timer = setTimeout(() => read(pass + 1), [1300, 2600, 4200][pass])
          return
        }
      } catch {
        if (ctl.signal.aborted) return
        set((d) =>
          d
            ? {
                ...d,
                reviews: d.reviews && { ...d.reviews, cached: true },
                players: d.players && { ...d.players, cached: true },
              }
            : {},
        )
      }
      pending(false)
      timer = setTimeout(() => read(), duration)
    }
    timer = setTimeout(() => read(), reload ? 0 : 260)
    return () => {
      ctl.abort()
      clearTimeout(timer)
    }
  }, [g.id, g.steam, token, reload])
  const { players, reviews } = data || {}
  return (
    <section className="steam17" aria-label="Steam 玩家评价与在线">
      <button type="button" onClick={() => setShow(true)} aria-label="查看 Steam 评测与在线详情">
        <span className="steam17-name">
          <img src="/art/desk9/steam.ico" width="23" height="23" alt="" />
          Steam
        </span>
        <span>
          <ThumbsUp size={15} />
          <strong>{reviews ? reviews.pct + '%' : '—'}</strong> 好评率
        </span>
        <span>
          <UsersRound size={16} />
          <strong>{players ? fmt(players.count) : '—'}</strong> {players?.cached ? '当时在线' : '同时在线'}
        </span>
        <small>
          {players
            ? (players.cached ? '快照 ' : '更新 ') + stamp(players.at)
            : reviews
              ? '评测快照 ' + stamp(reviews.at)
              : busy
                ? '同步中'
                : '暂无数据'}
        </small>
        <span className="steam17-more">
          玩家评测 <ChevronRight size={15} />
        </span>
      </button>
      {show && (
        <Details
          g={g}
          close={() => setShow(false)}
          busy={busy}
          reload={() => bump((i) => i + 1)}
          reviews={reviews}
          players={players}
        />
      )}
    </section>
  )
}
export function Steam17({ g }) {
  return g?.steam ? <SteamPanel key={g.id} g={g} /> : null
}
