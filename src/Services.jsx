import { StatsService19, QuickStats19 } from './Stats19'
import { Desk9 } from './Desk9'
import { MonitorEntry13 } from './Monitor13'

import { DeviceCheck } from './Market'
import { PartnerMall } from './PartnerMall'
import { ServiceNav17 } from './ServiceNav17'
import React, { useState, useEffect, useRef } from 'react'
import { useApp, Modal } from './base'
import { games } from './data'
import {
  ChevronRight,
  ArrowUpRight,
  Headphones,
  Gamepad2,
  Timer as Clock,
  SlidersHorizontal,
  Trophy,
  AudioLines,
} from 'lucide-react'

export function Service({ icon: Symbol, label, desc, run, link, tone = 'blue' }) {
  const Tag = link ? 'a' : 'button'
  return (
    <Tag
      className={'service tone-' + tone}
      onClick={run}
      {...(link ? { href: link, rel: 'noreferrer', target: '_blank' } : { type: 'button' })}
    >
      <i>
        <Symbol />
      </i>
      <span>
        <b>{label}</b>
        <small>{desc}</small>
      </span>
      {link ? <ArrowUpRight /> : <ChevronRight />}
    </Tag>
  )
}
export function Services() {
  const { pref, open, nav, page } = useApp()
  if (page.startsWith('services/stats')) return <StatsService19 initial={page.split('/')[2]} />
  if (page === 'services') return <PartnerMall section="featured" />
  return (
    <div className="page servicePage">
      <ServiceNav17 active="tools" />
      <QuickStats19 />
      <MonitorEntry13 />
      <h3>常用工具与应用</h3>
      <Desk9 />
      <h3>开玩前后</h3>
      <div className="svcGrid">
        <Service
          icon={SlidersHorizontal}
          label="游戏设置"
          desc="按游戏保存画面、操作与启动流程"
          run={() => nav('space/games')}
        />
        <Service
          icon={Clock}
          label="休息提醒"
          tone="green"
          desc={pref.alarm ? '计时中 · 点击调整' : '设定本次游戏时长'}
          run={() => open('timer')}
        />
        <Service
          icon={Trophy}
          label="游戏报告"
          tone="orange"
          desc="退游记录与帧率曲线"
          run={() => nav('reports')}
        />
      </div>
    </div>
  )
}
function ClockText({ until }) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    let t = setInterval(() => set(Date.now()), 500)
    return () => clearInterval(t)
  }, [])
  const sec = Math.max(0, Math.ceil((until - now) / 1000))
  return (
    <span>
      {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}
    </span>
  )
}
export function TimerChip() {
  const {
    pref: { alarm },
    open,
  } = useApp()
  return alarm ? (
    <button className="glass clockChip" aria-label="查看休息提醒" onClick={() => open('timer', alarm.id)}>
      <Clock size={16} />
      <ClockText until={alarm.until} />
    </button>
  ) : null
}
export function Timer({ id }) {
  const { pref, update, close, toast } = useApp()
  const a = pref.alarm
  const [m, set] = useState(a?.minutes || 45)
  const name = games[id]?.name || '本次开玩'
  function finish(on) {
    update({ alarm: on ? { until: Date.now() + m * 60000, minutes: +m, id } : null })
    close()
    toast(on ? '将在 ' + m + ' 分钟后提醒你' : '已取消提醒')
  }
  return (
    <Modal title="休息提醒">
      {a && (
        <div className="timerNow">
          <ClockText until={a.until} />
          <small>{games[a.id]?.name || '本次开玩'} · 剩余时间</small>
        </div>
      )}
      <div className="form">
        <label>
          {name} · 分钟数
          <input type="number" min="1" max="300" value={m} onChange={(e) => set(e.target.value)} />
        </label>
        <div className="segments mins">
          {[15, 30, 45, 60, 90].map((x) => (
            <button aria-pressed={+m === x} key={x} onClick={() => set(x)}>
              {x} 分
            </button>
          ))}
        </div>
        <small>
          仅在菜单里提醒，不会中断游戏或下机。保持页面打开，离开页面期间可能延迟。
          {a && '重新计时会替换当前提醒。'}
        </small>
        <div className="actions">
          {a && (
            <button className="text dangerText" onClick={() => finish(false)}>
              取消提醒
            </button>
          )}
          <button
            className="primary"
            disabled={!Number.isInteger(+m) || +m < 1 || +m > 300}
            onClick={() => finish(true)}
          >
            {a ? '重新计时' : '开始计时'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
export function Memo({ id }) {
  const { pref, update, close, toast } = useApp()
  const [s, set] = useState(pref.notes[id] || '')
  return (
    <Modal title="开玩备忘">
      <div className="form">
        <label>
          {games[id].name}
          <textarea
            aria-label="游戏备忘"
            autoFocus
            rows={5}
            maxLength={160}
            placeholder="记下进度、下次想试的玩法或外观…"
            value={s}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <div className="between">
          <small>仅保存在当前空间，游戏内外观需自行选择。</small>
          <small>{s.length}/160</small>
        </div>
        <div className="actions">
          {pref.notes[id] && (
            <button className="text dangerText" onClick={() => set('')}>
              清空
            </button>
          )}
          <button className="secondary" onClick={close}>
            取消
          </button>
          <button
            disabled={s.trim() === (pref.notes[id] || '')}
            className="primary"
            onClick={() => {
              update({ notes: { ...pref.notes, [id]: s.trim() } })
              close()
              toast(s.trim() ? '已保存到「我的 → 游戏设置」' : '备忘已清除')
            }}
          >
            保存备忘
          </button>
        </div>
      </div>
    </Modal>
  )
}
export { Plan16 as Plan } from './Flow16'
function AudioTest() {
  const audio = useRef(null),
    timer = useRef()
  const [side, set] = useState(''),
    [error, fail] = useState(false)
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      audio.current?.close()
    },
    [],
  )
  async function tone(which) {
    try {
      const a = (audio.current ||= new AudioContext())
      await a.resume()
      const p = a.createStereoPanner(),
        g = a.createGain(),
        o = a.createOscillator()
      p.pan.value = which === '左' ? -1 : 1
      const now = a.currentTime
      o.frequency.value = 440
      o.frequency.setValueAtTime(554, now + 0.28)
      g.gain.setValueAtTime(0, now)
      g.gain.linearRampToValueAtTime(0.055, now + 0.035)
      g.gain.linearRampToValueAtTime(0.055, now + 0.43)
      g.gain.linearRampToValueAtTime(0, now + 0.6)
      o.connect(g).connect(p).connect(a.destination)
      o.start()
      o.stop(now + 0.61)
      set(which)
      timer.current = setTimeout(() => set(''), 680)
    } catch {
      fail(true)
    }
  }
  return (
    <div className="hwbox">
      <Headphones size={52} />
      <h3>{side ? side + '声道播放中' : '左右声道测试'}</h3>
      <small>请先把音量调低。点击下方按钮，确认声音从对应一侧传来。</small>
      <div className="row">
        {['左', '右'].map((t) => (
          <button
            key={t}
            disabled={!!side}
            className={side === t ? 'primary' : 'secondary'}
            onClick={() => tone(t)}
          >
            <AudioLines />
            {t}声道
          </button>
        ))}
      </div>
      {error && <p role="alert">此浏览器无法播放测试音，请检查音频权限。</p>}
    </div>
  )
}
function Keys() {
  const board = useRef()
  useEffect(() => {
    board.current?.focus()
  }, [])
  const codes = [
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'Space',
    'ShiftLeft',
    'ArrowLeft',
    'ArrowUp',
    'ArrowDown',
    'ArrowRight',
  ]
  const [keys, set] = useState([])
  const hits = (x) => set((old) => (old.includes(x) ? old : [...old, x]))
  useEffect(() => {
    function down(e) {
      if (!e.ctrlKey && !e.metaKey && !e.altKey && codes.includes(e.code) && !e.repeat) {
        if (!e.target.closest('button') || e.code !== 'Space') e.preventDefault()
        hits(e.code)
      }
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])
  return (
    <div className="hwbox" ref={board} tabIndex="-1">
      <DeviceCheck />
      <h3>试试这些按键</h3>
      <small>按下对应按键，再在下方区域点击鼠标。检测结果只在本窗口显示。</small>
      <div className="keyList">
        {codes.map((c, i) => (
          <span key={c} className={keys.includes(c) ? 'hit' : ''}>
            {['W', 'A', 'S', 'D', '空格', '左 Shift', '←', '↑', '↓', '→'][i]}
          </span>
        ))}
      </div>
      <div
        className="testMouse"
        onContextMenu={(e) => e.preventDefault()}
        onMouseDown={(e) => {
          e.preventDefault()
          hits('m' + e.button)
        }}
      >
        {['左键', '中键', '右键'].map((s, i) => (
          <span key={s} className={keys.includes('m' + i) ? 'hit' : ''}>
            {s}
          </span>
        ))}
      </div>
      <button className="text green" onClick={() => set([])}>
        重新检测
      </button>
    </div>
  )
}
function Pad() {
  const [pad, set] = useState(null)
  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const d = Array.from(navigator.getGamepads()).find((x) => x?.connected)
        set(
          d
            ? {
                name: d.id,
                buttons: d.buttons.flatMap((b, i) => (b.pressed ? [i] : [])),
                axes: d.axes.slice(0, 4).map((x) => x.toFixed(2)),
              }
            : null,
        )
      } catch {
        set(false)
      }
    }, 90)
    return () => clearInterval(interval)
  }, [])
  return (
    <div className="hwbox">
      <Gamepad2 size={56} />
      <h3>{pad ? pad.name : '等待手柄输入'}</h3>
      {pad ? (
        <>
          <small>已按下的按键编号　{pad.buttons.join('、') || '无'}</small>
          <small>摇杆轴值　{pad.axes.join(' / ') || '无'}</small>
        </>
      ) : (
        <small>
          {pad === false ? '此浏览器不支持手柄检测。' : '请连接手柄，在此窗口按下手柄的任一按键。'}
        </small>
      )}
    </div>
  )
}
export function Hardware({ initial }) {
  const [tab, set] = useState(initial || '耳机')
  return (
    <Modal title="设备检测">
      <div className="segments">
        {['耳机', '键鼠', '手柄'].map((x) => (
          <button key={x} aria-pressed={tab === x} onClick={() => set(x)}>
            {x}
          </button>
        ))}
      </div>
      {tab === '耳机' ? <AudioTest /> : tab === '键鼠' ? <Keys /> : <Pad />}
    </Modal>
  )
}
