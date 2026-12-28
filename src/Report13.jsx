import { MatchStory21 } from './MatchStory21'
import { MilaRecap20 } from './Mila20'
import { Leave19 } from './Leave19'
import React, { useId, useRef, useEffect, useState, useMemo } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Activity,
  ChartNoAxesColumn,
  FileUp,
  Monitor,
  Trash2,
  Pause,
} from 'lucide-react'
import './performance16.css'
import { useApp, Icon, Modal } from './base'
import { Bench12, Import12 } from './Bench12'
import { games, catalog } from './data'
import { Film, films } from './Movies'
import {
  profile13,
  replayFocus16,
  demoReport,
  scenes13,
  clock13,
  metrics13,
  imported13,
  charts13,
  focus13,
  length13,
  relevant13,
  reportTarget13,
} from './reportData13'

const stamp = (t) =>
  new Date(t).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
function load(key) {
  try {
    const all = JSON.parse(sessionStorage.getItem(key) || '[]')
    return Array.isArray(all) ? all.filter((x) => x && Object.hasOwn(games, x.game) && x.uid) : []
  } catch {
    return []
  }
}
export function useJournal13(token, toast) {
  const key = 'migu.reports13.' + token,
    older = 'migu.captures12.' + token
  const [all, set] = useState(() => [...load(key), ...load(older).map(imported13)])
  function save(next) {
    try {
      sessionStorage.setItem(key, JSON.stringify(next))
      sessionStorage.removeItem(older)
    } catch {
      toast('报告存储空间不足，请先移除不需要的记录')
      return false
    }
    set(next)
    return true
  }
  return {
    all: all.filter((r) => !r.playOnly),
    plays: all.filter((r) => r.demo),
    clear() {
      sessionStorage.removeItem(key)
      sessionStorage.removeItem(older)
      set([])
    },
    add(item) {
      const r = item.demo ? item : imported13(item)
      return save([r, ...all.filter((x) => x.uid !== r.uid)])
    },
    drop(uid) {
      return save(all.filter((x) => x.uid !== uid))
    },
  }
}

