import { retry21 } from './afterMatch21.js'
import { Leave19 } from './Leave19'
import React, { useEffect, useRef, useState } from 'react'
import {
  Activity,
  ChartNoAxesCombined,
  GripHorizontal,
  RotateCcw,
  ArrowLeft,
  AudioLines,
  Bell,
  Bookmark,
  Check,
  ChevronRight,
  Copy,
  Crosshair,
  Gamepad2,
  Headphones,
  Layers2,
  Medal,
  Mic,
  Pause,
  Pin,
  Play,
  Send,
  Timer,
  Trophy,
  X,
} from 'lucide-react'
import { Modal, useApp } from './base'
import { clock13, charts13 } from './reportData13'
import { coreFilms } from './coreFilms'
import {
  round18,
  resultChoices21,
  matchAction18,
  challenge18,
  intent18,
  metricFor18,
  shortcut18,
  shortcutName18,
} from './round18'
import { rank18 } from './rank18.js'
import { RankView18 } from './Rank18.jsx'
import { Sight, sights } from './Guides16'
import { defaults17 } from './GameSettings17'
import { Challenge18, activityPosition18 } from './Events17'
import { products, listings } from './providerData'
import { nextSlot18 } from './servicePicks18'
import { skinSets } from './skinSets10'
import { CompactStats19 } from './Stats19.jsx'
import { usePanelPosition19 } from './panelDrag19.jsx'
import { Kook19, KookCompact19, useKook19 } from './Kook19.jsx'
import './play18.css'
import './round21.css'

// Publisher clips demonstrate the setting only. Scores are a separate local scenario.
const videoSources = {
  val: 'https://cmsassets.rgpub.io/sanity/files/dsfx7636/game_data/4cbc968f05713579aae9464c5a16dc3f6863f943.mp4?accountingTag=VAL',
  lol: coreFilms.lol.url,
}
function Backdrop18({ g, still }) {
  const ref = useRef(null)
  const [mode, change] = useState('poster')
  useEffect(() => {
    const v = ref.current
    if (still) {
      v.pause()
      return
    }
    let active = true
    v.play().catch((e) => {
      if (active && e.name !== 'AbortError') change('fallback')
    })
    return () => {
      active = false
    }
  }, [still])
  return (
    <div className="matchView18">
      <img src={g.shots[0]} alt={g.name + ' 对局画面'} />
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="metadata"
        src={videoSources[g.id]}
        onPlaying={() => change('playing')}
        onError={() => change('fallback')}
        className={mode === 'playing' ? 'shown' : ''}
      />
      {mode === 'fallback' && <small>对局截图</small>}
    </div>
  )
}

