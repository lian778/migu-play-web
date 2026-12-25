import React, { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Check, Pause, RotateCcw, Send, Trophy, Zap } from 'lucide-react'
import './warmup.css'

const ROUNDS = 3
const mean = (scores) => Math.round(scores.reduce((sum, time) => sum + time, 0) / scores.length)

function readBest(key) {
  try {
    const time = Number(localStorage.getItem(key))
    return time > 0 && Number.isFinite(time) ? time : null
  } catch {
    return null
  }
}

function Dial({ phase, score }) {
  return (
    <span className="wu-meter" aria-hidden="true">
      <svg className="wu-dial" viewBox="0 0 200 200" fill="none">
        <circle cx="100" cy="100" r="96" opacity=".19" />
        <circle cx="100" cy="100" r="90" strokeDasharray="1 6.854" strokeWidth="5" opacity=".58" />
        <circle cx="100" cy="100" r="90" strokeDasharray="2 45.124" strokeWidth="10" />
        <circle cx="100" cy="100" r="79" opacity=".24" />
        <path d="M31 72A75 75 0 0 1 169 72 M31 128A75 75 0 0 0 169 128" strokeWidth="3" />
        <circle cx="100" cy="100" r="69" opacity=".07" fill="currentColor" stroke="none" />
      </svg>
      {score !== null ? (
        <span className="wu-score">
          {score}
          <span>ms</span>
        </span>
      ) : phase === 'early' ? (
        <RotateCcw size={45} strokeWidth={2.5} />
      ) : phase === 'paused' ? (
        <Pause size={44} fill="currentColor" />
      ) : phase === 'waiting' ? (
        <span className="wu-dots">
          <i />
          <i />
          <i />
        </span>
      ) : (
        <svg width="65" height="79" viewBox="0 0 64 80" fill="currentColor">
          <path d="M35 3h24L35 34h23L13 78l12-33H4z" opacity=".28" />
          <path d="M29 2h23L30 31h23L11 74l11-32H1z" />
        </svg>
      )}
    </span>
  )
}

export default function Warmup(props) {
  // A different player must never inherit a running round or another player's score.
  return <Challenge key={props.playerId} {...props} />
}

