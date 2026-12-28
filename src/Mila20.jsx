import React, { createContext, useContext, useEffect, useState, useRef } from 'react'
import {
  ArrowUpRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Gift,
  ThumbsDown,
  ThumbsUp,
  VolumeX,
  Volume2,
  AudioLines,
  Square,
  Headphones,
  Check,
  Crosshair,
  Users,
  MessagesSquare,
} from 'lucide-react'
import { useApp, Icon, Modal } from './base'
import { games, catalog } from './data'
import { played, minutesOf } from './recordSeed'
import { previousMatches19, records19, supported19 } from './records19'
import { reviews20 } from './steamReviews20'
import { giftItems20, useGift20, GiftDialog20, useRewards20, useWallet20 } from './Gifts20'
import { lines20 } from './lines20'
import { roast20, resolve20 } from './milaLogic20'
import { useActions201 } from './MilaActions201'
import { levels201 } from './voiceEnvelope201'
import { voiceKey, createLive202, warm202 } from './liveVoice202'
import { line202, packet202 } from './voiceScript202'
import { followStat202, isStatKind202, statKind202, statScope202 } from './statQuery202'
import './mila20.css'

const Voice = createContext(null)
const useMila = () => useContext(Voice)
const reviewed = catalog.filter((g) => reviews20(g.id))
function here(page, slide, plays, hoverId) {
  const route = page.split('/')
  const game = ['game', 'records', 'performance'].includes(route[0])
    ? route[1]
    : route[1] === 'stats' || route[0] === 'mall'
      ? route[2]
      : route[0] === 'reports'
        ? route[1]?.startsWith('demo-')
          ? route[1].slice(5)
          : plays.find((p) => p.uid === route[1])?.game
        : null
  return game && games[game]
    ? game
    : page === 'home'
      ? games[hoverId]
        ? hoverId
        : slide
      : plays[0]?.game || slide
}
export function MilaProvider20({ children, reveal }) {
  const { token, page, slide, journal, hoverId, toast } = useApp()
  const game = here(page, slide, journal.plays, hoverId)
  const store = 'migu.mila20.' + token
  const [sound, enable] = useState(() => {
    try {
      return sessionStorage.getItem(store) === 'yes'
    } catch {
      return false
    }
  })
  const audio = useRef(null)
  const selected = useRef(null)
  const [board, setBoard] = useState(null)
  const cache = useRef(new Map())
  const [waiting, setWaiting] = useState('')
  const [playing, signal] = useState(''),
    [request, setRequest] = useState(null)
  function stop() {
    if (audio.current) {
      audio.current.onplaying = audio.current.onended = audio.current.onerror = null
      audio.current.pause()
      audio.current = null
    }
    setWaiting('')
    signal('')
  }
  function play(line) {
    stop()
    const key = voiceKey(line)
    const dynamic = !!line?.packet
    if (!key || (!dynamic && !lines20[key]) || document.hidden) return
    const track = dynamic
      ? createLive202(token, line, cache.current, () => toast('当前使用设备自带的普通话语音'))
      : new Audio('/art/mila20/voice/' + key + '.mp3?v=201')
    if (dynamic) setWaiting(key)
    track.dataset.line = key
    audio.current = track
    track.volume = 0.8
    track.onplaying = () => {
      if (audio.current !== track) return
      setWaiting('')
      signal(key)
    }
    track.onended = () => {
      if (audio.current === track) stop()
    }
    const fail = () => {
      if (audio.current !== track) return
      stop()
      toast(dynamic ? '本机实时语音暂不可用，已保留文字点评' : '本次语音未能播放，点声波重试')
    }
    track.onerror = fail
    track.play().catch(fail)
  }
  function toggle(line) {
    try {
      sessionStorage.setItem(store, sound ? 'no' : 'yes')
    } catch {}
    enable(!sound)
    if (sound) stop()
    else {
      if (!line?.packet) warm202(token)
      if (line && audio.current?.dataset.line !== voiceKey(line)) play(line)
    }
  }
  function chat(id = game, kind = 'hi', stat = null) {
    reveal(false)
    const next = kind === 'roast' && stat?.post && line202(stat.recap21 || packet202(id, stat, kind))
    const resume = !!next && audio.current?.dataset.line === next.key
    if (!resume) stop()
    setRequest({ id, kind, stat, page, resume })
  }
  function dismiss() {
    stop()
    setRequest(null)
  }
  useEffect(() => {
    if (request && page !== request.page) dismiss()
  }, [page])
  useEffect(() => {
    const pause = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', pause)
    window.addEventListener('pagehide', stop)
    return () => {
      cache.current.clear()
      window.removeEventListener('pagehide', stop)
      document.removeEventListener('visibilitychange', pause)
      stop()
    }
  }, [])
  return (
    <Voice.Provider
      value={{ chat, game, sound, toggle, playing, play, stop, audio, waiting, selected, board, setBoard }}
    >
      {children}
      {request && request.page === page && <MilaPanel key={request.page} start={request} dismiss={dismiss} />}
    </Voice.Provider>
  )
}
function Persona({ pose = 'idle', talking = false }) {
  return (
    <span aria-hidden="true" className={'persona20 ' + pose + (talking ? ' talking20' : '')}>
      <i />
      <span className="fx20">
        <b>✦</b>
        <b>{pose === 'laugh' ? '哈' : '✦'}</b>
        <b>{pose === 'gift' ? '♥' : '✦'}</b>
      </span>
    </span>
  )
}