function FrameChart({ points, at, metric }) {
  const start = Math.max(0, at - 29)
  const vals = points.slice(start, at + 1).map((p) => p[metric])
  if (vals.length === 1) vals.push(vals[0])
  const min = Math.min(...vals),
    max = Math.max(...vals)
  const span = Math.max(1, max - min, max * 0.14)
  const d = vals
    .map(
      (v, j) =>
        (j ? 'L' : 'M') + (j * 290) / (vals.length - 1) + ' ' + (41 - ((v - (max + min) / 2) / span) * 67),
    )
    .join(' ')
  return (
    <svg
      className="frameGraph18 osdGraph16"
      viewBox="-3 0 296 84"
      role="img"
      aria-label={charts13[metric][0] + '走势'}
    >
      <defs>
        <linearGradient id="graph18" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".3" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
        </linearGradient>
      </defs>
      <path d="M0 8 H290 M0 41 H290 M0 74 H290" stroke="#fff2" fill="none" strokeDasharray="3 4" />
      <path d={d + ' V84 H0Z'} fill="url(#graph18)" />
      <path d={d} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="none" />
      <circle cx="290" cy={41 - ((vals.at(-1) - (max + min) / 2) / span) * 67} r="3" fill="currentColor" />
    </svg>
  )
}
function Performance18({ sample, at, still, metric, choose, tracked, track }) {
  const p = sample.points[at]
  return (
    <div className="perfPlay18" style={{ '--graph': charts13[metric][2] }}>
      <div className="chartBox18">
        <div>
          <span>{charts13[metric][0]}</span>
          <small>
            {clock13(p.t)} / 07:00　{still ? '已暂停' : '模拟回放 8×'}
          </small>
        </div>
        <strong>
          {p[metric]} <small>{charts13[metric][1]}</small>
        </strong>
        <FrameChart points={sample.points} at={at} metric={metric} />
      </div>
      <div className="perfSelector18 osdNumbers16">
        {['fps', 'ping', 'ms', 'maxMs', 'gpu', 'gpuTemp', 'cpu', 'cpuTemp'].map((k) => (
          <button
            key={k}
            onClick={() => choose(k)}
            aria-pressed={metric === k}
            aria-label={'查看' + charts13[k][0]}
          >
            <span>{charts13[k][0]}</span>
            <b>
              {p[k]} <small>{charts13[k][1]}</small>
            </b>
          </button>
        ))}
      </div>
      <button
        className="track18"
        aria-pressed={tracked === metric}
        onClick={() => track(tracked === metric ? null : metric)}
      >
        <Pin size={15} />
        {tracked === metric ? '取消固定' : '收起后显示'}
        {charts13[metric][0]}
      </button>
      <p className="notePlay18">使用模拟样本，未读取本机硬件。</p>
    </div>
  )
}
function Reticle18({ sight, select }) {
  const { update, pref, toast } = useApp()
  const [fallback, show] = useState(false)
  const current = sights[sight ?? 0]
  function save() {
    const { display, ...flags } = defaults17(pref, 'val')
    const item = { ...flags, crosshair: current.code, name: '启动 无畏契约' }
    update({
      games17: { ...pref.games17, val: item },
      display8: { ...pref.display8, val: display },
      ...(pref.plan?.game === 'val' ? { plan: item } : {}),
    })
    select(sight ?? 0)
    toast('已保存到「我的 · 无畏契约」')
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(current.code)
      toast('准星代码已复制')
    } catch {
      show(true)
    }
  }
  return (
    <>
      <div className="range18" style={{ backgroundImage: 'url(/art/core/val-1.jpg)' }}>
        <Sight data={current} size={40} />
        <span>放大预览</span>
      </div>
      <div className="sights18">
        {sights.map((s, i) => (
          <button key={s.name} aria-pressed={i === sight} onClick={() => select(i)}>
            <Sight data={s} />
            {s.name}
          </button>
        ))}
      </div>
      <div className="heads18">
        <b>{current.desc}</b>
        <button className="muted18" onClick={() => select(null)} disabled={sight === null}>
          关闭画面准星
        </button>
      </div>
      <div className="actionsPlay18">
        <button onClick={copy}>
          <Copy size={15} />
          复制代码
        </button>
        <button onClick={save}>
          <Bookmark size={15} />
          保存准星
        </button>
      </div>
      {fallback && (
        <input
          className="manual18"
          readOnly
          value={current.code}
          onFocus={(e) => e.target.select()}
          aria-label="手动复制准星代码"
        />
      )}
      <p className="notePlay18">点击样式可试用。保存后，下次模拟启动会恢复准星。正式游戏内仍需手动导入。</p>
    </>
  )
}

