import React, { useEffect, useState } from 'react'
import { ArrowUpRight, Wifi } from 'lucide-react'
import { Modal, useApp } from './base'

const stateLabels = {
  unknown: '未检测',
  installed: '已安装',
  running: '运行中',
  absent: '未安装',
  disabled: '本店已下架',
}
const fallback = (item) =>
  '网页版无法确认安装情况。可从 Windows 开始菜单搜索「' +
  (item.id === 'ea' ? 'EA app' : item.id === 'battle' ? 'Battle.net' : item.name) +
  '」，也可请店员协助。'
const waitForSeat = (operation) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), 4000)
    Promise.resolve(operation)
      .then(resolve, reject)
      .finally(() => clearTimeout(timer))
  })

// A host integration can expose these two methods in a trusted desktop shell.
// Only static catalogue IDs are passed, never URLs, command lines or player data.
export function Client15({ item, close, mark }) {
  const { open } = useApp()
  const seat = item.client && window.miguSeat15
  const [detected, setDetected] = useState('unknown')
  const [sample, simulate] = useState('')
  const [message, tell] = useState('')
  const [busy, setBusy] = useState(Boolean(seat))
  useEffect(() => {
    if (!seat) return
    let live = true
    ;(async () => {
      try {
        const state = await waitForSeat(seat.appState(item.id))
        if (live && Object.hasOwn(stateLabels, state)) setDetected(state)
      } catch {
        if (live) tell('机位暂未响应。稍后可重试，或联系店员。')
      } finally {
        if (live) setBusy(false)
      }
    })()
    return () => {
      live = false
    }
  }, [item.id, seat])
  const state = sample || detected
  const blocked = ['disabled', 'absent'].includes(state)
  const title = state === 'installed' ? '打开客户端' : state === 'running' ? '切到前台' : '尝试打开'
  const hints = {
    running: '应用已在运行，可切回当前窗口。',
    installed: '此机已安装应用。请自行登录，不会关联个人游戏库。',
    absent: '此机未安装。请联系店员确认可用机位或本店允许的安装方式。',
    disabled: '此应用已由门店暂停提供，请向店员了解替代方案。',
    unknown: seat ? '尚未确认本机状态，请以客户端实际响应为准。' : fallback(item),
  }
  const launch = async () => {
    if (busy || blocked) return
    if (sample) {
      if (sample === 'unknown') return tell('演练 · 未收到打开结果，请重试或联系店员。')
      simulate('running')
      return tell(state === 'running' ? '演练 · 已将应用窗口切到前台。' : '演练 · 已收到客户端启动回执。')
    }
    if (!seat) {
      if (!item.protocol) return tell('尚未连接机位服务。请从桌面或开始菜单打开客户端。')
      tell('已请求浏览器打开客户端，是否成功请以应用窗口为准。')
      window.location.href = item.protocol
      return
    }
    setBusy(true)
    try {
      const current = await waitForSeat(seat.appState(item.id))
      if (current === 'absent' || current === 'disabled') {
        setDetected(current)
        tell('')
        return
      }
      const result = await waitForSeat(seat.openApp(item.id))
      if (result === 'opened' || result === 'focused') {
        setDetected('running')
        tell(result === 'opened' ? '客户端已打开。' : '已切到前台。')
      } else if (['absent', 'disabled'].includes(result)) {
        setDetected(result)
        tell('')
      } else tell('未收到启动确认，请检查客户端窗口后再试。')
    } catch {
      tell('暂未收到机位响应，请查看本机窗口或联系店员。')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title={item.name} wide="d9-panel" onClose={close}>
      <div className="d9-client">
        {mark}
        <div>
          {item.client && (
            <b className="desk15-state">
              {sample ? '演练 · ' : ''}
              {busy ? '等待机位响应…' : stateLabels[state]}
            </b>
          )}
          <p>{item.client ? hints[state] : fallback(item)}</p>
        </div>
      </div>
      <div className="d9-actions">
        {item.client && !blocked && (
          <button className="d9-primary" disabled={busy} onClick={launch}>
            {sample ? '模拟' : ''}
            {title}
          </button>
        )}
        {state !== 'disabled' && (
          <a href={item.url} target="_blank" rel="noopener noreferrer">
            打开官网 <ArrowUpRight size={15} />
          </a>
        )}
        {(item.id === 'steam' || item.id === 'wegame') && state !== 'disabled' && (
          <button
            onClick={() => {
              close()
              open('accounts', item.id)
            }}
          >
            关联游戏库
          </button>
        )}
      </div>
      {message && (
        <p role="status" className="desk15-status">
          {message}
        </p>
      )}
      {item.client && !seat && (
        <label className="desk15-demo">
          机位状态演练
          <select
            aria-label="机位状态演练"
            value={sample}
            onChange={(e) => {
              tell('')
              simulate(e.target.value)
            }}
          >
            <option value="">网页模式</option>
            {Object.entries(stateLabels).map(([key, name]) => (
              <option key={key} value={key}>
                {name} · 模拟
              </option>
            ))}
          </select>
        </label>
      )}
    </Modal>
  )
}

export function CheckConnection15({ close }) {
  const [result, show] = useState('')
  const [busy, inProgress] = useState(false)
  const check = async () => {
    inProgress(true)
    try {
      const start = performance.now()
      const response = await fetch('/mark.svg', {
        method: 'HEAD',
        cache: 'no-store',
        signal: AbortSignal.timeout(4500),
      })
      if (!response.ok) throw Error()
      show('菜单服务可达 · 本次请求往返 ' + (performance.now() - start).toFixed(1) + ' ms')
    } catch {
      show('无法连接菜单服务，请重试或联系店员。')
    } finally {
      inProgress(false)
    }
  }
  return (
    <Modal title="网络检测" wide="d9-panel" onClose={close}>
      <div className="d9-client">
        <Wifi size={32} />
        <p>只检查浏览器到菜单服务的连接。当前网页未接入游戏服务器测速，不显示游戏延迟。</p>
      </div>
      <div className="d9-actions">
        <button className="d9-primary" disabled={busy} onClick={check}>
          {busy ? '检测中…' : result ? '重新检测' : '开始检测'}
        </button>
      </div>
      <p role="status" className="desk15-status">
        {result}
      </p>
    </Modal>
  )
}