function Banner13({ g, r, children }) {
  return (
    <header className="reportHead13" style={{ '--cover': 'url("' + g.hero + '")' }}>
      <div>
        <div className="eye13">{r.demo ? '模拟退游 · 示例数据' : '个人导入 · PresentMon'}</div>
        <h2>{g.name}</h2>
        <p>
          {r.sample
            ? '报告示例'
            : r.demo
              ? '模拟启动于 ' + stamp(r.endedAt - r.seconds * 1000) + ' · 体验 ' + clock13(r.seconds)
              : '文件时间 ' + stamp(r.recordedAt)}
          　·　{r.scene}
        </p>
      </div>
      {children}
    </header>
  )
}
function Stats13({ r, g, stats = metrics13(r, g) }) {
  return (
    <dl className="stats13">
      {stats.map(([label, n, unit]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className={typeof n === 'string' && n.length > 8 ? 'long13' : ''}>
            {n}
            <small>{unit}</small>
          </dd>
        </div>
      ))}
    </dl>
  )
}
const sec = (v) => (v < 60 ? Number(v.toFixed(3)) + 's' : clock13(v))
function Spark13({ points, channel = 'fps', small = false, pin, onPin, reference }) {
  const [name, unit, color] = charts13[channel]
  const gradient = useId().replace(/:/g, '')
  const values = points.map((p) => p[channel])
  const peak = Math.max(...values, reference || 0)
  const top =
    peak <= 10 ? Math.ceil(peak * 1.12) || 1 : unit === '%' ? 100 : Math.ceil((peak * 1.05) / 10) * 10
  const duration = points.at(-1).end
  const x = (p) => (1000 * (p.t + p.end)) / 2 / duration
  const y = (v) => 200 - (190 * v) / top
  const path =
    'M0 ' +
    y(values[0]) +
    ' ' +
    points.map((p) => 'L' + x(p) + ' ' + y(p[channel])).join(' ') +
    ' L1000 ' +
    y(values.at(-1))
  const selected = pin == null ? null : points[pin]
  function seek(e) {
    const b = e.currentTarget.getBoundingClientRect()
    const t = (duration * (e.clientX - b.x)) / b.width
    const idx = points.findIndex((p) => p.end >= t)
    onPin(idx < 0 ? points.length - 1 : idx)
  }
  return (
    <div style={{ '--trace': color }} className={'plot13 ' + (small ? 'mini13' : '')}>
      <div
        className="line13"
        {...(small
          ? {}
          : {
              tabIndex: 0,
              role: 'slider',
              'aria-label': name + '时间轴',
              'aria-valuemin': 0,
              'aria-valuemax': points.length - 1,
              'aria-valuenow': pin ?? 0,
              'aria-valuetext': selected ? sec(selected.t) + ' ' + selected[channel] + unit : '移动查看数据',
              onPointerMove: (e) => {
                if (e.pointerType === 'mouse' || e.buttons) seek(e)
              },
              onPointerDown: seek,
              onKeyDown: (e) => {
                const at = pin ?? 0
                const n = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: points.length - 1 }[e.key]
                if (n != null) {
                  e.preventDefault()
                  onPin(Math.max(0, Math.min(n, points.length - 1)))
                }
              },
            })}
      >
        <svg preserveAspectRatio="none" viewBox="0 0 1000 200" aria-hidden="true">
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity=".34" />
              <stop offset="1" stopColor={color} stopOpacity=".015" />
            </linearGradient>
          </defs>
          {[10, 57.5, 105, 152.5, 200].map((h) => (
            <path key={h} d={'M0 ' + h + ' H1000'} stroke="#ffffff18" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={path + ' L1000 200 H0Z'} fill={'url(#' + gradient + ')'} />
          {reference != null && (
            <path
              d={'M0 ' + y(reference) + ' H1000'}
              stroke="#ffe8ae"
              opacity=".76"
              strokeDasharray="5 5"
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <path
            d={path}
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {!small &&
          [0, 0.5, 1].map((f) => (
            <span className="y13" key={f} style={{ top: 5 + f * 95 + '%' }}>
              {(1 - f) * top}
            </span>
          ))}
        {selected && (
          <div className="cursor13" style={{ left: x(selected) / 10 + '%' }}>
            <i style={{ top: y(selected[channel]) / 2 + '%' }} />
            <b className={x(selected) > 510 ? 'flip13' : ''}>
              {sec(selected.t)}　{selected[channel]} {unit}
            </b>
          </div>
        )}
      </div>
      <div className="ticks13">
        {(small ? [0, 1] : [0, 0.25, 0.5, 0.75, 1]).map((q) => (
          <span key={q}>{sec(q * duration)}</span>
        ))}
      </div>
    </div>
  )
}

function origin13(r) {
  if (r.demo) return '7 分钟模拟回放 · 数值仅用于体验'
  return r.points?.length ? '整段采样 · 未区分大厅、加载与实战' : '旧记录仅保留汇总'
}
function Chart13({ r, channel, pin, setPin, select, target, choose, compact = false }) {
  const pts = r.points
  const withTarget = !compact && channel === 'fps' && Number.isFinite(r.targetFrames?.[target])
  if (!pts?.length) return <p className="note13">这份记录只保存了汇总值。导入原始逐帧文件后可以查看曲线。</p>
  const selected = pts[pin],
    options = Object.keys(charts13).filter((k) => Number.isFinite(pts[0][k]))
  return (
    <div className="chart13">
      <div className="chartTitle13">
        <h3>
          {charts13[channel][0]} <small> / {charts13[channel][1]}</small>
        </h3>
        {compact ? (
          <span>{origin13(r)}</span>
        ) : (
          <select aria-label="切换曲线" value={channel} onChange={(e) => select(e.target.value)}>
            {options.map((k) => (
              <option value={k} key={k}>
                {charts13[k][0]}
              </option>
            ))}
          </select>
        )}
      </div>
      {withTarget && (
        <div className="target13">
          <label>
            目标帧率{' '}
            <select aria-label="目标帧率" value={target} onChange={(e) => choose(Number(e.target.value))}>
              {Object.keys(r.targetFrames).map((f) => (
                <option key={f} value={f}>
                  {f} FPS
                </option>
              ))}
            </select>
          </label>
          <span>
            <b>{((r.targetFrames[target] * 100) / r.frames).toFixed(1)}%</b> 的帧用时不超过{' '}
            {(1000 / target).toFixed(2)} ms
          </span>
        </div>
      )}
      <Spark13
        points={pts}
        channel={channel}
        pin={pin}
        onPin={setPin}
        reference={withTarget ? target : null}
      />
      {selected ? (
        <div className="sample13">
          <span>
            {sec(selected.t)} – {sec(selected.end)}
          </span>
          {options.map((k) => (
            <button key={k} aria-pressed={channel === k} onClick={() => select(k)}>
              {charts13[k][0]}{' '}
              <b>
                {selected[k]} {charts13[k][1]}
              </b>
            </button>
          ))}
        </div>
      ) : (
        <div className="note13">在曲线上移动或轻触，查看同一时刻的采样值。</div>
      )}
    </div>
  )
}

import { template18, eventAtStart18 } from './round18'
import { InPlay18, PlayRecap18 } from './InPlay18'
import { PostStats19 } from './Stats19'
import { finished19 } from './records19.js'
import { RewardRow15 } from './Pilot15'

// 140 x 3 s points played eight times faster. The menu clock remains wall time.
function LiveOverlay16({ sample, game, still }) {
  const kind = profile13(game)
  const detail = kind === 'moba' ? 'ping' : kind === 'story' ? 'gpu' : kind === 'party' ? 'ms' : 'fps'
  const [key, pick] = useState(detail)
  const [at, move] = useState(0)
  const [expanded, toggle] = useState(false)
  const points = sample.points,
    p = points[at]
  useEffect(() => {
    if (still) return
    const timer = setInterval(() => {
      if (!document.hidden) move((n) => (n + 1) % points.length)
    }, 375)
    return () => clearInterval(timer)
  }, [still, points])
  const color = charts13[key][2]
  const tail = points.slice(Math.max(0, at - 23), at + 1).map((row) => row[key])
  const left = (24 - tail.length) * 10
  const lo = Math.min(...tail),
    hi = Math.max(...tail)
  const span = Math.max(hi - lo, hi * 0.12, 1)
  const y = (v) => 23 - ((v - (lo + hi) / 2) / span) * 35
  const path = tail.map((v, i) => (i ? ' L' : 'M') + (left + 10 * i) + ' ' + y(v)).join('')
  const extra = kind === 'story' ? 'gpu' : 'ping'
  return (
    <section className="osd13 perf16" style={{ '--chart16': color }} aria-label="游戏中性能演示">
      <div className="osdLegend16">
        <span>性能演示 · {still ? '暂停' : '8× 回放'}</span>
        <button
          aria-label={expanded ? '收起性能明细' : '展开性能明细'}
          aria-expanded={expanded}
          onClick={() => toggle(!expanded)}
        >
          {clock13(p.t)} <ChevronRight size={13} />
        </button>
      </div>
      <div className="osdNumbers16">
        {['fps', 'ms', extra].map((k) => (
          <button
            key={k}
            aria-pressed={key === k}
            onClick={() => pick(k)}
            aria-label={'查看' + charts13[k][0]}
          >
            <b>{k === 'ms' ? p[k].toFixed(2) : p[k]}</b>
            <small>{{ fps: 'FPS', ms: '帧时间 ms', gpu: 'GPU %', ping: '延迟 ms' }[k]}</small>
          </button>
        ))}
      </div>
      <svg className="osdGraph16" viewBox="-3 0 236 47" aria-label={charts13[key][0] + '走势'}>
        <path d="M0 11 H230 M0 23 H230 M0 35 H230" stroke="#ffffff1c" strokeWidth=".8" />
        <path d={path + ' V47 H' + left + ' Z'} fill={color} opacity=".11" />
        <path d={path} stroke={color} strokeWidth="1.7" strokeLinejoin="round" fill="none" />
        <circle cx="230" cy={y(p[key])} r="2.9" fill={color} />
      </svg>
      {expanded && (
        <div className="osdMore16">
          <span>
            显卡{' '}
            <strong>
              {p.gpu}%　{p.gpuTemp}°C
            </strong>
          </span>
          <span>
            处理器{' '}
            <strong>
              {p.cpu}%　{p.cpuTemp}°C
            </strong>
          </span>
          <span>
            最长帧 <strong>{p.maxMs} ms</strong>
          </span>
        </div>
      )}
    </section>
  )
}
export function Session13({ id, from }) {
  const { open, pilot, journal, activePlan16, events17 } = useApp(),
    g = games[id]
  const [phase, change] = useState('poster')
  const failed = ['error', 'blocked'].includes(phase)
  const [hud, toggle] = useState(true),
    [still, hold] = useState(false),
    [elapsed, tick] = useState(0)
  const [start] = useState(Date.now)
  // Capture one rule version at launch, whether or not this game has an overlay.
  const [startEvent, setStartEvent] = useState(() => eventAtStart18(events17, id, start))
  useEffect(() => {
    if (startEvent === undefined) setStartEvent(eventAtStart18(events17, id, start))
  }, [startEvent, events17, id, start])
  const sample = useMemo(() => demoReport(g, 0, start), [g, start])
  const plan = activePlan16?.game === id ? activePlan16 : null
  const record = !!plan?.record,
    accelerated = plan?.boostState === 'on'
  const done = useRef(false)
  useEffect(() => {
    const timer = setInterval(() => tick(Math.floor((Date.now() - start) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [start])
  function finish(inPlay) {
    if (done.current) return
    done.current = true
    const endedAt = Date.now()
    if (id === 'lol' && pilot.order?.status === 'joined') pilot.act({ type: 'wait', id: pilot.order.id })
    const play = {
      ...sample,
      uid: crypto.randomUUID(),
      endedAt,
      seconds: Math.max(1, Math.floor((endedAt - start) / 1000)),
      record,
      accelerated,
      ...(from && template18(id) ? { from21: from } : {}),
      inPlay: template18(id) ? inPlay : null,
    }
    play.match19 = finished19(
      id,
      inPlay?.match || inPlay?.challenge,
      play.uid,
      start,
      journal.plays.filter((x) => x.game === id).length,
    )
    if (!template18(id) && startEvent && play.match19) {
      const { kills, deaths, penta = false } = play.match19
      play.inPlay = {
        later: [],
        challenge: { id: startEvent.id, version: startEvent.version, kills, deaths, penta },
      }
    }
    const saved = journal.add(play)
    open('recap13', { ...play, saved })
  }
  if (template18(id))
    return (
      <InPlay18 {...{ g, sample, elapsed, still, hold, record, accelerated, finish, startEvent, from }} />
    )
  return (
    <Modal wide="inGame13 sim16" onClose={finish}>
      <Leave19 end={finish} />
      <div className="simStage13">
        <img
          alt=""
          src={g.shots[0] || g.hero}
          onError={(e) => {
            if (e.currentTarget.getAttribute('src') !== g.hero) e.currentTarget.src = g.hero
          }}
        />
        {films[id] && !failed && <Film kind="hero" phase={change} paused={still} id={id} />}
        <header>
          <Icon id={id} size={36} />
          <div>
            <b>{g.name}</b>
            <small>模拟启动{!record && ' · ' + clock13(elapsed)}</small>
          </div>
        </header>
        {(record || accelerated) && (
          <div className="running16">
            {record && (
              <span>
                <i />
                录屏演示中 {clock13(elapsed)}
              </span>
            )}
            {accelerated && <span>加速中 · 演示</span>}
          </div>
        )}
        <div hidden={!hud}>
          <LiveOverlay16 sample={sample} game={g} still={still} />
        </div>
        <footer>
          <div>
            <button
              aria-label={still ? '继续回放' : '暂停回放'}
              title={still ? '继续回放' : '暂停回放'}
              onClick={() => hold(!still)}
            >
              {still ? <Play size={17} /> : <Pause size={17} />}
            </button>
            <button onClick={() => toggle(!hud)} aria-pressed={hud}>
              <Activity size={17} />
              {hud ? '关闭悬浮窗' : '性能悬浮窗'}
            </button>
          </div>
          <button className="finish13" onClick={finish}>
            退出游戏 <ChevronRight size={15} />
          </button>
        </footer>
        <small className="simHelp13">
          {failed ? '片段不可用，已显示截图。' : ''}性能为示例数据，未采集本机。
        </small>
      </div>
    </Modal>
  )
}

function Review16({ r, g }) {
  const info = replayFocus16(r, g)
  const [channel, select] = useState(info.key)
  const [pin, seek] = useState(null)
  const point = r.points[pin]
  const options = ['fps', 'ms', 'maxMs', ...(profile13(g) === 'story' ? [] : ['ping']), 'gpu', 'gpuTemp']
  return (
    <>
      <Stats13 r={r} g={g} stats={info.stats} />
      <div className="graph16">
        <div className="channels16">
          <div>
            {options.map((k) => (
              <button key={k} aria-pressed={channel === k} onClick={() => select(k)}>
                {charts13[k][0]}
              </button>
            ))}
          </div>
          <span>{charts13[channel][1]}</span>
        </div>
        <Spark13 points={r.points} channel={channel} pin={pin} onPin={seek} />
        <div className="focus16">
          <button
            onClick={() => {
              select(info.key)
              seek(info.i)
            }}
          >
            <Activity size={15} />
            {clock13(r.points[info.i].t)}　{info.caption} {info.value} {info.unit}
            <ChevronRight size={14} />
          </button>
          <span>
            {point ? (
              <>
                {clock13(point.t)}　{point.fps} FPS　{point.ms} ms　GPU {point.gpu}%
              </>
            ) : (
              '移动到曲线上查看同一时刻的数据'
            )}
          </span>
        </div>
      </div>
    </>
  )
}
export function Recap13({ session: r }) {
  const { nav, open, close } = useApp(),
    g = games[r.game]
  if (template18(r.game) && r.match19)
    return (
      <Modal wide="recap13 recap16 result21">
        <div className="recapBody13">
          <MatchStory21 r={r} autoplay />
          {g.id === 'lol' && <RewardRow15 recap />}
          <PlayRecap18 r={r} servicesOnly />
          <details className="perf21">
            <summary>
              性能报告{' '}
              <span>
                平均 {r.fps} FPS　·　1% Low {r.low1} FPS
              </span>
              <ChevronRight size={16} />
            </summary>
            <p>
              示例回放 · {clock13(r.replaySeconds)}　{r.resolution} {r.quality}　·　非本机实测
            </p>
            <Review16 r={r} g={g} />
            <button onClick={() => open('file13', g.id)}>导入实测</button>
          </details>
          {(r.record || r.accelerated) && (
            <p className="flowResult16">
              {[r.record && '录屏演示已结束，未生成视频', r.accelerated && '加速演示已结束']
                .filter(Boolean)
                .join('　·　')}
            </p>
          )}
          {r.saved === false && <p role="alert">存储空间不足，未能保存本次记录。</p>}
          <footer className="foot21">
            <button onClick={close}>返回菜单</button>
            {r.saved !== false && <button onClick={() => nav('reports/' + r.uid)}>查看完整报告</button>}
            <button className="whiteCta again21" onClick={() => open('again21', { id: r.game, from: r.uid })}>
              <Play size={14} fill="currentColor" />
              再来一局
            </button>
          </footer>
        </div>
      </Modal>
    )
  return (
    <Modal wide="recap13 recap16">
      <header className="reportHead13" style={{ '--cover': 'url(' + g.hero + ')' }}>
        <div>
          <div className="eye13">退游报告　·　示例数据，非本机实测</div>
          <h2>{g.name}</h2>
          <p>
            本次体验 {clock13(r.seconds)}　·　{clock13(r.replaySeconds)} 演示回放　·　{r.resolution}{' '}
            {r.quality}
          </p>
        </div>
      </header>
      <div className="recapBody13">
        {g.id === 'lol' && <RewardRow15 recap />}
        <MilaRecap20 r={r} autoplay />
        <PostStats19 r={r} />
        <PlayRecap18 r={r} />
        <Review16 r={r} g={g} />
        {(r.record || r.accelerated) && (
          <p className="flowResult16">
            {[r.record && '录屏演示已结束，未生成视频', r.accelerated && '加速演示已结束']
              .filter(Boolean)
              .join('　·　')}
          </p>
        )}
        {r.saved === false && <p role="alert">存储空间不足，未能保存本次记录。</p>}
        <div className="foot13">
          <button onClick={close}>返回菜单</button>
          <button onClick={() => open('file13', g.id)}>导入实测</button>
          <button onClick={() => open('run', g.id)}>再玩一局</button>
          <button
            className="whiteCta"
            onClick={() => nav('reports/' + (r.saved === false ? 'demo-' + g.id : r.uid))}
          >
            {r.saved === false ? '查看报告示例' : '查看完整报告'} <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </Modal>
  )
}

export function File13({ id }) {
  const { journal, nav, close, open } = useApp()
  if (!games[id] || id === 'gta6')
    return (
      <Modal title="导入游戏报告" wide="picker13">
        <Picker13 onSelect={(k) => open('file13', k)} />
      </Modal>
    )
  return (
    <Import12
      key={id}
      g={games[id]}
      close={close}
      save={(x) => {
        if (journal.add(x)) nav('reports/' + x.uid)
      }}
    />
  )
}
function Picker13({ onSelect }) {
  const [q, filter] = useState('')
  return (
    <>
      <input
        type="search"
        aria-label="选择游戏"
        placeholder="搜索录制的游戏"
        value={q}
        onChange={(e) => filter(e.target.value)}
      />
      <div className="gamePicker13">
        {catalog
          .filter(
            (g) =>
              g.id !== 'gta6' &&
              [g.name, g.en, ...g.alias].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
          )
          .map((g) => (
            <button key={g.id} onClick={() => onSelect(g.id)}>
              <Icon id={g.id} />
              {g.name}
              <ChevronRight size={15} />
            </button>
          ))}
      </div>
    </>
  )
}
export function ReportEntry13({ game }) {
  const { journal, nav } = useApp()
  const last = journal.all.find((x) => !game || x.game === game)
  return (
    <button className="reportLink13" onClick={() => nav(last ? 'reports/' + last.uid : 'reports')}>
      <ChartNoAxesColumn size={21} />
      <span>
        <b>游戏报告</b>
        <small>
          {last
            ? games[last.game].name +
              ' · ' +
              (last.demo ? '模拟退游' : '个人导入') +
              ' · ' +
              stamp(last.endedAt)
            : '查看退游记录、帧率曲线与历史趋势'}
        </small>
      </span>
      <ChevronRight size={16} />
    </button>
  )
}
export function Performance13() {
  const { page, nav, open, journal } = useApp()
  const g = games[page.split('/')[1]] || games.delta
  const recent = journal.all.find((x) => x.game === g.id)
  return (
    <div className="page performance13">
      <div className="reportNav13">
        <button onClick={() => nav('game/' + g.id)}>
          <ChevronLeft size={15} />
          {g.name}
        </button>
        <button onClick={() => nav('monitor')}>
          <Monitor size={16} />
          本机监控
        </button>
      </div>
      <Bench12 key={g.id} g={g} />
      <div className="foot13">
        <button onClick={() => nav('reports')}>游戏报告</button>
        {recent && <button onClick={() => nav('reports/' + recent.uid)}>上次报告</button>}
        {g.id !== 'gta6' && <button onClick={() => nav('reports/demo-' + g.id)}>查看报告示例</button>}
        <button className="whiteCta" onClick={() => open('game', g.id)}>
          返回详情
        </button>
      </div>
    </div>
  )
}

function History13() {
  const { nav, journal, open } = useApp()
  const [filter, choose] = useState(''),
    [remove, confirm] = useState(null)
  const entries = journal.all.filter((r) => !filter || r.game === filter)
  return (
    <div className="page report13">
      <div className="reportNav13">
        <button onClick={() => nav('services')}>
          <ChevronLeft size={16} />
          服务中心
        </button>
        <button onClick={() => open('file13')}>
          <FileUp size={16} />
          导入实测
        </button>
      </div>
      <h1>游戏报告</h1>
      {journal.all.length > 0 && (
        <>
          <div className="chartTitle13">
            <h3>本次上机</h3>
            <select aria-label="筛选游戏" value={filter} onChange={(e) => choose(e.target.value)}>
              <option value="">全部游戏</option>
              {[...new Set(journal.all.map((x) => x.game))].map((k) => (
                <option key={k} value={k}>
                  {games[k].name}
                </option>
              ))}
            </select>
          </div>
          {entries.map((r) => (
            <div className="historyRow13" key={r.uid}>
              <button onClick={() => nav('reports/' + r.uid)}>
                <Icon id={r.game} size={42} />
                <span>
                  <b>{games[r.game].name}</b>
                  <small>
                    {r.demo ? '模拟退游' : '个人导入'} · {stamp(r.endedAt)} · {r.demo ? '体验 ' : ''}
                    {clock13(r.seconds)}
                  </small>
                </span>
                <span>{r.demo ? '演示回放' : r.resolution + ' · ' + r.quality}</span>
                <ChevronRight size={16} />
              </button>
              <button aria-label={'删除' + games[r.game].name + '报告'} onClick={() => confirm(r)}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          {remove && (
            <Modal title="删除这份游戏报告？" onClose={() => confirm(null)}>
              <p className="desc">
                {games[remove.game].name} · {stamp(remove.endedAt)}。原始采样文件会保留。
              </p>
              <div className="actions">
                <button onClick={() => confirm(null)}>取消</button>
                <button
                  className="primary"
                  onClick={() => {
                    journal.drop(remove.uid)
                    confirm(null)
                    choose('')
                  }}
                >
                  删除报告
                </button>
              </div>
            </Modal>
          )}
        </>
      )}
      <p className="note13">
        {journal.all.length
          ? '报告仅保存在本标签页。下机清除个人记录。'
          : '还没有个人记录。导入 PresentMon 的逐帧 CSV，或从游戏详情模拟启动、退出游戏。'}
      </p>
      <h3>报告示例</h3>
      <p className="note13">选择一款游戏查看模拟曲线。示例数据不会写入个人实测。</p>
      <div className="example13">
        {scenes13.map((id) => (
          <button key={id} onClick={() => nav('reports/demo-' + id)}>
            <img src={games[id].hero} alt="" />
            <span>
              <b>{games[id].name}</b>
              <small>
                {
                  { fps: '帧率稳定性', moba: '网络与帧率', story: '画质与负载', party: '合作体验' }[
                    profile13(games[id])
                  ]
                }
              </small>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
function Details13({ r }) {
  const channels = [
    ['记录来源', r.demo ? '模拟回放' : r.process],
    ['分辨率', r.resolution],
    ['画质', r.quality],
    ['场景', r.scene],
    ['平均帧率', r.fps + ' FPS'],
    ['1% Low', r.low1 + ' FPS'],
    ['有效帧数', r.frames.toLocaleString()],
    ['有效时长', sec(length13(r))],
    ...(r.demo
      ? [
          ['GPU 峰值负载', Math.max(...r.points.map((p) => p.gpu)) + '%'],
          ['GPU 最高温度', Math.max(...r.points.map((p) => p.gpuTemp)) + ' °C'],
        ]
      : [
          ['统计字段', r.metric],
          ['忽略的行数', r.skipped],
        ]),
  ]
  return (
    <>
      <dl className="facts13">
        {channels.map(([label, v]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="note13">
        1% Low 按最慢 1% 帧的平均间隔换算。
        {r.demo
          ? '此回放仅演示报告功能，未测量本机。'
          : '场景与画质由导入者确认。帧时间文件不含经核验的网络与温度读数。'}
      </p>
    </>
  )
}
function Trends13({ r }) {
  const { journal, nav } = useApp()
  const runs = relevant13(journal.all, r)
  const [metric, set] = useState('fps')
  if (r.sample) return null
  return (
    <details className="trends13">
      <summary>
        历史趋势　
        <small>
          同场景 · {r.resolution} · {r.quality} · {runs.length} 份{r.demo ? '演示' : ''}
        </small>
      </summary>
      {runs.length < 2 ? (
        <p className="note13">
          同一游戏、场景、分辨率和画质下再有一份同来源报告，即可比较。
          {r.demo ? '演示记录单独统计。' : '导入文件的游戏进程和统计字段也要一致。'}
        </p>
      ) : (
        <>
          <div className="segment12">
            {['fps', 'low1'].map((k) => (
              <button key={k} aria-pressed={metric === k} onClick={() => set(k)}>
                {k === 'fps' ? '平均帧率' : '1% Low'}
              </button>
            ))}
          </div>
          {runs.slice(-8).map((x) => (
            <button key={x.uid} onClick={() => nav('reports/' + x.uid)} className="trendRow13">
              <span>{stamp(x.endedAt)}</span>
              <i style={{ width: (x[metric] / Math.max(...runs.map((v) => v[metric]))) * 100 + '%' }} />
              <b>{x[metric]} FPS</b>
            </button>
          ))}
          <p className="note13">最近 8 份同条件记录。版本、驱动和机位可能不同。</p>
        </>
      )}
    </details>
  )
}
function Full13({ r }) {
  const { nav, open, pref, journal } = useApp()
  const latest = template18(r.game) && r.inPlay && r.uid === journal.plays.find((x) => x.game === r.game)?.uid
  const g = games[r.game],
    kind = profile13(g)
  const [target, choose] = useState(() => reportTarget13(r, pref.display8?.[r.game], kind))
  const [tab, show] = useState(0),
    [pin, seek] = useState(null)
  const [channel, set] = useState(() =>
    Number.isFinite(r.points?.[0]?.[focus13[kind]]) ? focus13[kind] : 'fps',
  )
  const focus = (t) => {
    const idx = r.points.findIndex((p) => p.end > t + 0.0000001)
    seek(idx < 0 ? r.points.length - 1 : idx)
    set('maxMs')
    show(2)
  }
  return (
    <div className="page report13">
      <div className="reportNav13">
        <button onClick={() => nav('reports')}>
          <ChevronLeft size={16} />
          全部报告
        </button>
        <button onClick={() => nav('game/' + r.game)}>
          游戏详情 <ChevronRight size={16} />
        </button>
      </div>
      <Banner13 g={g} r={r}>
        <button onClick={() => open('file13', g.id)}>
          <FileUp size={15} />
          导入实测
        </button>
      </Banner13>
      <div className="tabs13">
        {['游戏概览', '性能报告', '性能曲线', '事件记录'].map((s, i) => (
          <button key={s} aria-pressed={tab === i} onClick={() => show(i)}>
            {s}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          {template18(r.game) && r.match19 && r.inPlay ? (
            <>
              <MatchStory21 r={r} />
              <PlayRecap18 r={r} servicesOnly />
            </>
          ) : (
            <>
              <MilaRecap20 r={r} />
              <PostStats19 r={r} />
              {r.inPlay && <PlayRecap18 r={r} />}
            </>
          )}
          <Stats13 r={r} g={g} />
          {kind === 'party' ? (
            <div className="party13">
              <img src={g.shots[0] || g.hero} alt="" />
              <div>
                <h3>{r.scene}</h3>
                <p>
                  {r.demo
                    ? '模拟合作体验。组队记录和游戏成就以实际账号为准。'
                    : '本次文件仅包含性能记录，没有组队或存档信息。'}
                </p>
                <button onClick={() => open('playTogether', g.id)}>
                  邀请队友 <ChevronRight size={14} />
                </button>
              </div>
            </div>
          ) : (
            <Chart13 {...{ r, channel, pin, setPin: seek, select: set }} compact />
          )}
          {kind === 'moba' && (
            <p className="note13">对局事件未接入，未标记团战。{!r.demo && '本文件不含游戏延迟。'}</p>
          )}
          {kind === 'story' && (
            <p className="note13">渲染比例、光追与插帧设置未记录。只对照已确认的画质和分辨率。</p>
          )}
        </>
      )}
      {tab === 1 && <Details13 r={r} />}
      {tab === 2 && (
        <>
          <Chart13 {...{ r, channel, pin, setPin: seek, select: set, target, choose }} />
          <p className="note13">{origin13(r)}。各点按有效帧时间分段，最长帧保留区间峰值。</p>
        </>
      )}
      {tab === 3 && (
        <div className="events13">
          <h3>{r.slowFrames == null ? '事件记录' : '慢帧 · ' + r.slowFrames + ' 帧'}</h3>
          <p className="note13">
            {r.points?.length
              ? '最多列出 12 个最慢帧，按时间排序。单帧时长达到 50 ms 记为慢帧，不能据此判断卡顿原因。'
              : '早期汇总没有记录逐帧事件。'}
          </p>
          {r.slowFrames === 0 && <p>这段采样未发现超过阈值的慢帧。</p>}
          {r.slowEvents?.map((x) => (
            <button key={x.frame} onClick={() => focus(x.t)}>
              <b>{sec(x.t)}</b>
              <span>第 {x.frame} 帧</span>
              <strong>{Number(x.ms.toFixed(2))} ms</strong>
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
      )}
      <Trends13 r={r} />
      <div className="foot13">
        <button onClick={() => nav('monitor')}>本机监控</button>
        <button onClick={() => nav('performance/' + r.game)}>配置与性能</button>
        <button
          className="whiteCta"
          onClick={() => (latest ? open('again21', { id: r.game, from: r.uid }) : open('run', g.id))}
        >
          <Play size={14} fill="currentColor" />
          {latest ? '再来一局' : '再玩一局'}
        </button>
      </div>
    </div>
  )
}
export function Reports13() {
  const { page, journal, nav } = useApp()
  const id = page.split('/')[1]
  const preview = id?.startsWith('demo-') && id.slice(5)
  const sample = useMemo(
    () =>
      preview && preview !== 'gta6' && Object.hasOwn(games, preview)
        ? { ...demoReport(games[preview], 0, 0), sample: true, uid: id }
        : null,
    [id],
  )
  const r = sample || journal.all.find((s) => s.uid === id)
  if (!id) return <History13 />
  if (!r)
    return (
      <div className="page report13">
        <h2>未找到这份报告</h2>
        <button className="secondary" onClick={() => nav('reports')}>
          返回报告列表
        </button>
      </div>
    )
  return <Full13 r={r} />
}