function Challenge({ playerId, onShare, onClose, onRank }) {
  const key = playerId ? 'migu.warmup.v1.' + playerId : null
  const [best, setBest] = useState(() => key && readBest(key))
  const [record, setRecord] = useState(false)
  const [scores, setScores] = useState([])
  const [phase, setPhase] = useState('idle')
  const [share, setShare] = useState('')
  const pad = useRef(null)
  const timer = useRef(null)
  const frame = useRef(null)
  const onset = useRef(null)
  const shareRun = useRef(0)

  function cancel() {
    clearTimeout(timer.current)
    cancelAnimationFrame(frame.current)
    timer.current = frame.current = onset.current = null
  }

  useEffect(() => {
    pad.current?.focus({ preventScroll: true })
    function interrupt() {
      if (timer.current === null && frame.current === null && onset.current === null) return
      cancel()
      setPhase('paused')
    }
    function onVisibility() {
      if (document.hidden) interrupt()
    }
    function onKey(event) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.code !== 'Space' && event.key !== 'Enter') return
      const target = event.target
      if (target !== pad.current && target !== document.body && target !== document.documentElement) return
      if (!pad.current) return
      event.preventDefault()
      if (!event.repeat) pad.current.click()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('blur', interrupt)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancel()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('blur', interrupt)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  function begin() {
    cancel()
    setPhase('waiting')
    timer.current = setTimeout(
      () => {
        timer.current = null
        // Start at the signal frame, not at the scheduled end of the random delay.
        frame.current = requestAnimationFrame(() => {
          frame.current = null
          flushSync(() => setPhase('ready'))
          onset.current = performance.now()
        })
      },
      1300 + Math.random() * 1800,
    )
  }

  function press() {
    if (phase === 'waiting') {
      cancel()
      setPhase('early')
      return
    }
    if (phase !== 'ready') {
      begin()
      return
    }
    if (onset.current === null) return
    const elapsed = Math.max(1, Math.round(performance.now() - onset.current))
    onset.current = null
    const next = [...scores, elapsed]
    setScores(next)
    if (next.length < ROUNDS) {
      setPhase('between')
      return
    }
    const result = mean(next)
    const previous = (key && readBest(key)) || best
    if (!previous || result < previous) {
      setBest(result)
      setRecord(!!previous)
      if (key) {
        try {
          localStorage.setItem(key, String(result))
        } catch {
          /* Private storage may be disabled. */
        }
      }
    }
    setPhase('done')
  }

  function replay() {
    shareRun.current++
    setShare('')
    setScores([])
    setRecord(false)
    setPhase('idle')
    requestAnimationFrame(() => pad.current?.focus({ preventScroll: true }))
  }

  async function post() {
    if ((!onRank && !onShare) || share === 'pending' || share === 'sent') return
    const id = ++shareRun.current
    setShare('pending')
    try {
      const ok = onRank
        ? await onRank(scores)
        : await onShare(
            '反应挑战 · 三轮平均 ' +
              mean(scores) +
              ' 毫秒，最快 ' +
              Math.min(...scores) +
              ' 毫秒。来比一局？',
          )
      if (shareRun.current === id) setShare(ok === false ? 'error' : 'sent')
    } catch {
      if (shareRun.current === id) setShare('error')
    }
  }

  const done = phase === 'done'
  const score = done ? mean(scores) : phase === 'between' ? scores.at(-1) : null
  const [title, hint] = {
    idle: ['点击开始', '变绿时点击面板，或按空格键'],
    waiting: ['等它变绿…', '手指准备好，先别按'],
    ready: ['现在按！', '点击面板或按空格键'],
    early: ['抢跑了', '本轮不计分，点击重试'],
    paused: ['本轮已暂停', '点击重试，已完成的成绩保留'],
    between: ['第 ' + scores.length + ' 轮完成', '点击或按空格键开始下一轮'],
    done: [record ? '刷新个人纪录！' : '三轮平均反应时间', '本局最快 ' + Math.min(...scores) + ' 毫秒'],
  }[phase]

  const content = (
    <>
      <Dial phase={phase} score={score} />
      <strong>{title}</strong>
      <span className="wu-hint">{hint}</span>
    </>
  )

  return (
    <section className="wu-root" data-phase={phase} aria-label="反应挑战">
      <div className="wu-head">
        <h2>
          <Zap size={20} fill="currentColor" />
          反应挑战
        </h2>
        <span className="wu-best">
          <Trophy size={14} />
          本机最佳均值 {best ? best + ' ms' : '—'}
        </span>
      </div>
      <div aria-live="polite" aria-atomic="true">
        {done ? (
          <div className="wu-pad">{content}</div>
        ) : (
          <button
            className="wu-pad"
            type="button"
            ref={pad}
            aria-label={(score !== null ? score + ' 毫秒，' : '') + title + '，' + hint}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return
              e.currentTarget.focus({ preventScroll: true })
              press()
            }}
            onClick={(e) => {
              if (e.detail === 0) press()
            }}
          >
            {content}
          </button>
        )}
      </div>
      <ol className="wu-rounds">
        {Array.from({ length: ROUNDS }, (_, i) => (
          <li key={i} aria-current={i === scores.length ? 'step' : undefined}>
            <span>第 {i + 1} 轮</span>
            <b>
              {scores[i] ?? '—'} <small>ms</small>
            </b>
          </li>
        ))}
      </ol>
      {done && (
        <div className="wu-actions">
          <button type="button" onClick={replay}>
            <RotateCcw size={16} />
            再来一局
          </button>
          {onShare || onRank ? (
            <button
              type="button"
              className="wu-primary"
              onClick={post}
              disabled={share === 'pending' || share === 'sent'}
            >
              {share === 'sent' ? <Check size={16} /> : <Send size={16} />}
              {{ sent: onRank ? '已上榜' : '已分享', pending: '提交中…', error: '重新提交' }[share] ||
                (onRank ? '用昵称上榜' : '分享至小队')}
            </button>
          ) : onClose ? (
            <button type="button" className="wu-primary" onClick={onClose}>
              完成
            </button>
          ) : null}
        </div>
      )}
    </section>
  )
}
