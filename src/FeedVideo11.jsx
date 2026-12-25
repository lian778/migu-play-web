import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRight, LoaderCircle, Pause, Play, RefreshCw, Volume2, VolumeX } from 'lucide-react'
import { useApp } from './base'
import { games } from './data'
import { Film } from './Movies'
import './feed-video11.css'

// The hero and all inline previews share one media owner. Only an active cover mounts a stream.
export function FeedVideo11({ game, children, ...props }) {
  const { automatic, covered, hoverId, hover } = useApp()
  const uid = useId(),
    cover = useRef(null),
    timer = useRef()
  const [status, report] = useState('poster')
  const [paused, pause] = useState(false)
  const [quiet, mute] = useState(true)
  const [attempt, retry] = useState(0)
  const selected = hoverId === uid && !covered
  const failed = selected && ['error', 'blocked'].includes(status)
  const loading = selected && !failed && status !== 'playing'
  const playing = selected && !failed && !loading && !paused
  const g = games[game]
  const release = useCallback(() => {
    clearTimeout(timer.current)
    hover((current) => (current === uid ? '' : current))
  }, [hover, uid])
  useEffect(() => release, [release])
  useEffect(() => {
    if (covered) release()
    if (!selected) return
    const el = cover.current
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.2) release()
      },
      { threshold: 0.2 },
    )
    observer.observe(el)
    const outside = (e) => {
      if (!el.contains(e.target)) release()
    }
    const hide = () => {
      if (document.hidden) release()
    }
    document.addEventListener('visibilitychange', hide)
    document.addEventListener('pointerdown', outside, true)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', hide)
      document.removeEventListener('pointerdown', outside, true)
    }
  }, [selected, covered, release])
  const start = () => {
    if (covered || document.hidden) return
    report('poster')
    pause(false)
    mute(true)
    hover(uid)
  }
  const preview = () => {
    if (!automatic || covered || selected) return
    clearTimeout(timer.current)
    timer.current = setTimeout(start, 300)
  }
  const toggle = () => {
    clearTimeout(timer.current)
    if (!selected) start()
    else if (failed) {
      retry((n) => n + 1)
      start()
    } else if (!loading) pause(!paused)
  }
  const label = failed ? '重试播放' : loading ? '正在加载' : playing ? '暂停' : '播放'
  return (
    <div
      ref={cover}
      {...props}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') preview()
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') release()
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) release()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') release()
      }}
    >
      {children}
      {selected && (
        <div className="tileMedia">
          <Film key={attempt} id={game} kind="tile" quiet={quiet} paused={paused} phase={report} />
        </div>
      )}
      <button
        className="feed-play11"
        onClick={toggle}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) preview()
        }}
        aria-busy={loading}
        aria-label={label + g.name + '视频'}
        title={label}
      >
        <span>
          {failed ? (
            <RefreshCw size={15} />
          ) : loading ? (
            <LoaderCircle size={16} className="loadSpin" />
          ) : playing ? (
            <Pause size={13} fill="currentColor" />
          ) : (
            <Play size={13} fill="currentColor" />
          )}
        </span>
      </button>
      {selected && status === 'playing' && (
        <button
          className="feed-volume11"
          onClick={() => mute(!quiet)}
          aria-label={quiet ? '打开预览声音' : '关闭预览声音'}
        >
          {quiet ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      )}
      {failed && (
        <div className="feed-error11">
          <span role="status">视频暂不可用</span>
          <button onClick={toggle}>重试</button>
          {g.link && (
            <a target="_blank" rel="noreferrer" href={g.link}>
              {g.steam ? 'Steam' : '官网'}
              <ArrowUpRight size={13} />
            </a>
          )}
        </div>
      )}
    </div>
  )
}