function Countdown18({ timer, change, remain, elapsed, mins, setMinutes }) {
  const start = (seconds) => change({ end: elapsed + seconds, duration: seconds })
  return (
    <>
      <div className="time18">
        <Timer size={26} />
        <b>{timer ? clock13(remain) : clock13(mins * 60)}</b>
        <span>{timer ? (remain ? '提醒倒计时' : '时间到了') : '自定义提醒'}</span>
      </div>
      <div className="sights18">
        {[1, 3, 5, 10].map((n) => (
          <button key={n} onClick={() => setMinutes(n)} aria-pressed={mins === n}>
            {n} 分钟
          </button>
        ))}
      </div>
      <div className="actionsPlay18">
        {timer && <button onClick={() => change(null)}>取消提醒</button>}
        <button onClick={() => start(mins * 60)}>
          <Bell size={16} />
          {timer ? '重新计时' : '开始计时'}
        </button>
      </div>
      <p className="notePlay18">提醒会留在游戏画面上。由你手动计时，不会读取游戏内的技能或地图信息。</p>
      <button className="demoClock18" onClick={() => start(5)}>
        用 5 秒试一下提醒
      </button>
    </>
  )
}
function partyItems(id, pref) {
  const result = []
  for (const kind of ['play', 'rent']) {
    if (pref.pausedServices?.[kind]) continue
    const rows = listings[kind].filter((i) => i.game === id && nextSlot18(i, pref.partnerOrders || []))
    const main = rows.find(
      (i) => i.id === (kind === 'play' ? (id === 'lol' ? 'p1' : 'p2') : id === 'lol' ? 'r0' : 'r14'),
    )
    result.push(...[main, ...rows.filter((i) => i !== main)].filter(Boolean).slice(0, 2))
  }
  return result
}
function productArt(i) {
  if (i.kind === 'play') return '/hosts/' + i.id.slice(1) + '.jpg'
  return skinSets[i.id]?.art[0] || '/art/perks/' + ({ r0: 0, r7: 7, r12: 9, r19: 6 }[i.id] ?? 0) + '.jpg'
}
function ServicesPlay18({ id, later, remember }) {
  const { pref } = useApp()
  const items = partyItems(id, pref)
  return (
    <>
      <p className="notePlay18">先存到赛后，结束对局再看详情。不会下单或扣费。</p>
      {['play', 'rent'].map((k) => (
        <div key={k} className="party18">
          <h4>
            {k === 'play' ? <Headphones size={16} /> : <Gamepad2 size={16} />}
            {k === 'play' ? '下局找陪玩' : '租号试外观'}
          </h4>
          {items
            .filter((i) => i.kind === k)
            .map((i) => {
              const saved = later.includes(i.id)
              return (
                <div className="partyRow18" key={i.id}>
                  <img className={skinSets[i.id] ? 'weapon18' : ''} src={productArt(i)} alt="" />
                  <div>
                    <b>{i.name}</b>
                    <small>
                      ¥{i.price}/小时 · {k === 'play' ? i.type : (i.minimum || 1) + ' 小时起'}
                    </small>
                  </div>
                  <button
                    aria-pressed={saved}
                    onClick={() => remember(saved ? later.filter((x) => x !== i.id) : [...later, i.id])}
                  >
                    {saved ? <Check size={13} /> : <Bookmark size={13} />}
                    {saved ? '已留存' : '赛后看'}
                  </button>
                </div>
              )
            })}
          {!items.some((i) => i.kind === k) && <p className="notePlay18">当前暂无可用服务</p>}
        </div>
      ))}
      <p className="notePlay18">第三方服务演示 · 这里显示原价，优惠以服务页为准。</p>
    </>
  )
}
function Voice18({ id, go }) {
  const [txt, edit] = useState(''),
    [error, set] = useState('')
  const run = (text) => {
    const result = intent18(text, id)
    if (result) go(result, text)
    else set('试试下方指令，或直接点对应工具。')
  }
  return (
    <>
      <div className="time18">
        <AudioLines size={30} />
        <h3>语音指令预演</h3>
        <span>选择一句话或打字试试，不会开启麦克风。</span>
      </div>
      <form
        className="type18"
        onSubmit={(e) => {
          e.preventDefault()
          run(txt)
        }}
      >
        <input
          value={txt}
          onChange={(e) => {
            edit(e.target.value)
            set('')
          }}
          placeholder="想在这局做什么？"
          aria-label="输入指令"
          maxLength={60}
        />
        <button aria-label="执行指令">
          <Send size={17} />
        </button>
      </form>
      {error && <p role="status">{error}</p>}
      {[
        '查一下近期战绩',
        '打开 KOOK 语音',
        '看看我的排名',
        '这局有什么活动？',
        id === 'lol' ? '打开提醒计时' : '帮我换准星',
        '显示显卡温度和帧率',
        '下局找个陪练',
      ].map((t) => (
        <button className="command18" key={t} onClick={() => run(t)}>
          {t}
          <ChevronRight size={15} />
        </button>
      ))}
    </>
  )
}