export function MilaEntry20({ small = false }) {
  const { chat, game, selected, board } = useMila()
  const { journal, page } = useApp()
  const gift = useGift20(game)
  const match = journal.plays.find((p) => p.match19 && p.game === game)
  const mode =
    match || board === game || page.startsWith('services/stats/')
      ? 'roast'
      : gift.available
        ? 'gift'
        : reviews20(game)
          ? 'review'
          : 'hi'
  const hello = {
    roast: '这把，敢听吗？',
    gift: '给你留了个礼包',
    review: '听听玩家吐槽？',
    hi: '战绩拿来瞧瞧',
  }
  return (
    <button
      className={small ? 'miniMila20' : 'callMila20'}
      aria-label="找米辣聊聊"
      aria-haspopup="dialog"
      onClick={() => {
        const context = selected.current
        if (context?.id === game) chat(game, 'roast', context)
        else chat(game, page === 'home' && !match ? 'hi' : mode)
      }}
    >
      {!small && <span className="peekLabel20">{hello[mode]}</span>}
      <Persona pose={mode === 'gift' ? 'gift' : mode === 'review' ? 'laugh' : 'idle'} />
      {!small && (
        <span className="milaFoot20">
          <span>
            <i />
            米辣 <em>AI</em>
          </span>
          <MessagesSquare size={15} />
        </span>
      )}
    </button>
  )
}

export function ReviewHint20({ id }) {
  const { chat } = useMila()
  const review = reviews20(id)
  if (!review) return null
  return (
    <button
      className="reviewHint20"
      onClick={() => chat(id, 'review')}
      aria-label={'差评集锦 · ' + review.summary}
      aria-haspopup="dialog"
    >
      <span>
        <ThumbsDown size={13} />
        差评集锦
        <ChevronRight size={13} />
      </span>
      <strong>{review.summary}</strong>
    </button>
  )
}
function ReviewList({ review }) {
  return (
    <div className="reviewList20">
      <div>
        <b>Steam 简中差评 · {review.items.length} 条精选</b>
        <a target="_blank" rel="noreferrer" href={review.url}>
          全部评测 <ArrowUpRight size={13} />
        </a>
      </div>
      {review.items.map((x) => (
        <a href={x.url} target="_blank" rel="noreferrer" key={x.id}>
          <span>
            <ThumbsUp size={13} /> {x.votes.toLocaleString()} 有用
          </span>
          <p>{x.note}</p>
          <small>
            {x.date} <ArrowUpRight size={13} />
          </small>
        </a>
      ))}
      <small>按玩家反馈归纳，非原文或总体口碑。票数截至 {review.asOf}。</small>
    </div>
  )
}

