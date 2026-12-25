import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, Download, HardDrive, MonitorUp, Server, Plus, X } from 'lucide-react'
import { useApp, Icon, Modal } from './base'
import { games } from './data'
import './pool.css'

const ids = new Set([
  'steam1325200',
  'steam2420110',
  'steam1778820',
  'steam1850570',
  'steam1448440',
  'steam750920',
  'steam601150',
  'steam1627720',
  'steam1593500',
])
export const isExtra = (id) => ids.has(id)

export function usePool(token, enabled) {
  const [snapshot, set] = useState(null),
    [error, report] = useState(''),
    [busy, lock] = useState(false)
  const seq = useRef(0),
    changing = useRef(false)
  const data = snapshot?.token === token ? snapshot.value : null
  const request = useCallback(
    async (type, id) => {
      if (!token || changing.current) return
      const n = ++seq.current
      if (type !== 'state') {
        lock(true)
        changing.current = true
      }
      try {
        const res = await fetch('/api/pool', {
          method: 'POST',
          headers: { 'X-Player': token, ...(type === 'reclaim' ? { 'X-Migu-Staff': sessionStorage.getItem('migu.op15') || '' } : {}), 'Content-Type': 'application/json' },
          body: JSON.stringify(type === 'resume' ? { type, ids: id } : { type, id }),
          signal: AbortSignal.timeout(5500),
        })
        const state = await res.json()
        if (n !== seq.current) return
        if (!res.ok || state.error) {
          report(state.error || '无法操作机房安装区，请重试')
          return
        }
        set({ token, value: state })
        report('')
        return state
      } catch {
        if (n === seq.current) report('暂时连不上本机安装服务，请刷新后重试')
      } finally {
        if (type !== 'state') {
          changing.current = false
          lock(false)
        }
      }
    },
    [token],
  )
  const reload = useCallback(() => request('state'), [request])
  const active = data?.items.some((i) => i.mine)
  const live = data?.items.some((i) => i.status === 'loading')
  useEffect(() => {
    if (!token || (!enabled && !active)) return
    let stop = false,
      timer,
      refreshing = false
    async function refresh() {
      if (refreshing) return
      refreshing = true
      clearTimeout(timer)
      if (!document.hidden || active) await reload()
      refreshing = false
      if (!stop) timer = setTimeout(refresh, document.hidden ? 300000 : live ? 450 : enabled ? 2600 : 20000)
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      stop = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [token, enabled, reload, live, active])
  return { data, reload, act: request, error, busy }
}

function PoolStatus() {
  const {
    pool: { data, error, reload },
  } = useApp()
  if (!data && !error)
    return (
      <p className="pl-muted" role="status">
        正在读取机房容量…
      </p>
    )
  return error ? (
    <div role="alert" className="pl-alert">
      {error}
      <button onClick={reload}>刷新</button>
    </div>
  ) : null
}

function Occupancy({ data: d, ops = false }) {
  const reserved = d.items.reduce((n, i) => n + (i.status === 'loading' ? i.size : 0), 0)
  const ready = d.used - reserved
  return (
    <div className="pl-gauge">
      <div className="pl-line">
        <b>
          <HardDrive size={18} /> 自助安装区 · 1 TB
        </b>
        <span>
          还可安装 <strong>{d.free} GB</strong>
        </span>
      </div>
      <div className="pl-strip" aria-hidden="true">
        <i style={{ width: (100 * ready) / d.total + '%' }} />
        <i style={{ width: (100 * reserved) / d.total + '%' }} />
        <i style={{ width: (100 * d.free) / d.total + '%' }} />
        <i style={{ width: (100 * d.reserve) / d.total + '%' }} />
      </div>
      <div className="pl-legend">
        <span>已用 {ready} GB</span>
        {reserved > 0 && <span className="pl-reserved">下载预占 {reserved} GB</span>}
        <span className="pl-spare">更新预留 {d.reserve} GB</span>
      </div>
      {ops && (
        <p className="pl-muted">
          常驻上限 {d.limit} GB，含其他在用游戏 {d.base} GB。排队中不占容量。
        </p>
      )}
    </div>
  )
}

function InstallButton({ item, ops = false }) {
  const {
    pool: { data, act, busy },
    toast,
    open,
    close,
  } = useApp()
  const { id, status, mine, canReclaim, size } = item
  const ready = status === 'ready',
    downloading = status === 'loading',
    waiting = status === 'waiting'
  const queued = size > data.free || data.items.some((i) => i.status === 'waiting')
  const game = games[id]
  const label = ops
    ? '回收'
    : mine
      ? ready
        ? '移除'
        : '取消'
      : ready
        ? '直接添加'
        : waiting
          ? '加入排队'
          : downloading
            ? '加入下载'
            : queued
              ? '排队安装'
              : '安装'
  const type = ops ? 'reclaim' : mine ? 'remove' : 'install'
  const Glyph = ready ? Plus : Download
  async function run() {
    if (type !== 'install') close()
    const next = await act(type, id)
    if (!next) return
    const updated = next.items.find((i) => i.id === id)
    toast(
      type === 'reclaim'
        ? '已回收 ' + size + ' GB，队列已更新'
        : type === 'remove'
          ? ready
            ? '已从本次上机移除，存档保留'
            : '已取消你的安装请求'
          : updated.status === 'ready'
            ? '已复用机房副本，无需重复下载'
            : updated.status === 'waiting'
              ? '已排队，空间足够时自动安装'
              : downloading
                ? '已加入同一份下载'
                : '开始模拟下载',
    )
  }
  function handle() {
    if (type === 'install') return run()
    open('confirm', {
      title: ops ? '回收这份机房缓存？' : ready ? '从本次上机移除？' : '取消我的安装请求？',
      body:
        '《' +
        game.name +
        '》' +
        (ops
          ? '将释放 ' + size + ' GB。下次使用需重新下载，个人存档不受影响。'
          : ready
            ? '只移除你的入口。保留个人存档和机房副本。'
            : '其他玩家的同一任务会继续。最后一人取消后才释放预占空间。'),
      cta: ops ? '确认回收' : ready ? '确认移除' : '确认取消',
      danger: true,
      run,
    })
  }
  if (ops && !canReclaim)
    return (
      <span className="pl-muted">
        {downloading ? '下载中' : waiting ? '队列第 ' + item.position + ' 位' : item.running ? item.running+' 个会话运行中' : '使用中'}
      </span>
    )
  return (
    <button
      type="button"
      className={'pl-btn ' + (ops || mine ? 'pl-quiet' : ready ? 'pl-saved' : '')}
      data-pool-action={type}
      disabled={busy}
      title={label + ' · ' + game.name}
      onClick={handle}
    >
      {!ops && (mine ? <X size={14} /> : <Glyph size={15} />)}
      {label}
    </button>
  )
}

function InstallInfo({ item: i }) {
  const {
    pool: { data },
  } = useApp()
  const text =
    i.status === 'ready'
      ? i.mine
        ? '本次已添加'
        : '机房已有 · 免下载'
      : i.status === 'loading'
        ? (i.mine ? '下载中 ' : '机房下载中 ') + i.progress + '%'
        : i.status === 'waiting'
          ? '排队第 ' + i.position + ' 位'
          : i.size > data.free
            ? '还差 ' + (i.size - data.free) + ' GB'
            : '需下载'
  return (
    <div className="pl-state">
      <span className={i.status === 'ready' ? 'pl-ready' : ''}>
        {i.mine && i.status === 'ready' && <Check size={13} />} {text}
      </span>
      <span> · {i.size} GB</span>
    </div>
  )
}

function InstallItem({ item: i, compact = false }) {
  const { nav, pinDesktop } = useApp()
  const game = games[i.id]
  return (
    <article
      className={compact ? 'pl-entry' : 'pl-card'}
      data-pool-id={i.id}
      data-status={i.status}
      data-mine={i.mine}
    >
      {!compact && (
        <button
          className="pl-cover"
          aria-label={'查看' + game.name + '详情'}
          onClick={() => nav('game/' + i.id)}
        >
          <img src={game.art} alt="" />
        </button>
      )}
      <div className="pl-body">
        {compact && <HardDrive size={20} />}
        <div className="pl-copy">
          <b>{compact ? '机房自助安装 · 演练' : game.name}</b>
          <InstallInfo item={i} />
        </div>
        <InstallButton item={i} />
      </div>
      {i.status === 'ready' && i.mine && (
        <button type="button" className="pl-pin" data-pool-action="pin" onClick={() => pinDesktop(i.id)}>
          <MonitorUp size={15} />
          添加到桌面
        </button>
      )}
      {i.status === 'loading' && (
        <progress className="pl-progress" aria-label={game.name + '模拟下载'} max={100} value={i.progress} />
      )}
    </article>
  )
}

export function PoolEntry({ id }) {
  const { pool } = useApp()
  if (id === 'gta6') return null
  if (!isExtra(id))
    return (
      <div className="pl-pre">
        <Server size={16} /> 60 TB 无盘库 · 默认出盘 <span>演练</span>
      </div>
    )
  const item = pool.data?.items.find((i) => i.id === id)
  return (
    <>
      <PoolStatus />
      {item && <InstallItem item={item} compact />}
    </>
  )
}

export function PoolPanel() {
  const {
    pool: { data },
    nav,
  } = useApp()
  const [tab, select] = useState(0)
  if (!data) return <PoolStatus />
  const mine = data.items.filter((i) => i.mine)
  const filtered =
    tab === 1 ? mine : tab === 2 ? data.items.filter((i) => i.status === 'ready' && !i.mine) : data.items
  return (
    <section className="pl-panel" aria-label="自助装游戏">
      <PoolStatus />
      <div className="pl-overview">
        <div className="pl-library">
          <b>
            <Server size={18} /> 60 TB 无盘游戏库
          </b>
          <p>常用游戏已默认出盘，可直接从游戏库打开。</p>
          <button onClick={() => nav('library')}>
            去游戏库 <ChevronRight size={15} />
          </button>
        </div>
        <Occupancy data={data} />
      </div>
      <div className="pl-toolbar">
        <h3>自助安装</h3>
        <div className="pl-tabs">
          {['全部', '我的安装 ' + mine.length, '免下载'].map((t, i) => (
            <button key={i} aria-pressed={tab === i} onClick={() => select(i)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <p className="pl-muted">
        同款游戏只下载一次。个人存档独立保存。这里模拟安装与容量变化，实际游玩仍需平台授权。
      </p>
      <div className="pl-grid">
        {filtered.map((i) => (
          <InstallItem key={i.id} item={i} />
        ))}
      </div>
      {!filtered.length && (
        <div className="pl-empty">
          {tab === 1 ? '这次上机还没有添加游戏。' : '暂时没有可直接添加的游戏。'}
          <button onClick={() => select(0)}>查看全部</button>
        </div>
      )}
      {mine.some((i) => i.status === 'waiting') && (
        <p className="pl-note">正在等候机房腾出空间，你可以先玩无盘库中的游戏，或取消自己的排队。</p>
      )}
    </section>
  )
}

export function PoolOps() {
  const {
    pool: { data },
  } = useApp()
  if (!data) return <PoolStatus />
  const cached = data.items.filter((i) => i.status !== 'available')
  const queue = cached.filter((i) => i.position).sort((a, b) => a.position - b.position)
  const next = queue[0]
  return (
    <section className="pl-ops" aria-label="机房容量管理">
      <PoolStatus />
      <div className="pl-toolbar">
        <h3>机房容量管理</h3>
        <span className="pl-muted">60 TB 无盘库独立出盘 · 演练</span>
      </div>
      <Occupancy data={data} ops />
      <div className="pl-toolbar">
        <b>可回收 {data.reclaimable} GB</b>
        <span className="pl-muted">{next ? '有 ' + queue.length + ' 项排队' : '暂无排队'}</span>
      </div>
      {next && (
        <p className="pl-note">
          腾出 {next.size - data.free} GB 后，《{games[next.id].name}》将自动开始下载。
        </p>
      )}
      <p className="pl-muted">仅可回收无人使用的副本。排队中的游戏会按顺序自动下载，个人存档始终保留。</p>
      {[...queue, ...cached.filter((i) => !i.position)].map((i) => (
        <div key={i.id} className="pl-oprow" data-pool-id={i.id} data-status={i.status}>
          <Icon id={i.id} size={36} />
          <div className="pl-copy">
            <b>{games[i.id].name}</b>
            <span className="pl-muted">
              {i.size} GB {i.status === 'loading' ? ' · ' + i.progress + '%' : i.canReclaim ? ' · 闲置' : ''}
            </span>
          </div>
          <InstallButton item={i} ops />
        </div>
      ))}
      {!cached.length && <p className="pl-empty">暂无自助安装任务或可回收副本。</p>}
    </section>
  )
}

// This guard covers the web demonstration only. Production leases belong to the machine agent.
export function PoolGuard15({id, children}) {
  const { token, close } = useApp()
  const [phase, set] = useState('waiting')
  const [retry, again] = useState(0)
  useEffect(() => {
    if (!isExtra(id)) return
    const run = crypto.randomUUID()
    let ended = false
    const send = async type => {
      const response = await fetch('/api/pool', {
        method:'POST',headers:{'X-Player': token,'Content-Type':'application/json'},
        body:JSON.stringify({ type,id,run }),signal:AbortSignal.timeout(5000),keepalive:true,
      })
      if (!response.ok) throw Error('无法登记占用')
    }
    const start = async () => {
      try {
        await send('play')
        if (!ended) set('ready')
      } catch {
        if (!ended) set('failed')
      } finally {
        if (ended) send('stop').catch(()=>{})
      }
    }
    start()
    const timer = setInterval(start, 5*60000)
    const release = () => {
      ended = true
      clearInterval(timer)
      send('stop').catch(()=>{})
    }
    window.addEventListener('pagehide',release)
    return () => {
      window.removeEventListener('pagehide',release)
      release()
    }
  },[token,id,retry])
  if (!isExtra(id) || phase==='ready') return children
  return <Modal title="机房共享盘" onClose={close}>
    {phase==='waiting' ? <p>正在确认游戏副本…</p> :
      <><p role="alert">暂时无法占用游戏副本，请确认本机服务在线、游戏已就绪。</p>
        <button className="primary" onClick={()=>{set('waiting');again(v=>v+1)}}>重新检查</button></>}
  </Modal>
}
