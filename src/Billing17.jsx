import React, { useState, useRef, useEffect } from 'react'
import { CloudCheck, CloudOff, RefreshCw, Monitor } from 'lucide-react'
import { portable17 } from './profile17'
import { closeSeat } from './endSeat15'
import { Modal, useApp } from './base'

async function billing(token, body) {
  const r = await fetch('/api/billing17', {
    headers: { 'X-Player': token, 'Content-Type': 'application/json' },
    method: body ? 'POST' : 'GET',
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(6000),
  })
  const d = await r.json()
  if (!r.ok) throw Object.assign(new Error(d.error), { status: r.status })
  return d
}
// A lost move response is safe to retry. Never open an unconfirmed destination as a new member.
const movingKey = (key) => 'migu.moving.' + key
export function ended17(token) {
  if (sessionStorage.getItem(movingKey(token))) return
  closeSeat()
}
async function restoreMove(token) {
  const saved = sessionStorage.getItem(movingKey(token))
  if (!saved) return false
  try {
    const { next } = await billing(token, JSON.parse(saved))
    if (!next) throw Error()
    closeSeat({ next })
    return true
  } catch (e) {
    if (e.status === 409) {
      sessionStorage.removeItem(movingKey(token))
      return false
    }
    throw e
  }
}
export function BillingGate17({ token, children }) {
  const [state, update] = useState(null)
  const [error, show] = useState('')
  const [retry, load] = useState(0)
  useEffect(() => {
    if (!token) return
    let stale = false
    restoreMove(token)
      .then((moved) => (moved ? null : billing(token)))
      .then((v) => {
        if (!stale && v) update(v)
      })
      .catch((e) => {
        if (stale) return
        if (e.status === 401) closeSeat()
        else show('暂时无法读取计费账号，请检查本机服务后重试。')
      })
    return () => {
      stale = true
    }
  }, [retry])
  if (state) return children(state)
  const off = !token
  return (
    <div className="gate17">
      <Monitor size={30} />
      <h2>{off ? '本次上机已结束' : error ? '连接中断' : '正在同步计费账号'}</h2>
      {off ? (
        <>
          <p>本机已退出，个人设置保留在会员档案中。</p>
          <button className="primary" onClick={() => location.replace('/?guest=1#home')}>
            模拟新会员上机
          </button>
        </>
      ) : error ? (
        <>
          <p>{error}</p>
          <button
            className="primary"
            onClick={() => {
              show('')
              load((n) => n + 1)
            }}
          >
            重试
          </button>
        </>
      ) : null}
    </div>
  )
}