export function LibraryMila20({ rows, days, platform }) {
  const { chat } = useMila()
  const rank = rows
    .map((r) => ({ id: r.id, min: played(r, days) }))
    .filter((x) => x.min > 0)
    .sort((a, b) => b.min - a.min)
  if (!rank.length) return null
  const { id, min } = rank[0]
  const count = rank.filter((x) => x.min === min).length
  const total = rank.reduce((sum, r) => sum + r.min, 0)
  const fact = '近 ' + days + ' 天 · ' + (platform === '全部' ? '全部平台' : platform) + ' · 模拟记录'
  const name = games[id].name
  const lead = count > 1 ? name + '等 ' + count + ' 款并列第一，每款 ' : name + '占了 '
  const summary = lead + minutesOf(min) + '，共玩了 ' + rank.length + ' 款，合计 ' + minutesOf(total) + '。'
  return (
    <button
      className="libraryMila20"
      onClick={() =>
        chat(id, 'library', {
          library: true,
          fact,
          summary,
          hours: { kind: 'library', id, min, total, count, days, games: rank.length },
        })
      }
    >
      <Persona pose="laugh" />
      <span>
        米辣看时长 · {name} {minutesOf(min)}
      </span>
      <ChevronRight size={14} />
    </button>
  )
}
export function useMilaMatch20(context) {
  const { selected, setBoard } = useMila()
  const id = context?.id
  useEffect(() => {
    if (!id) return
    setBoard(id)
    return () => setBoard(null)
  }, [id])
  useEffect(() => {
    if (!context) return
    selected.current = context
    return () => {
      if (selected.current === context) selected.current = null
    }
  }, [context])
}
export function RoastButton20({ context }) {
  const { chat } = useMila()
  return (
    <button className="roastBtn20" onClick={() => chat(context.id, 'roast', context)} aria-haspopup="dialog">
      <Persona pose="laugh" />
      米辣点评
    </button>
  )
}
function AudioToggle({ line }) {
  const { sound, toggle } = useMila()
  const text = sound ? '关闭米辣语音' : '开启米辣语音'
  return (
    <button
      className="audioToggle20"
      aria-pressed={sound}
      aria-label={text}
      title={sound ? '关闭后续自动播放' : '开启后自动播放米辣的回复'}
      onClick={() => toggle(line)}
    >
      {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
      <span>{sound ? '语音开' : '语音关'}</span>
    </button>
  )
}
function Speak({ line }) {
  const { playing, play, stop, audio, waiting } = useMila()
  const bars = useRef(null)
  const key = voiceKey(line)
  const on = !!key && playing === key
  const pending = !!key && waiting === key
  const busy = on || pending
  const heights = [7, 14, 9, 16, 6, 10, 13, 8]
  useEffect(() => {
    const track = audio.current
    if (!on || !track || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Follow actual playback, including natural silences and variable-length lines.
    const elements = bars.current.querySelectorAll('i')
    const paint = () => {
      const data = track.levels ?? levels201[key] ?? ''
      const t = Math.floor(track.currentTime * 20)
      elements.forEach((bar, i) => {
        const volume = parseInt(data[t + i - 4] || '0', 16)
        bar.style.height = 3 + volume + 'px'
      })
    }
    paint()
    const timer = setInterval(paint, 50)
    return () => {
      clearInterval(timer)
      elements.forEach((bar, i) => {
        bar.style.height = heights[i] + 'px'
      })
    }
  }, [on, key])
  return (
    <button
      ref={bars}
      className={'speak20' + (on ? ' on' : pending ? ' wait202' : '')}
      onClick={() => (busy ? stop() : play(line))}
      aria-label={busy ? '停止播放' : '只听这一句'}
      aria-busy={pending}
      title={busy ? '停止播放' : '只听这一句，不改变语音设置'}
    >
      {busy ? <Square size={12} fill="currentColor" /> : <AudioLines size={16} />}
      {pending ? <span>准备中</span> : heights.map((h, n) => <i key={n} style={{ height: h }} />)}
    </button>
  )
}
function commentary(id, journal, r) {
  const current = r.match19
  const queryRows = previousMatches19(r, journal.plays, 9)
  return {
    id,
    active: current,
    rows: queryRows.slice(0, 5),
    queryRows,
    title: '本局',
    live: false,
    post: true,
  }
}
export function MilaAuto21() {
  const { sound, toggle } = useMila()
  return (
    <button className="auto21" role="switch" aria-checked={sound} onClick={() => toggle()}>
      {sound ? <Volume2 size={16} /> : <VolumeX size={16} />} 米辣语音 · 赛后自动点评
      <span>{sound ? '已开启' : '已关闭'}</span>
      <i />
    </button>
  )
}
export function MilaRecap20({ r, autoplay = false, packet, settled = false }) {
  const { chat, sound, play, playing, stop } = useMila()
  const { journal } = useApp()
  const base = r.match19 && r.demo ? commentary(r.game, journal, r) : null
  const context = base && packet ? { ...base, recap21: packet } : base
  useMilaMatch20(context)
  const info = context && roast20(r.game, context.active, context.rows)
  const line = info && line202(packet || packet202(r.game, context, 'roast'))
  // Only the exit and this round's first receipt can trigger automatic speech.
  // Polling another player's position must not interrupt or replay a line.
  const spoken = useRef(null)
  useEffect(() => {
    if (!line) return
    const first = spoken.current?.uid !== r.uid
    if (!first && (!settled || spoken.current.settled)) return
    const changed = spoken.current?.text !== line.text
    spoken.current = { uid: r.uid, settled, text: line.text }
    if (autoplay && sound && (first || changed)) play(line)
  }, [r.uid, line?.key, settled])
  useEffect(() => () => stop(), [r.uid])
  if (!line) return null
  return (
    <div className="recapMila20">
      <button onClick={() => chat(r.game, 'roast', context)}>
        <Persona pose={info.pose} talking={playing === line.key} />
        <span>
          <small>米辣点评　·　{packet ? r.match19.kills + ' 杀' : info.fact}</small>
          <b>{line.text}</b>
        </span>
        <ChevronRight size={15} />
      </button>
      <Speak line={line} />
      <AudioToggle line={line} />
    </div>
  )
}
const modes = [
  ['roast', '锐评战绩', Crosshair],
  ['gift', '送我礼包', Gift],
  ['review', '差评集锦', ThumbsDown],
  ['squad', '找个搭子', Users],
]
function MilaPanel({ start, dismiss }) {
  const { journal, nav, open } = useApp()
  const { states } = useRewards20()
  const { sound, play, playing, stop, toggle } = useMila()
  const viewWallet = useWallet20()
  const stage = useRef(null)
  const [ask, update] = useState(start)
  const { id, kind } = ask
  const contextual = useActions201(id, kind, dismiss)
  const gift = useGift20(id)
  const review = reviews20(id)
  const g = games[id]
  const initial = id === start.id && start.stat && !start.stat.library
  const queryRows = initial ? start.stat.queryRows : records19(id, journal.plays)
  const context = initial ? start.stat : { rows: queryRows.slice(0, 5), queryRows, title: '我的战绩' }
  const { rows, active, live, title } = context
  const info = roast20(id, active, rows)
  const query = isStatKind202(kind)
  const [text, type] = useState(''),
    [showGift, show] = useState(false)
  const remaining = giftItems20.filter((x) => !states[x.id])
  const canGift = gift.available
  const isGift = ['gift', 'sent'].includes(kind)
  const isData = query || ['roast', 'coach'].includes(kind)
  const isReview = kind === 'review'
  const full = isReview && review
  function speechKey() {
    if (kind === 'roast' && context.recap21) return line202(context.recap21)
    if (kind === 'library') return line202(start.stat.hours) || 'library'
    if (isData) return (info && line202(packet202(id, context, kind, ask.scope))) || 'noData'
    if (contextual?.voice) return line202(contextual.voice) || kind
    if (kind === 'gift' && !canGift) return !remaining.length ? 'done' : gift.item ? 'again' : 'noGift'
    if (isReview && !review) return 'noReview'
    return kind
  }
  const line = speechKey()
  const dynamic = !!line?.packet
  const pose = isGift
    ? 'gift'
    : kind === 'roast' && info
      ? info.pose
      : isReview
        ? 'laugh'
        : kind === 'thanks' || kind === 'squad'
          ? 'win'
          : 'idle'
  function send(next, game = id, scope = 'all') {
    type('')
    if (next === 'mute') {
      if (sound) toggle(line)
      else stop()
      return
    }
    update({ kind: next === 'library' ? 'time' : next, id: game, scope })
  }
  function go(path) {
    dismiss()
    nav(path)
  }
  useEffect(() => {
    const dialog = stage.current?.closest('dialog')
    if (dialog) dialog.scrollTop = 0
    if (sound && !ask.resume) play(line)
    return stop
  }, [ask])
  function take() {
    if (!gift.claim()) return
    send('sent')
  }
  let intro = '米辣上线',
    caption = dynamic ? line.text : lines20[line],
    detail,
    cta,
    action
  if (contextual) {
    intro = contextual.intro
    detail = contextual.detail
    cta = contextual.cta
    action = contextual.action
  } else if (kind === 'wallet') {
    intro = '我的礼包'
    const pending = Object.values(states).filter((x) => x === 'ready').length
    detail = pending ? '有 ' + pending + ' 份奖励待兑换。' : '目前没有待兑换的奖励。'
    cta = '打开我的礼包'
    action = () => {
      dismiss()
      viewWallet()
    }
  } else if (kind === 'library') {
    intro = start.stat.fact
    detail = start.stat.summary
    cta = info ? '锐评战绩' : review ? '听听差评' : '去游戏页'
    action = () => (info ? send('roast') : review ? send('review') : go('game/' + id))
  } else if (isGift) {
    intro = canGift ? '米辣投喂中' : kind === 'sent' ? '礼包到手' : '我的礼包'
    if (gift.item) {
      const pack = gift.item
      caption = canGift
        ? lines20.gift
        : kind === 'sent'
          ? lines20.sent
          : gift.stage === 'ready'
            ? '这份已经领过啦，还没用呢。'
            : '这一份已经用掉啦。'
      detail = (
        <div className="milaLoot20">
          <b>{pack.title.split(' · ').at(-1)}</b>
          {pack.items.map(([Glyph, name, n]) => (
            <span key={name}>
              <Glyph size={15} />
              {name} × {n}
            </span>
          ))}
          <small>
            {pack.partner} · {pack.ad ? '广告 · ' : ''}演示礼包
          </small>
        </div>
      )
      cta = canGift ? '收下礼包' : gift.stage === 'ready' ? '查看兑换方式' : '查看礼包'
      action = canGift
        ? take
        : () => {
            stop()
            show(true)
          }
    } else caption = lines20[line]
  } else if (isReview) {
    intro = 'Steam 差评集锦'
    caption = review?.summary || lines20.noReview
    if (!review) detail = '换一款，看看有人为什么按下「不推荐」。'
  } else if (isData) {
    const source = live ? 'OpenDota 公开战绩' : '演示战绩'
    intro = (kind === 'coach' ? '下局建议' : title || '本局') + ' · ' + source
    if (query && line.unsupported && info) {
      caption = '这组战绩没法算这个指标。'
      detail = '换个问题试试，或者直接看看这局的表现。'
      cta = '锐评这局'
      action = () => send('roast')
    } else if (info && dynamic) {
      detail = query ? (
        ask.scope === 'current' ? (
          '按选中的这局统计'
        ) : (
          '按符合条件的 ' + line.packet.rows.length + ' 场统计'
        )
      ) : (
        <>
          <b>{info.fact}</b>
          {(!line.packet.rows?.length || kind === 'coach') && info.contrast}
        </>
      )
      if (query) {
        cta = '锐评这局'
        action = () => send('roast')
      } else if (kind === 'roast') {
        cta = '那我怎么打？'
        action = () => send('coach')
      } else {
        cta =
          live || (start.stat && !start.stat.library && start.stat.title !== '本局' && start.id === id)
            ? '返回战绩'
            : '查看战绩分析'
        action = cta === '返回战绩' ? dismiss : () => go('services/stats/' + id)
      }
    } else caption = lines20.noData
  } else if (kind === 'squad' || kind === 'services') {
    intro = kind === 'squad' ? '找个搭子' : '游戏服务'
    if (kind === 'services') {
      cta = '打开服务中心'
      action = () => go('services')
    } else {
      cta = g.cap > 1 ? '同店找队友' : '去开黑大厅'
      action = () => {
        dismiss()
        if (g.cap > 1) open('playTogether', id)
        else nav('lobby')
      }
    }
  } else if (kind === 'hi') {
    detail = canGift
      ? g.name + ' · ' + gift.item.title.split(' · ').at(-1) + '等你来拿。'
      : review
        ? '这款游戏的差评，我替你翻过了。'
        : '选一款游戏，咱们聊聊。'
    cta = canGift ? '拆开看看' : review ? '听听差评' : '来句锐评'
    action = () => send(canGift ? 'gift' : review ? 'review' : 'roast')
  }
  const alternatives =
    isGift && !canGift
      ? remaining.map((x) => x.game)
      : isReview && !review
        ? reviewed.map((x) => x.id)
        : isData && !info
          ? supported19
          : []
  return (
    <Modal wide={'milaPanel20' + (full ? ' long20' : '')} onClose={dismiss}>
      <div className="milaStage20" ref={stage}>
        <div className="milaBar20">
          <strong>
            米辣 <i>AI</i>
          </strong>
          <label>
            <Icon id={id} size={20} />
            <span>{g.name}</span>
            <ChevronDown size={13} />
            <select
              aria-label="切换米辣关注的游戏"
              value={id}
              onChange={(e) => send(kind === 'sent' ? 'gift' : kind, e.target.value, ask.scope)}
            >
              {catalog.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <AudioToggle line={line} />
        </div>
        <button
          className="heroMila20"
          onClick={() => send(kind === 'mood' ? 'roast' : 'mood')}
          aria-label="戳一下米辣"
        >
          <Persona key={id + kind} pose={pose} talking={playing === voiceKey(line)} />
        </button>
        {kind === 'sent' && (
          <div aria-hidden className="party20">
            {Array.from({ length: 28 }, (_, i) => (
              <i
                key={i}
                style={{ '--n': i, '--x': ((i * 47) % 109) - 59 + 'vw', '--d': (i % 6) * 0.06 + 's' }}
              />
            ))}
          </div>
        )}
        <div className="milaReply20" key={id + kind} aria-live="polite">
          <div>
            <em>{intro}</em>
            <Speak line={line} />
          </div>
          <h2 className={dynamic ? 'liveText202' : undefined}>
            {dynamic
              ? caption
                  .split(/(\d+(?:\.\d+)?(?:个百分点|%|万|杀|小时|分钟|局|场|次|分)?)/g)
                  .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))
              : caption === lines20[line] && caption
                ? caption
                    .split(/(?<=[。？！，])/u)
                    .filter(Boolean)
                    .map((phrase, i) => (
                      <span className="phrase201" key={i}>
                        {phrase}
                      </span>
                    ))
                : caption}
          </h2>
          {detail && <div className="fact20">{detail}</div>}
          {isData && info && !line.unsupported && (
            <div className="askStats202">
              <button
                onClick={() =>
                  send(
                    id === 'delta'
                      ? 'statExtract'
                      : ['apex', 'pubg', 'naraka'].includes(id)
                        ? 'statTopTen'
                        : 'statWins',
                  )
                }
              >
                {id === 'delta' ? '撤离率' : ['apex', 'pubg', 'naraka'].includes(id) ? '前十率' : '胜率'}呢？
              </button>
              <button
                onClick={() =>
                  send(id === 'delta' ? 'statProfit' : id === 'rocket' ? 'statGoals' : 'statKills')
                }
              >
                {id === 'delta' ? '一共赚了多少？' : id === 'rocket' ? '一共进了几球？' : '一共几杀？'}
              </button>
            </div>
          )}
          {cta && (
            <button className="milaCta20" onClick={action}>
              {isGift && (canGift ? <Gift size={16} /> : <Check size={16} />)}
              {cta}
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      </div>
      {full && <ReviewList review={review} />}
      {!!alternatives.length && (
        <div className="moreMila20">
          <small>{isGift ? '还可领取' : isData ? '有战绩的游戏' : '试试这几款'}</small>
          {alternatives.slice(0, 4).map((k) => (
            <button key={k} onClick={() => send(kind === 'sent' ? 'gift' : kind, k)}>
              <Icon id={k} size={21} />
              {games[k].name}
            </button>
          ))}
        </div>
      )}
      <div className="milaInputs20">
        <div>
          {modes.map(([key, label, Glyph]) => (
            <button key={key} aria-pressed={kind === key} onClick={() => send(key)}>
              <Glyph size={15} />
              {label}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!text.trim()) return
            const result = resolve20(text, catalog, id, kind)
            const metric =
              followStat202(text, kind) ||
              (['roast', 'help', 'hi'].includes(result.kind) && statKind202(text))
            send(metric || result.kind, result.id, metric ? statScope202(text) : ask.scope)
          }}
        >
          <Headphones size={18} />
          <input
            placeholder={isData ? '问米辣，比如「最近五场赢了几场」' : '问米辣，比如「三角洲有什么礼包」'}
            aria-label="问米辣"
            value={text}
            maxLength={100}
            onChange={(e) => type(e.target.value)}
          />
          <button aria-label="发送给米辣" disabled={!text.trim()}>
            <ArrowUp size={18} />
          </button>
        </form>
        <small>{dynamic ? '按当前数据生成 · 本机合成语音' : '本地意图识别 · 合成语音'} · 对话不上传</small>
      </div>
      {showGift && <GiftDialog20 id={id} onClose={dismiss} />}
    </Modal>
  )
}