function ChallengeLive18({ id, event, eventStatus, match, step, advance, pinned, pin, go, detail }) {
  const { billing17 } = useApp()
  const c = challenge18(event, match)
  if (!c) return <p className="notePlay18">{eventStatus}</p>
  const pos = event.rows.find((r) => r.me)?.rank
  const choices = resultChoices21(id, event)
  return (
    <>
      <div
        className={'objective18 ' + id}
        style={{ '--poster': id === 'val' ? 'url(/art/val.jpg)' : 'url(/art/core/lol-hero.jpg)' }}
      >
        <button className="objMain18" onClick={() => go(detail ? 'home' : 'event')}>
          <span>
            <Trophy size={14} /> {activityPosition18(billing17?.member, event) || '本店活动'}{' '}
            <ChevronRight size={14} />
          </span>
          <strong>{c.name}</strong>
          <b>{c.reward}</b>
        </button>
        <button
          className="smallPlay18"
          title="收起后仍显示进度"
          aria-label="固定挑战进度"
          aria-pressed={pinned}
          onClick={() => pin(!pinned)}
        >
          <Pin size={15} />
        </button>
      </div>
      <div className="objLine18">
        <div className="heads18">
          <b>{c.status}</b>
          <span>{c.hint}</span>
        </div>
        <progress value={c.ratio} max={1} aria-label="本局活动进度" />
        <div className="heads18">
          <span>
            {match.kills} 击杀 · {match.deaths} 死亡
          </span>
          <button className="muted18" onClick={() => advance(c.met ? 0 : 3)}>
            {c.met ? '还原战绩' : step === 'near' && id === 'val' ? '演示最后一杀' : matchAction18(event)}
          </button>
        </div>
        {choices.length > 0 && (
          <div className="resultChoices21" role="group" aria-label="切换本局演示战绩">
            <span>切换样例</span>
            <div>
              {choices.map((row) => (
                <button key={row.step} aria-pressed={step === row.step} onClick={() => advance(row.step)}>
                  {row.penta ? '五杀' : row.kills + ' 杀'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {detail && (
        <>
          <h4>活动榜　{pos ? '第 ' + pos + ' 名' : ''}</h4>
          {event.board ? (
            event.rows.length ? (
              event.rows.map((row) => (
                <div className={'boardLine18 ' + (row.me ? 'isMe' : '')} key={row.rank}>
                  <span>
                    #{row.rank}　{row.label}
                  </span>
                  <b>
                    {event.rule === 'penta'
                      ? '五杀'
                      : event.rule === 'kills'
                        ? row.score + ' 击杀'
                        : row.score + ' K/D'}
                  </b>
                </div>
              ))
            ) : (
              <p className="notePlay18">还没有人上榜。试试用本局成绩冲榜。</p>
            )
          ) : (
            <p className="notePlay18">本期不设公开榜单。</p>
          )}
          <p className="notePlay18">
            剩余 {event.remaining} / {event.limit} 份。
            {event.rule === 'penta' ? '按首次五杀提交时间排序。' : '每人仅记单局最佳。'}
            每个会员限领一次。退游后确认提交演示战绩，网费仅供体验。
          </p>
        </>
      )}
    </>
  )
}

export function InPlay18({ g, sample, elapsed, still, hold, record, accelerated, finish, startEvent, from }) {
  const id = g.id,
    val = id === 'val',
    rank = rank18(id)
  const { events17: state, billing17, pref, journal } = useApp()
  const event =
    startEvent && state.events.find((e) => e.id === startEvent.id && e.version === startEvent.version)
  const retry = retry21(id, from, journal.plays, event)
  const eventStatus = state.offline
    ? '活动连接中断，正在重试'
    : state.loading
      ? '正在读取门店活动'
      : startEvent
        ? '本局开始后活动已变更，本局不计入新活动。'
        : '本局开始时暂无门店挑战。'
  const [metric, choose] = useState(val ? 'fps' : 'ping')
  const [tracked, track] = useState(null)
  const [panel, show] = useState(null)
  const [at, move] = useState(0)
  const [sight, select] = useState(() => {
    if (!val) return null
    const code = defaults17(pref, id).crosshair
    const index = sights.findIndex((item) => item.code === code)
    return index < 0 ? null : index
  })
  const [mins, setMinutes] = useState(3)
  const [timer, change] = useState(null)
  const [later, remember] = useState([])
  const [pinned, pin] = useState(() => !!retry && !event.earned && event.remaining > 0)
  const [step, advance] = useState(0)
  const [tiny, shrink] = useState(false)
  const dock = usePanelPosition19(!!panel)
  const session = useKook19()
  const panelRef = useRef(null),
    launcher = useRef(null)
  const p = sample.points[at],
    match = round18(id, step, startEvent)
  const remain = timer ? Math.max(0, timer.end - elapsed) : 0
  const tabs = [
    ['home', Layers2, '本局'],
    ['stats', ChartNoAxesCombined, '战绩'],
    ['perf', Activity, '性能'],
    ['tool', val ? Crosshair : Timer, val ? '准星' : '计时'],
    ['kook', Headphones, 'KOOK'],
    ['services', Gamepad2, '服务'],
  ]
  function go(page, text) {
    if (page === 'perf' && text) choose(metricFor18(text))
    show(page === 'close' ? null : page)
  }
  function end() {
    finish({
      match,
      later,
      challenge: startEvent ? { id: startEvent.id, version: startEvent.version, ...match } : null,
    })
  }
  useEffect(() => {
    if (still) return
    const t = setInterval(() => {
      if (!document.hidden) move((n) => (n + 1) % sample.points.length)
    }, 375)
    return () => clearInterval(t)
  }, [still, sample])
  useEffect(() => {
    const listen = (e) => {
      if (e.isComposing || document.querySelector('dialog.leave19[open]')) return
      if (shortcut18(e)) {
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) show((v) => (v ? null : 'home'))
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        show(null)
      }
    }
    window.addEventListener('keydown', listen, true)
    return () => window.removeEventListener('keydown', listen, true)
  }, [])
  useEffect(() => {
    if (panel) {
      panelRef.current.scrollTop = 0
      panelRef.current.focus({ preventScroll: true })
    } else launcher.current?.focus({ preventScroll: true })
  }, [panel])
  return (
    <Modal wide="scene18" onClose={() => show(null)}>
      <Leave19 end={end} />
      <div className={'gameShell18 ' + (panel ? 'opened' : '')} data-game={id}>
        <Backdrop18 g={g} still={still} />
        {val && sight !== null && (
          <div className="crossCenter18">
            <Sight data={sights[sight]} size={18} />
          </div>
        )}
        {!panel && (
          <div className={'bubbleArea18 ' + (tiny ? 'tiny' : '')}>
            <div className="short18">
              <button
                className="bubble18"
                ref={launcher}
                onClick={() => go('home')}
                title={'打开局内助手 · ' + shortcutName18()}
                aria-label="打开局内助手"
              >
                <img src="/mark.svg" alt="" />
                {!tiny && (
                  <>
                    <span>
                      {p.fps} <small>FPS</small>
                    </span>
                    <span>
                      {p.ping} <small>ms</small>
                    </span>
                    <kbd className="mk18">{shortcutName18()}</kbd>
                  </>
                )}
              </button>
              <button
                className="shrink18"
                aria-label={tiny ? '展开气泡' : '缩小气泡'}
                onClick={() => shrink(!tiny)}
              >
                <ChevronRight size={14} />
              </button>
            </div>
            {session.room.joined && <KookCompact19 session={session} open={() => go('kook')} />}
            {tracked && (
              <button
                className="pill18"
                onClick={() => {
                  choose(tracked)
                  go('perf')
                }}
              >
                <Activity size={14} /> {charts13[tracked][0]}　{p[tracked]} {charts13[tracked][1]}
              </button>
            )}
            {pinned && event && (
              <button className="pill18" onClick={() => go('event')}>
                <Trophy size={14} /> {challenge18(event, match).status}{' '}
                {activityPosition18(billing17?.member, event)}
              </button>
            )}
            {timer && (
              <button className="pill18" onClick={() => go('tool')}>
                <Bell size={14} /> {remain ? clock13(remain) : '时间到了'}
              </button>
            )}
          </div>
        )}
        {!panel && (
          <div className="sceneBottom18">
            <div className="demoBar18">
              <button
                className="smallPlay18"
                onClick={() => hold(!still)}
                aria-label={still ? '继续回放' : '暂停回放'}
              >
                {still ? <Play size={16} /> : <Pause size={16} />}
              </button>
              <div>
                <b>
                  {g.name}　{clock13(elapsed)}
                </b>
                <small>
                  模拟对局 · 性能为示例{record ? ' · 录屏演示中' : ''}
                  {accelerated ? ' · 加速中 · 演示' : ''}
                </small>
              </div>
            </div>
            <button className="quit18" onClick={end}>
              退出游戏 <ChevronRight size={15} />
            </button>
          </div>
        )}
        {panel && <div className="shade18" onClick={() => go(null)} aria-hidden="true" />}
        {panel && (
          <div
            className="panel18"
            role="region"
            aria-label="局内助手"
            data-moving={dock.moving}
            style={dock.style}
          >
            <div className="panelTop18" {...dock.handle}>
              <GripHorizontal className="grip19" aria-hidden="true" size={18} />
              <img src="/mark.svg" alt="migu" draggable={false} />
              <b>局内助手</b>
              <span>{g.name} · 演示</span>
              {dock.moved && (
                <button
                  className="restore19"
                  onClick={dock.reset}
                  title="复位位置"
                  aria-label="复位局内助手位置"
                >
                  <RotateCcw size={15} />
                </button>
              )}
              <button
                className="backGame18"
                onClick={() => go(null)}
                aria-label="返回游戏"
                title="收起 · Esc"
              >
                <kbd>{shortcutName18()}</kbd>
                <X size={17} />
              </button>
            </div>
            <div className="trayTabs18">
              {tabs.map(([key, I, label]) => (
                <button
                  key={key}
                  aria-label={key === 'kook' ? 'KOOK 语音' : label}
                  onClick={() => go(key)}
                  aria-pressed={panel === key || (key === 'home' && ['event', 'rank'].includes(panel))}
                >
                  <I size={16} />
                  {label}
                  {key === 'services' && later.length > 0 ? <i /> : null}
                  {key === 'kook' && session.room.joined && <i className="live19" />}
                </button>
              ))}
            </div>
            <div className="trayBody18" ref={panelRef} tabIndex={-1}>
              {panel === 'home' && (
                <>
                  <button className="metrics18" onClick={() => go('perf')} aria-label="展开性能明细">
                    <span>
                      <small>帧率</small>
                      <strong>{p.fps}</strong> FPS
                    </span>
                    <span>
                      <small>延迟</small>
                      <strong>{p.ping}</strong> ms
                    </span>
                    <span>
                      <small>显卡温度</small>
                      <strong>{p.gpuTemp}</strong> °C
                    </span>
                    <ChevronRight size={15} />
                  </button>
                  <ChallengeLive18 {...{ id, event, eventStatus, match, step, advance, pinned, pin, go }} />
                  {retry ? (
                    <button className="standing18 retry21" onClick={() => go('event')}>
                      <span className="medal18">{retry.rank ? '#' + retry.rank : <Trophy size={21} />}</span>
                      <span>
                        <b>
                          {retry.previous}
                          <i>{event.board ? '本店活动榜' : '本店活动'}</i>
                        </b>
                        <small>{retry.goal}</small>
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  ) : (
                    <button className="standing18" onClick={() => go('rank')}>
                      <span className="medal18">#{rank.rank}</span>
                      <span>
                        <b>
                          本店竞技榜 <i>近 7 天 · 演示</i>
                        </b>
                        <small>
                          领先第 {rank.follower.rank} 名 {rank.lead.toFixed(1)} {rank.gapUnit} · {rank.metric}
                        </small>
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  )}
                </>
              )}
              {['event', 'rank', 'voice'].includes(panel) && (
                <button className="toStage18" onClick={() => go('home')}>
                  <ArrowLeft size={15} />
                  返回本局
                </button>
              )}
              {panel === 'rank' && <RankView18 id={id} />}
              {panel === 'stats' && <CompactStats19 id={id} match={match} />}
              {panel === 'kook' && <Kook19 id={id} session={session} />}
              {panel === 'event' && (
                <ChallengeLive18
                  {...{ id, event, eventStatus, match, step, advance, pinned, pin, go, detail: true }}
                />
              )}
              {panel === 'perf' && (
                <Performance18 {...{ sample, at, still, metric, choose, tracked, track }} />
              )}
              {panel === 'tool' &&
                (val ? (
                  <Reticle18 {...{ sight, select }} />
                ) : (
                  <Countdown18 {...{ timer, change, remain, elapsed, mins, setMinutes }} />
                ))}
              {panel === 'services' && <ServicesPlay18 {...{ id, later, remember }} />}
              {panel === 'voice' && <Voice18 {...{ id, go }} />}
            </div>
            <div className="trayFoot18">
              <button onClick={() => go('voice')} aria-label="语音指令预演">
                <Mic size={16} />
                指令预演
              </button>
              <button
                className="clockPlay18"
                onClick={() => hold(!still)}
                aria-label={still ? '继续回放' : '暂停回放'}
              >
                {still ? <Play size={13} /> : <Pause size={13} />}
                {clock13(elapsed)}
              </button>
              <button onClick={end}>
                退出游戏
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

export function PlayRecap18({ r, servicesOnly = false }) {
  const { events17, pref, nav } = useApp()
  const [visible, toggle] = useState(false)
  const saved = r.inPlay
  const rank = servicesOnly ? null : rank18(r.game)
  if (!saved) return null
  const receipt = servicesOnly ? null : saved.challenge
  const event = receipt && events17.events.find((e) => e.id === receipt.id)
  const progress = challenge18(event, receipt)
  const valid = event && event.game === r.game && event.version === receipt.version
  // A player can have many reports in one event. Only the credited match earned this award.
  const award =
    receipt && events17.awards.find((a) => a.event === receipt.id && a.game === r.game && a.id === r.uid)
  const credited = award && '本局 ¥' + award.cents / 100 + ' 模拟网费已到账'
  const result = progress?.met ? '本局达标' : '本局未达标'
  const picked = (saved.later || []).map((k) => products[k]).filter(Boolean)
  if (servicesOnly && !picked.length) return null
  return (
    <div className="playRecap18">
      {valid ? (
        <button className="submit18" onClick={() => toggle(true)}>
          <Trophy size={21} />
          <span>
            <b>
              {progress.name} · {progress.status}
            </b>
            <small>
              {credited ||
                (event.earned
                  ? result + ' · 本期已领取，不重复发放'
                  : !event.remaining
                    ? result + ' · 活动名额已满'
                    : progress.met
                      ? '确认后可领 ¥' + event.cents / 100 + ' 模拟网费'
                      : '本局未达标 · 查看活动')}
            </small>
          </span>
          <b>{event.earned && event.rule === 'penta' ? '查看活动' : '核对战绩'}</b>
          <ChevronRight size={16} />
        </button>
      ) : credited ? (
        <p className="notePlay18">{credited}</p>
      ) : receipt ? (
        <p className="notePlay18">
          {events17.loading
            ? '正在核对本店活动…'
            : '本店活动已结束、规则变更或暂时无法读取，本局不自动发放奖励。'}
        </p>
      ) : null}
      {visible && (
        <Challenge18
          id={receipt.id}
          close={() => toggle(false)}
          initialMatch={{ ...receipt, match: r.uid }}
        />
      )}
      {picked.length > 0 && (
        <>
          <h4>你留到赛后看的服务</h4>
          {picked.map((i) => {
            const ok = !pref.pausedServices?.[i.kind] && nextSlot18(i, pref.partnerOrders || [])
            return (
              <button
                disabled={!ok}
                className="held18"
                key={i.id}
                onClick={() => nav('mall/' + i.kind + '/' + i.game + '/' + i.id)}
              >
                <img src={productArt(i)} alt="" />
                <span>
                  {i.name} · {i.kind === 'play' ? '陪玩' : '租号'}
                </span>
                <small>{ok ? '查看详情' : '暂不可用'}</small>
                <ChevronRight size={15} />
              </button>
            )
          })}
        </>
      )}
      {rank && (
        <small className="scoreNote18">
          <Medal size={15} /> 本店竞技榜第 {rank.rank} 名 · 近 7 天演示，模拟对局不计入排名
        </small>
      )}
    </div>
  )
}
