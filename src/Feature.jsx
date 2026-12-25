import React, { useRef, useState, useEffect } from 'react'
import { ChevronRight, Crown, Play, Pause, VolumeX, Volume2, RefreshCw } from 'lucide-react'
import { useApp, StarBtn } from './base'
import { games } from './data'
import { Film, films } from './Movies'
import { ownedGames, providers } from './accountData'
import { BenefitLine15, Start15 } from './Pilot15'
import { perksFor, passGames } from './Perks'
import { isExtra } from './Pool'
import { ready, quickSrc } from './Quick'
import { steamMarks14, steamMarkBounds14 } from './steamMarks14'
import { GiftButton20 } from './Gifts20'
import './hero19.css'

const marks = {
  ...steamMarks14,
  ...Object.fromEntries(
    ['lol', 'val', 'delta', 'cs2', 'dota', 'naraka', 'apex', 'pubg'].map((id) => [
      id,
      '/art/logos14/' + id + '.png',
    ]),
  ),
  gta6: '/art/gta6/icon.png',
  val: '/art/logos14/val-en.png',
  cs2: '/art/logos14/cs2.svg',
}
const presentations = {
  lol: ['wide', '/art/lol.jpg', '68% 0%'],
  val: ['studio', '/art/val-night.jpg', '78% 40%'],
  delta: ['wide', null, '62% 35%'],
  steam2358720: ['reverse', null, '77% 30%'],
  steam1551360: ['studio', null, '74% 42%'],
  steam1426210: ['wide', null, '68% 42%'],
  steam1245620: ['reverse', null, '64% 36%'],
  gta6: ['studio', null, '63% 11%'],
  cs2: ['studio', null, '68% 32%'],
  naraka: ['wide', null, '55% 45%'],
}
function Wordmark({ g }) {
  const { nav } = useApp()
  const [error, fail] = useState(false)
  const src = marks[g.id]
  const bounds = steamMarkBounds14[g.id]
  const [x, y, w, h, iw, ih] = bounds || [0, 0, 100, 100, 1, 1]
  const show = src && !error
  return (
    <h1 className={'identity14 ' + (show ? 'branded14' : 'named14') + (g.name.length > 9 ? ' long14' : '')}>
      <button
        className="titleLink19"
        onClick={() => nav('game/' + g.id)}
        aria-label={g.name + ' · 游戏详情'}
        title={g.name + ' · 游戏详情'}
      >
        {show ? (
          <span className="wordmark14" style={bounds ? { '--ratio14': (iw * w) / (ih * h) } : undefined}>
            <img
              src={src}
              alt=""
              fetchPriority="high"
              onError={() => fail(true)}
              style={
                bounds
                  ? {
                      position: 'absolute',
                      width: 10000 / w + '%',
                      height: 10000 / h + '%',
                      left: (-100 * x) / w + '%',
                      top: (-100 * y) / h + '%',
                    }
                  : undefined
              }
            />
          </span>
        ) : (
          <img className="icon14" src={quickSrc(g.id)} alt="" />
        )}
        <span className={show ? 'sr14' : ''}>{g.name}</span>
      </button>
    </h1>
  )
}
function Playline({ g, p }) {
  const { open, nav, pref } = useApp()
  const id = g.id
  const player = ownedGames(pref).find((x) => x.id === id && !x.demo && x.hours != null)
  if (id === 'lol') return <BenefitLine15 />
  if (p?.available)
    return (
      <button
        className="v7-benefit"
        aria-label={g.name + ' · 查看网吧特权'}
        onClick={() => open('pass17', id)}
      >
        <Crown size={17} />
        本店已包月 · {id === 'delta' ? p.details[1] : p.details[0]} <ChevronRight size={14} />
      </button>
    )
  if (id === 'gta6') return <span className="meta14">PC 移植概念演示</span>
  return (
    <button className="meta14" onClick={() => nav(player ? 'records/' + id : 'game/' + id)}>
      {marks[id] ? g.name : g.tag}
      <i />
      {player ? providers[player.provider] + ' · ' + player.hours + ' 小时' : g.modes[0]}{' '}
      <ChevronRight size={14} />
    </button>
  )
}
// Keep the last decoded frame beneath the incoming poster. Only the current slide can play.
function StageMedia({ id, outgoing, entering, automatic, suspended, paused, setPaused }) {
  const [status, phase] = useState('poster')
  const [silent, mute] = useState(true)
  const [attempt, retry] = useState(0)
  const [layout, source, position] = presentations[id] || ['wide', null, '63% 40%']
  const poster = source || games[id].hero
  const playing = status === 'playing'
  const failed = status === 'error' || status === 'blocked'
  // The Rockstar trailer is a full-size MP4. It stays on demand even on an unmetered connection.
  const wanted = !!films[id] && (attempt > 0 || (automatic && id !== 'gta6'))
  const mount = wanted && (!outgoing || playing) && (!paused || playing)
  const live = mount && !paused && !failed
  const label = failed ? '重试背景视频' : live ? '暂停背景视频' : '播放背景视频'
  function toggle() {
    if (live) {
      setPaused(true)
      mute(true)
      return
    }
    setPaused(false)
    if (failed || !wanted) {
      phase('poster')
      retry((n) => n + 1)
    }
  }
  useEffect(() => {
    if (outgoing) mute(true)
  }, [outgoing])
  return (
    <>
      <div
        className={[
          'artwork',
          'bg-' + id,
          layout + 'Media',
          mount && playing ? 'rolling' : '',
          outgoing ? 'previous14' : entering ? 'enter14' : '',
        ].join(' ')}
        aria-hidden="true"
        style={{ '--aim14': position, '--scene14': 'url("' + poster + '")' }}
      >
        <img src={poster} alt="" fetchPriority="high" />
        {mount && !failed && (
          <Film
            id={id}
            key={attempt}
            kind="hero"
            defer={attempt ? 0 : id === 'lol' ? 2200 : 180}
            paused={outgoing || suspended || paused}
            quiet={silent || outgoing}
            phase={phase}
          />
        )}
      </div>
      {!outgoing && films[id] && (
        <div className="mediaControls">
          {live && playing && (
            <button
              className="sq glass"
              aria-label={silent ? '打开背景声音' : '关闭背景声音'}
              title={silent ? '打开背景声音' : '关闭背景声音'}
              onClick={() => mute(!silent)}
            >
              {silent ? <VolumeX /> : <Volume2 />}
            </button>
          )}
          {failed && attempt > 0 && <small role="status">视频暂不可用</small>}
          <button className="sq glass" title={label} aria-label={label} onClick={toggle}>
            {failed ? <RefreshCw /> : live ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          </button>
        </div>
      )}
    </>
  )
}

function Stage({ id, automatic, suspended }) {
  const [paused, setPaused] = useState(false)
  const [frame, setFrame] = useState({ id, previous: null })
  if (frame.id !== id) {
    setFrame({ id, previous: matchMedia('(prefers-reduced-motion: reduce)').matches ? null : frame.id })
  }
  useEffect(() => {
    if (!frame.previous) return
    const timer = setTimeout(() => setFrame({ id, previous: null }), 600)
    return () => clearTimeout(timer)
  }, [frame, id])
  return [frame.previous, id]
    .filter(Boolean)
    .map((game) => (
      <StageMedia
        key={game}
        id={game}
        outgoing={game !== id}
        entering={!!frame.previous}
        automatic={automatic}
        suspended={suspended}
        paused={paused}
        setPaused={setPaused}
      />
    ))
}

// One keyboard tab stop for the whole strip. Arrow keys move both preview and focus.
function GameSwitcher({ slides, spot, select, auto, rotate }) {
  function navigate(e) {
    if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
    const count = slides.length
    const next = {
      ArrowLeft: (spot + count - 1) % count,
      ArrowRight: (spot + 1) % count,
      Home: 0,
      End: count - 1,
    }[e.key]
    if (!Number.isInteger(next)) return
    e.preventDefault()
    e.currentTarget.children[next].focus({ preventScroll: true })
    select(slides[next])
  }
  return (
    <div className="heroStrip19" role="group" aria-label="切换精选游戏">
      <button
        className="cycle19"
        aria-label={auto ? '暂停轮播' : '开始轮播'}
        title={auto ? '暂停轮播' : '开始轮播'}
        aria-pressed={auto}
        onClick={() => rotate(!auto)}
      >
        <span>轮播</span>
        <i />
      </button>
      <div className="stripItems19" onKeyDown={navigate}>
        {slides.map((key, index) => (
          <button
            key={key}
            className="slide19"
            aria-label={'推荐 ' + games[key].name}
            tabIndex={spot === index ? 0 : -1}
            aria-current={spot === index ? 'true' : undefined}
            onClick={() => select(key)}
            title={games[key].name}
          >
            <img
              src={quickSrc(key)}
              alt=""
              draggable={false}
              onError={(e) => {
                if (e.currentTarget.getAttribute('src') !== games[key].icon)
                  e.currentTarget.src = games[key].icon
              }}
            />
          </button>
        ))}
      </div>
    </div>
  )
}

export function Feature({ id, select, featured }) {
  const { open, commerce: c, nav, pool, automatic, covered, hoverId } = useApp()
  const g = games[id],
    pending = isExtra(id) && !ready(pool.data, id)
  const p = passGames.includes(id) && perksFor(c, id)
  const style = presentations[id]?.[0] || 'wide'
  const region = useRef(null),
    touch = useRef(null)
  const [extra, remember] = useState(null)
  const [auto, rotate] = useState(automatic)
  const [inView, setInView] = useState(false)
  const [front, visible] = useState(!document.hidden)
  const group = featured.join('|')
  const bonus = !featured.includes(id) ? id : extra?.group === group ? extra.id : null
  const slides = bonus ? [...featured, bonus] : featured
  const spot = slides.indexOf(id)
  const sequence = slides.join('|')
  const move = (step) => select(slides[(spot + step + slides.length) % slides.length])
  useEffect(() => rotate(automatic), [automatic])
  useEffect(() => {
    if (!featured.includes(id)) remember({ group, id })
    else if (extra && extra.group !== group) remember(null)
  }, [id, group])
  useEffect(() => {
    const watch = new IntersectionObserver(
      ([e]) => setInView(e.isIntersecting && e.intersectionRatio >= 0.45),
      { threshold: [0, 0.45] },
    )
    watch.observe(region.current)
    const onScreen = () => visible(!document.hidden)
    document.addEventListener('visibilitychange', onScreen)
    return () => {
      watch.disconnect()
      document.removeEventListener('visibilitychange', onScreen)
    }
  }, [])
  const suspended = !inView || !front || covered || !!hoverId
  const running = auto && slides.length > 1 && !suspended
  useEffect(() => {
    if (!running) return
    const next = slides[(spot + 1) % slides.length]
    const warm = setTimeout(() => {
      for (const src of [presentations[next]?.[1] || games[next].hero, marks[next]]) {
        if (!src) continue
        const img = new Image()
        img.fetchPriority = 'low'
        img.src = src
      }
    }, 3800)
    return () => clearTimeout(warm)
  }, [running, sequence, id])
  useEffect(() => {
    if (!running) return
    // Recheck the actual pointer at each deadline. A resize can remove a hovered element
    // before it ever dispatches pointerleave. Touch taps should not pin the carousel.
    let delay
    const advance = () => {
      const hovered =
        matchMedia('(hover: hover)').matches &&
        document.querySelector('.hero14:hover,.quick-deck .q-slot:hover')
      if (
        hovered ||
        document.querySelector(
          '.hero14 :focus-visible,.quick-deck :is(.q-tap:focus-visible,.editing),.q-menu,dialog[open],.perk-anchor11',
        )
      ) {
        delay = setTimeout(advance, 2800)
        return
      }
      move(1)
    }
    delay = setTimeout(advance, 11000)
    return () => clearTimeout(delay)
  }, [running, sequence, id])
  return (
    <section
      ref={region}
      className={'v7-feature hero14 hero19 ' + style + '14'}
      aria-label="本期精选"
      aria-roledescription="轮播"
    >
      <div
        className={'theater focus-' + id}
        onTouchStart={(e) => {
          touch.current = e.touches.length === 1 ? e.touches[0] : null
        }}
        onTouchCancel={() => {
          touch.current = null
        }}
        onTouchEnd={(e) => {
          const start = touch.current,
            end = e.changedTouches[0]
          touch.current = null
          if (!start || !end) return
          const dx = end.clientX - start.clientX
          if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5)
            move(dx < 0 ? 1 : -1)
        }}
      >
        <Stage id={id} automatic={automatic} suspended={suspended} />
        <div key={'identity-' + id} className="spotInfo">
          <Wordmark g={g} />
          <Playline g={g} p={p} />
          <div className="spotActions">
            {id === 'lol' ? (
              <Start15 />
            ) : (
              <button className="whiteCta" onClick={() => (pending ? nav('game/' + id) : open('run', id))}>
                <Play fill="currentColor" size={14} />
                {pending ? '查看安装' : id === 'gta6' ? '模拟启动' : '立即开玩'}
              </button>
            )}
            <GiftButton20 id={id} />
            {id === 'lol' ? (
              <span className="we15">
                <i />
                WeGame 国服
              </span>
            ) : (
              <StarBtn id={id} />
            )}
          </div>
        </div>
        {slides.length > 1 && <GameSwitcher {...{ slides, spot, select, auto, rotate }} />}
      </div>
    </section>
  )
}
