import React, { useEffect, useId, useState } from 'react'
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Copy,
  Keyboard,
  RefreshCw,
  Thermometer,
  Info,
} from 'lucide-react'
import { useApp, Modal } from './base'
import './monitor13.css'

const time = (t) => new Date(t).toLocaleTimeString('zh-CN', { hour12: false })
const value = (n, unit) => (Number.isFinite(n) ? n + ' ' + unit : '—')
const tracks = [
  ['cpu', 'CPU 占用', '%', '#6fb8ff'],
  ['memory', '非空闲内存', '%', '#69dec8'],
  ['gpu', 'GPU 占用', '%', '#a89dff'],
  ['cpuTemp', 'CPU 温度', '°C', '#f4bf74'],
  ['gpuTemp', 'GPU 温度', '°C', '#f09777'],
]
function useMonitor(full = false) {
  const { token } = useApp()
  const [points, set] = useState([]),
    [error, fail] = useState(false),
    [busy, load] = useState(true),
    [version, again] = useState(0)
  useEffect(() => {
    let canceled = false,
      timer,
      controller
    async function get() {
      if (document.hidden || canceled) return
      controller = new AbortController()
      const current = controller
      const timeout = setTimeout(() => current.abort(), 8200)
      try {
        const res = await fetch('/api/monitor13', {
          headers: { 'X-Player': token },
          cache: 'no-store',
          signal: current.signal,
        })
        if (!res.ok) throw new Error()
        const x = await res.json()
        if (!x.machine || !x.at) throw new Error()
        if (canceled || current !== controller) return
        fail(false)
        set((rows) =>
          !full ? [x] : rows.at(-1)?.at === x.at ? rows : [...rows.filter((p) => p.at > x.at - 301000), x],
        )
      } catch {
        if (!canceled && current === controller) fail(true)
      } finally {
        clearTimeout(timeout)
        if (!canceled && controller === current) {
          load(false)
          timer = setTimeout(get, full ? 2500 : 12000)
        }
      }
    }
    const stop = () => {
      clearTimeout(timer)
      controller?.abort()
      controller = null
    }
    const visible = () => {
      stop()
      if (!document.hidden) get()
    }
    document.addEventListener('visibilitychange', visible)
    get()
    return () => {
      canceled = true
      stop()
      document.removeEventListener('visibilitychange', visible)
    }
  }, [token, version, full])
  return {
    points,
    data: points.at(-1),
    error,
    busy,
    refresh: () => {
      load(true)
      again((x) => x + 1)
    },
  }
}
export function MonitorEntry13() {
  const { nav } = useApp()
  const { data, error } = useMonitor()
  const machine = data?.machine
  return (
    <button type="button" className="hwEntry13" onClick={() => nav('monitor')} aria-label="本机监控">
      <i>
        <Activity size={23} />
      </i>
      <span>
        <b>本机监控</b>
        <small>
          {error
            ? '连接中断，查看详情'
            : machine
              ? [machine.cpu, machine.memoryGB + ' GB', machine.platform].filter(Boolean).join(' · ')
              : '系统配置与温度'}
        </small>
      </span>
      <div>
        {data &&
          !error &&
          [tracks[0], tracks[1], tracks[3], tracks[4]]
            .filter(([k]) => Number.isFinite(data[k]))
            .map(([k, name, unit]) => (
              <span key={k}>
                <small>{name}</small>
                <b>{value(data[k], unit)}</b>
              </span>
            ))}
      </div>
      <ChevronRight size={18} />
    </button>
  )
}
function Trend({ rows, track, seconds }) {
  const [hover, select] = useState(null),
    id = useId().replaceAll(':', '')
  const [k, label, unit, tint] = track
  const last = rows.at(-1).at
  const visible = rows.filter((x) => x.at >= last - seconds * 1000)
  const samples = visible.filter((x) => Number.isFinite(x[k]))
  if (!samples.length) return <p className="hwUnavailable13">当前时间段没有可用记录</p>
  const start = Math.min(last - 10000, visible[0].at)
  const x = (p) => Math.max(0, (p.at - start) / (last - start)) * 1000
  const max = unit === '%' ? 100 : Math.max(100, Math.ceil(Math.max(...samples.map((p) => p[k])) / 20) * 20)
  const y = (p) => 182 - (p[k] / max) * 174
  const nearest =
    hover === null
      ? null
      : samples.reduce((a, b) => (Math.abs(x(a) - hover) < Math.abs(x(b) - hover) ? a : b))
  const selected = nearest || samples.at(-1)
  const chunks = []
  let prev
  for (const p of visible) {
    if (!Number.isFinite(p[k])) {
      prev = null
      continue
    }
    if (!prev || p.at - prev.at > 8300) chunks.push([])
    chunks[chunks.length - 1].push(p)
    prev = p
  }
  const many = samples.length > 1
  const range = samples.map((p) => p[k])
  return (
    <div className="hwTrend13" style={{ '--tint13': tint }}>
      <div className="hwTrendHead13">
        <span>
          {label} · {time(selected.at)} <b>{value(selected[k], unit)}</b>
        </span>
        <small>
          {many
            ? '最低 ' + value(Math.min(...range), unit) + '　最高 ' + value(Math.max(...range), unit)
            : '正在积累样本'}
        </small>
      </div>
      <div
        className="hwPlot13"
        role="slider"
        tabIndex={0}
        aria-label={label + ' 历史采样'}
        aria-valuemin={0}
        aria-valuemax={samples.length - 1}
        aria-valuenow={samples.indexOf(selected)}
        aria-valuetext={time(selected.at) + ' ' + value(selected[k], unit)}
        onKeyDown={(e) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
          e.preventDefault()
          const i = samples.indexOf(selected) + (e.key === 'ArrowLeft' ? -1 : 1)
          select(
            e.key === 'End'
              ? null
              : e.key === 'Home'
                ? x(samples[0])
                : x(samples[Math.min(samples.length - 1, Math.max(0, i))]),
          )
        }}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect()
          select(((e.clientX - b.x) / b.width) * 1000)
        }}
        onPointerLeave={() => select(null)}
        onBlur={() => select(null)}
      >
        <svg viewBox="0 0 1000 190" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={tint} stopOpacity=".3" />
              <stop offset="100%" stopColor={tint} stopOpacity=".02" />
            </linearGradient>
          </defs>
          {[8, 51.5, 95, 138.5, 182].map((n) => (
            <line key={n} x1="0" x2="1000" y1={n} y2={n} stroke="#ffffff19" />
          ))}
          {chunks.map((chunk, i) => {
            const path = chunk.map((p) => x(p) + ',' + y(p)).join(' ')
            return chunk.length > 1 ? (
              <g key={i}>
                <polygon
                  points={x(chunk[0]) + ',182 ' + path + ' ' + x(chunk.at(-1)) + ',182'}
                  fill={'url(#' + id + ')'}
                />
                <polyline
                  points={path}
                  stroke={tint}
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ) : (
              <line
                key={i}
                x1={x(chunk[0])}
                x2={x(chunk[0])}
                y1={y(chunk[0]) - 1}
                y2={y(chunk[0]) + 1}
                stroke={tint}
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
              />
            )
          })}
          {nearest && (
            <line x1={x(selected)} x2={x(selected)} y1="8" y2="182" stroke={tint} strokeDasharray="5 5" />
          )}
        </svg>
        <i style={{ left: x(selected) / 10 + '%', top: y(selected) / 1.9 + '%' }} />
        {[max, max / 2, 0].map((n, i) => (
          <small key={n} style={{ top: [4.2, 50, 95.8][i] + '%' }}>
            {n}
            {unit}
          </small>
        ))}
      </div>
      <div className="hwAxis13">
        <span>{time(start)}</span>
        <span>{time(Math.round((last + start) / 2))}</span>
        <span>{time(last)}</span>
      </div>
    </div>
  )
}
function specs(machine) {
  return [
    ['系统', machine.os],
    [
      '处理器',
      [machine.cpu, machine.threads && machine.threads + ' 线程', machine.arch].filter(Boolean).join(' · '),
    ],
    ['显卡', machine.gpu || '未读取到设备名称'],
    ['显卡驱动', machine.driver],
    ['物理内存', value(machine.memoryGB, 'GB')],
    ['主板', machine.board],
    ['存储设备', machine.storage.join(' / ')],
    ['显示输出', machine.displays.join(' / ') || '未读取到显示模式'],
  ].filter((x) => x[1])
}
function Feedback({ data, close }) {
  const { toast } = useApp()
  const [message, set] = useState('')
  const info = [
    new Date(data.at).toLocaleString('zh-CN'),
    ...specs(data.machine).map(([name, v]) => name + ' ' + v),
    ...tracks
      .filter(([k]) => Number.isFinite(data[k]))
      .map(([k, name, unit]) => name + ' ' + value(data[k], unit)),
  ].join('\n')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText([message, info].filter(Boolean).join('\n'))
      toast('已复制，可交给网管查看')
    } catch {
      toast('复制失败，请手动选择下方摘要')
    }
  }
  return (
    <Modal title="向网管反馈" onClose={close}>
      <div className="hwFeedback13">
        <textarea
          aria-label="问题描述"
          maxLength={300}
          placeholder="描述遇到的问题，例如何时出现卡顿"
          value={message}
          onChange={(e) => set(e.target.value)}
        />
        <pre>{info}</pre>
        <p>仅复制当前快照，不会自动发送。</p>
        <button className="primary" onClick={copy}>
          <Copy size={16} />
          复制反馈内容
        </button>
      </div>
    </Modal>
  )
}
export function Monitor13() {
  const { nav, open } = useApp(),
    { points, data, busy, error, refresh } = useMonitor(true)
  const [selected, choose] = useState('cpu'),
    [seconds, duration] = useState(60),
    [feedback, show] = useState(null)
  const machine = data?.machine
  const active = tracks.find(([key]) => selected === key)
  const missing = data && (!Number.isFinite(data.cpuTemp) || !Number.isFinite(data.gpuTemp))
  return (
    <div className="page hw13">
      <button className="hwBack13" onClick={() => nav('services')}>
        <ChevronLeft size={16} />
        服务中心
      </button>
      <header>
        <h2>本机监控</h2>
        <div>
          <span>{error ? '连接中断' : data ? '更新于 ' + time(data.at) : '正在读取'}</span>
          <button disabled={busy} aria-label="重新采样" title="重新采样" onClick={refresh}>
            <RefreshCw size={16} />
          </button>
        </div>
      </header>
      {error && (
        <p role="alert">
          无法连接本机服务。{data ? '以下为最后一次采样。' : ''}
          <button onClick={refresh}>重试</button>
        </p>
      )}
      {data ? (
        <>
          <section className="hwPanel13">
            <div className="hwTabs13">
              {tracks.map(([key, label, unit, tint]) => (
                <button
                  key={key}
                  style={{ '--tint13': tint }}
                  aria-pressed={selected === key}
                  disabled={!points.some((p) => Number.isFinite(p[key]))}
                  onClick={() => choose(key)}
                >
                  <span>{label}</span>
                  <b>
                    {Number.isFinite(data[key]) ? (
                      <>
                        {data[key]} <small>{unit}</small>
                      </>
                    ) : (
                      '—'
                    )}
                  </b>
                </button>
              ))}
            </div>
            <div className="hwDuration13">
              <span>
                {error ? '采样已中断' : '本次监控'} ·{' '}
                {points.filter((p) => p.at >= data.at - seconds * 1000).length} 个采样点
              </span>
              <div>
                {[60, 300].map((s) => (
                  <button key={s} aria-pressed={s === seconds} onClick={() => duration(s)}>
                    {s / 60} 分钟
                  </button>
                ))}
              </div>
            </div>
            <Trend rows={points} track={active} seconds={seconds} />
            {missing && (
              <div className="hwNote13">
                <Thermometer size={17} />
                <span>
                  {machine.platform === 'Windows'
                    ? '部分传感器暂无读数。请网管确认本机 LibreHardwareMonitor 已运行并开放 WMI。'
                    : machine.platform + ' 下菜单暂未接入硬件温度与显卡负载传感器。'}
                </span>
              </div>
            )}
            <details className="hwDetails13">
              <summary>
                <Info size={15} />
                采样说明
              </summary>
              <p>
                CPU 占用按两次系统计时的差值计算。非空闲内存包含可回收缓存，当前空闲{' '}
                {value(data.freeGB, 'GB')}，非空闲比例高不能单独说明内存不足。
              </p>
              <p>
                页面可见时每隔约 3 秒读取一次。曲线只保留本次页面内最近 5
                分钟的记录，切到后台暂停。显示输出以系统报告为准，游戏内渲染分辨率可能不同。
              </p>
              {machine.platform === 'Windows' && (
                <p>
                  已接入的传感器来自本地 LibreHardwareMonitor。主页展示其中一组通道。
                  {[data.cpuSource, data.gpuSource, data.gpuLoadSource].filter(Boolean).join(' · ')}
                </p>
              )}
            </details>
          </section>
          {data.sensors.length > 0 && (
            <details className="hwAll13">
              <summary>全部硬件传感器 · {data.sensors.length}</summary>
              <dl>
                {data.sensors.map((s, i) => (
                  <div key={i}>
                    <dt>
                      {s.device} · {s.name}
                    </dt>
                    <dd>{value(s.value, s.unit)}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
          <div className="hwInventory13">
            <h3>系统配置</h3>
            <div>
              <button onClick={() => open('hardware', '键鼠')}>
                <Keyboard size={16} />
                外设检测
              </button>
              <button onClick={() => show(data)}>
                反馈问题 <ChevronRight size={14} />
              </button>
            </div>
          </div>
          <dl>
            {specs(machine).map(([label, v]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {feedback && <Feedback data={feedback} close={() => show(null)} />}
        </>
      ) : (
        !error && (
          <p className="hwWait13" role="status">
            正在读取本机配置和处理器负载…
          </p>
        )
      )}
    </div>
  )
}
