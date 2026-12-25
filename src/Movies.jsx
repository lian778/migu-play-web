import { steam9 } from './steam9.js'
import React, { useEffect, useRef, useState } from 'react'
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Clapperboard,
  LoaderCircle,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react'
import { steamFilms } from './steamFilms'
import { coreFilms } from './coreFilms'
import { games } from './data'
import { useApp, Modal } from './base'

import { onsets, gtaFilm } from './playback'
export const films = { ...steamFilms, ...steam9, ...coreFilms, gta6: gtaFilm }
export const ambientDefault = () =>
  !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData
export function useAmbient() {
  const [on, set] = useState(ambientDefault)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => set(ambientDefault())
    media.addEventListener?.('change', sync)
    navigator.connection?.addEventListener?.('change', sync)
    return () => {
      media.removeEventListener?.('change', sync)
      navigator.connection?.removeEventListener?.('change', sync)
    }
  }, [])
  return on
}
function useVisible(ref) {
  const [view, setView] = useState(false),
    [front, setFront] = useState(!document.hidden)
  useEffect(() => {
    if (!ref.current) return
    const obs = new IntersectionObserver(
      ([entry]) => setView(entry.isIntersecting && entry.intersectionRatio >= 0.16),
      { threshold: [0, 0.16] },
    )
    obs.observe(ref.current)
    const change = () => setFront(!document.hidden)
    document.addEventListener('visibilitychange', change)
    return () => {
      obs.disconnect()
      document.removeEventListener('visibilitychange', change)
    }
  }, [])
  return view && front
}
// Every instance owns its own short-lived stream. Media is fetched directly from the publisher CDN.
export function Film({ id, kind, paused = false, quiet = true, phase, defer = kind === 'hero' ? 1050 : 0 }) {
  const v = useRef(),
    available = useVisible(v),
    [status, setStatus] = useState('poster')
  const film = films[id],
    full = kind === 'full',
    tile = kind === 'tile',
    active = available && !paused
  const [mounted, mount] = useState(false)
  const syncStream = useRef(null)
  const activeRef = useRef(false),
    pending = useRef(false)
  activeRef.current = active
  const report = (name) => {
    setStatus(name)
    phase?.(name)
  }
  useEffect(() => {
    if (!active || mounted || !film) return
    const t = setTimeout(() => mount(true), defer)
    return () => clearTimeout(t)
  }, [active, mounted, film, defer])
  useEffect(() => {
    const el = v.current
    if (!mounted || !film || !el) return
    let hls,
      dead = false,
      bad = false,
      started = false,
      timer,
      stalled
    const offset = full ? 0 : (onsets[id] ?? film.start ?? 13)
    const length =
      { steam2358720: 10, steam1551360: 10, steam1426210: 11, steam1245620: 11, steam2001120: 8 }[id] ||
      (tile ? 10 : 16)
    const seekStart = () =>
      Number.isFinite(el.duration) && el.duration < offset + 6 ? Math.floor(el.duration * 0.17) : offset
    const fail = () => {
      if (dead || bad) return
      bad = true
      clearTimeout(timer)
      clearTimeout(stalled)
      el.pause()
      syncStream.current = null
      hls?.destroy()
      hls = null
      report('error')
    }
    const run = () => {
      if (activeRef.current && !dead && !bad) {
        el.play().catch((e) => {
          if (e.name === 'NotAllowedError' && !dead) {
            report('blocked')
            clearTimeout(timer)
          }
        })
      }
    }
    const ready = () => {
      if (dead || bad) return
      clearTimeout(timer)
      clearTimeout(stalled)
      if (!started) {
        started = true
        report('playing')
      }
    }
    const progress = () => {
      if (!full && el.duration && el.currentTime >= Math.min(seekStart() + length, el.duration - 0.18))
        el.currentTime = seekStart()
      if (!el.paused && el.readyState >= 2) ready()
    }
    const ended = () => {
      if (!full && !dead) {
        el.currentTime = seekStart()
        run()
      }
    }
    const waiting = () => {
      clearTimeout(stalled)
      if (started && !el.paused)
        stalled = setTimeout(() => {
          if (activeRef.current && !el.paused && el.readyState < 3) fail()
        }, 14000)
    }
    const watch = () => {
      clearTimeout(timer)
      timer = setTimeout(
        () => {
          if (!started && activeRef.current) fail()
        },
        full ? 24000 : 14500,
      )
    }
    const metadata = () => {
      if (offset && !hls) el.currentTime = seekStart()
      run()
    }
    const listeners = {
      error: fail,
      playing: ready,
      timeupdate: progress,
      waiting,
      ended,
      loadedmetadata: metadata,
    }
    for (const [event, cb] of Object.entries(listeners)) el.addEventListener(event, cb)
    el.muted = quiet
    report('loading')
    syncStream.current = (visible) => {
      if (!visible) {
        hls?.pauseBuffering()
        clearTimeout(timer)
        clearTimeout(stalled)
      } else {
        hls?.resumeBuffering()
        if (!started) watch()
      }
    }
    async function setup() {
      if (
        /\.m3u8/i.test(film.url) &&
        (!el.canPlayType('application/vnd.apple.mpegurl') ||
          (window.MediaSource?.isTypeSupported('video/mp4; codecs="avc1.42E01E"') &&
            !/Apple Computer/.test(navigator.vendor)))
      ) {
        const { default: Hls } = await import('hls.js')
        if (dead || bad) return
        if (!Hls.isSupported()) {
          fail()
          return
        }
        hls = new Hls({
          autoStartLoad: false,
          maxBufferLength: full ? 18 : tile ? 5 : 9,
          maxMaxBufferLength: full ? 38 : tile ? 12 : 20,
          backBufferLength: full ? 20 : tile ? 14 : 24,
          capLevelToPlayerSize: true,
          maxBufferSize: full ? 16e6 : tile ? 1e6 : 4e6,
          enableWorker: true,
          lowLatencyMode: false,
        })
        hls.on(Hls.Events.ERROR, (_, d) => {
          if (d.fatal) fail()
        })
        hls.on(Hls.Events.MANIFEST_PARSED, (_, d) => {
          if (dead || bad) return
          const cap = tile ? 360 : innerWidth < 640 ? 480 : 720
          const level = Math.max(
            0,
            d.levels.findLastIndex((l) => l.height <= cap),
          )
          if (!full) hls.autoLevelCapping = level
          hls.startLevel = level
          hls.startLoad(offset)
          if (!activeRef.current) hls.pauseBuffering()
          run()
        })
        hls.attachMedia(el)
        hls.loadSource(film.url)
      } else {
        el.src = film.url
        el.load()
        run()
      }
    }
    setup().catch(fail)
    return () => {
      dead = true
      syncStream.current = null
      clearTimeout(timer)
      clearTimeout(stalled)
      for (const [event, cb] of Object.entries(listeners)) el.removeEventListener(event, cb)
      hls?.destroy()
      el.pause()
      el.removeAttribute('src')
      el.load()
    }
  }, [mounted, film])
  useEffect(() => {
    const el = v.current
    if (!el || !mounted) return
    syncStream.current?.(active)
    if (!active) {
      pending.current = !el.paused
      el.pause()
    } else if (!full || pending.current) {
      el.play().catch(() => {})
    }
  }, [active, mounted])
  useEffect(() => {
    if (v.current) v.current.muted = quiet
  }, [quiet])
  return (
    <video
      ref={v}
      className={'clip as-' + kind + ' ' + status}
      controls={full}
      aria-label={games[id].name + '视频'}
      aria-hidden={!full}
      tabIndex={full ? 0 : -1}
      playsInline
      muted={quiet}
      poster={full ? games[id].hero : undefined}
      preload="none"
    />
  )
}
export function Backdrop({ g }) {
  const { automatic, covered, hoverId } = useApp()
  const [status, set] = useState('poster'),
    [pause, hold] = useState(false),
    [manual, enable] = useState(false),
    [mute, silence] = useState(true)
  const has = !!films[g.id],
    play = has && ((automatic && g.id !== 'gta6') || manual)
  useEffect(() => {
    if (!automatic) {
      enable(false)
      hold(false)
      set('poster')
    }
  }, [automatic])
  const paused = pause || covered || !!hoverId
  const visible = play && status === 'playing'
  const label = !play || pause ? '播放背景视频' : '暂停背景视频'
  return (
    <>
      <div className={'artwork bg-' + g.id + (visible ? ' rolling' : '')}>
        <img src={g.hero} alt="" fetchPriority="high" />
        {play && <Film id={g.id} kind="hero" paused={paused} quiet={mute} phase={set} />}
      </div>
      {has && status !== 'error' && status !== 'blocked' && (
        <div className="mediaControls">
          {play && status === 'playing' && !pause && (
            <button
              className="sq glass"
              title={mute ? '打开背景声音' : '关闭背景声音'}
              aria-label={mute ? '打开背景声音' : '关闭背景声音'}
              onClick={() => silence(!mute)}
            >
              {mute ? <VolumeX /> : <Volume2 />}
            </button>
          )}
          <button
            className="sq glass"
            title={label}
            aria-label={label}
            onClick={() => {
              if (!play) enable(true)
              else hold(!pause)
            }}
          >
            {!play || pause ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
          </button>
        </div>
      )}
    </>
  )
}
export function TileFilm({ id, uid }) {
  const { hoverId, automatic, covered } = useApp(),
    [status, set] = useState('poster')
  if (id === 'gta6' || hoverId !== uid || covered || !automatic || !films[id]) return null
  return (
    <div className="tileMedia">
      <Film id={id} kind="tile" phase={set} />
      {status === 'loading' && <LoaderCircle className="loadSpin" />}
      {status === 'playing' && <VolumeX className="minimute" size={15} />}
    </div>
  )
}
export function Trailer({ id }) {
  const [status, set] = useState('poster'),
    [key, again] = useState(0),
    film = films[id],
    g = games[id]
  return (
    <Modal wide="cinema">
      <div className="cinemaFrame">
        {status === 'error' ? (
          <div className="cinemaError">
            <Clapperboard size={38} />
            <h3>暂时无法播放</h3>
            <p>视频源可能已更新，或当前网络无法连接。</p>
            <div className="row">
              <button
                className="secondary"
                onClick={() => {
                  again((x) => x + 1)
                  set('poster')
                }}
              >
                <RefreshCw />
                重新加载
              </button>
              {g.link && (
                <a className="secondary" target="_blank" rel="noreferrer" href={g.link}>
                  前往{g.steam ? '商店' : '官网'}
                  <ArrowUpRight />
                </a>
              )}
            </div>
          </div>
        ) : (
          <Film key={key} id={id} kind="full" phase={set} />
        )}
        {['poster', 'loading'].includes(status) && (
          <LoaderCircle className="loadSpin" aria-label="正在加载视频" />
        )}
      </div>
      <div className="cinemaInfo">
        <div>
          <b>{g.name}</b>
          <small>{film.title.replace(g.name + ' · ', '')}</small>
        </div>
        {g.link && (
          <a
            href={film.steam ? 'https://store.steampowered.com/app/' + film.steam + '/' : g.link}
            target="_blank"
            rel="noreferrer"
          >
            {film.steam ? 'Steam' : '官网'}
            <ArrowUpRight size={15} />
          </a>
        )}
      </div>
    </Modal>
  )
}