export function useBilling17(token, initial, pref, staff) {
  const [status, set] = useState('ok')
  const [updated, stamp] = useState(initial.updated)
  const [error, notify] = useState('')
  const sync = useRef({
    version: initial.version,
    committed: initial.version ? JSON.stringify(portable17(initial.prefs)) : '',
    wanted: '',
    running: null,
  })
  const state = sync.current
  const key = 'migu.pending.' + token
  async function flush() {
    if (staff) return
    if (state.running) return state.running
    if (state.committed === state.wanted) return
    set('saving')
    state.running = (async () => {
      try {
        while (state.committed !== state.wanted) {
          sessionStorage.setItem(key, String(state.version))
          const body = state.wanted
          const res = await billing(token, {
            type: 'update',
            prefs: JSON.parse(body),
            version: state.version,
          })
          state.version = res.version
          state.committed = body
          stamp(res.updated)
        }
        sessionStorage.removeItem(key)
        set('ok')
        notify('')
      } catch (e) {
        if (e.status === 401) {
          closeSeat()
          return
        }
        set(e.status === 409 ? 'conflict' : 'error')
        notify(e.status ? e.message : '尚未同步，请检查连接并重试。')
        throw e
      } finally {
        state.running = null
      }
    })()
    return state.running
  }
  useEffect(() => {
    if (staff) return
    state.wanted = JSON.stringify(portable17(pref))
    if (state.committed !== state.wanted) {
      sessionStorage.setItem(key, String(state.version))
      flush().catch(() => {})
    }
  }, [pref, staff])
  useEffect(() => {
    const online = () => {
      if (!staff && state.wanted) flush().catch(() => {})
    }
    window.addEventListener('online', online)
    return () => window.removeEventListener('online', online)
  }, [staff])
  async function leave(move) {
    await flush()
    if (move) {
      const key = movingKey(token)
      sessionStorage.setItem(
        key,
        JSON.stringify({ type: 'move', version: state.version, next: crypto.randomUUID() }),
      )
      try {
        const moved = await restoreMove(token)
        if (!moved) throw Object.assign(Error('机位或配置已更新，请刷新后重试'), { status: 409 })
      } catch (e) {
        if (e.status === 409) throw e
        // Re-enter the gate to complete the pending handoff without exposing the old member.
        location.reload()
      }
    } else closeSeat()
  }
  return { status, updated, error, seat: initial.seat, member: initial.member, flush, leave }
}
export function SyncStatus17() {
  const { billing17: b, open } = useApp()
  const Symbol = b.status === 'ok' ? CloudCheck : b.status === 'saving' ? RefreshCw : CloudOff
  return (
    <button className={'sync17 ' + b.status} onClick={() => open('billing17')}>
      <Symbol size={15} />
      {{ ok: '已同步', saving: '同步中', conflict: '配置冲突', error: '同步失败' }[b.status]}
    </button>
  )
}
export function BillingDialog17() {
  const { billing17: b, token, close } = useApp()
  const [busy, set] = useState(false),
    [error, show] = useState('')
  const [confirm, ask] = useState(false)
  async function go(job) {
    set(true)
    show('')
    try {
      await job()
    } catch (e) {
      show(e.status ? e.message : '操作未完成，个人设置还在本机，请重试。')
    } finally {
      set(false)
    }
  }
  const ok = b.status === 'ok'
  return (
    <Modal title={confirm ? '确认下机？' : '计费账号'} onClose={busy ? () => {} : close}>
      {confirm ? (
        <p className="desc">
          个人设置与活动网费会保留。此机位将退出队伍并清除平台关联、订单演示与本次游戏报告。
        </p>
      ) : (
        <>
          <div className="seat17">
            <Monitor size={22} />
            <b>{b.seat} 号机</b>
            <span>{b.member} · 演示会员</span>
          </div>
          <p className="desc">
            上机时自动绑定会员。收藏、桌面、游戏配置和支持的存档随账号同步。平台密码、外部登录和本机报告不参与同步。
          </p>
          <p className="hint">
            {b.error ||
              (ok
                ? b.updated
                  ? '最近同步 ' + new Date(b.updated).toLocaleString('zh-CN')
                  : '已同步'
                : '正在保存配置')}
          </p>
          <p className="hint">
            演示使用本地服务模拟计费与云端。模拟换机会结束当前机位并自动加载同一会员的配置。
          </p>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {confirm ? (
          <button className="secondary" disabled={busy} onClick={() => ask(false)}>
            取消
          </button>
        ) : b.status === 'conflict' ? (
          <button
            className="secondary"
            onClick={() => {
              sessionStorage.removeItem('migu.pending.' + token)
              location.reload()
            }}
          >
            重新载入云端设置
          </button>
        ) : b.status === 'error' ? (
          <button className="secondary" onClick={() => go(b.flush)} disabled={busy}>
            重新同步
          </button>
        ) : (
          <button className="secondary" disabled={busy || !ok} onClick={() => go(() => b.leave(true))}>
            模拟换机
          </button>
        )}
        <button
          className="primary"
          disabled={busy}
          onClick={() => (confirm ? go(() => b.leave(false)) : ask(true))}
        >
          {confirm ? '确认下机' : '下机'}
        </button>
      </div>
      {confirm && !ok && (
        <button className="text dangerText" disabled={busy} onClick={() => closeSeat()}>
          放弃未同步的修改并下机
        </button>
      )}
    </Modal>
  )
}
