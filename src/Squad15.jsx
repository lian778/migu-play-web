import React, {useState} from 'react'
import { CheckCircle2, ChevronDown, Monitor, Timer, X } from 'lucide-react'
import {useApp,Icon} from './base'
import './squad15.css'

export function Squad15({onClear, intent}) {
  const {open} = useApp()
  const [{size, minutes},choose] = useState(intent || {size:5,minutes:40})
  const [consent,share] = useState(false)
  const [state,set] = useState('updating')
  const checked = consent && state === 'ready'
  const brief = minutes && minutes < 20
  const details = !consent ? '机位状态未知，需队员逐个同意共享就绪状态。'
    : state === 'updating' ? '最后一台正在更新。等队友时可以热身，随时退出。'
    : state === 'check' ? '更新完成，仍需复查渠道、版本和启动条件。'
    : brief ? '可用时间较短，暂无合适的对局建议。' :
      '渠道、版本与人数匹配。短局适合一起热身，请为排队留出时间。'
  const next = () => {
    if (!consent) return share(true)
    if (state === 'updating') return set('check')
    if (state === 'check') return set('ready')
    share(false)
    set('updating')
  }
  const ready = checked ? size : size - 1
  return <details className="squad15" open={!!intent}>
    <summary><Monitor size={19}/><b>同店组局</b><small>机位演练</small>
      <span>{size} 人{minutes ? ' · '+minutes+' 分钟' : ''}</span><ChevronDown size={16}/></summary>
    <div className="squad15-inner">
      <div className="squad15-select">
        <label>一起玩的朋友
          <select aria-label="组局人数" value={size} onChange={e=>{choose({size:+e.target.value,minutes});share(false);set('updating')}}>
            {[2,3,4,5].map(n=><option value={n} key={n}>{n} 人</option>)}
          </select></label>
        <label>剩余时间<select aria-label="组局时长" value={minutes || ''} onChange={e=>choose({size,minutes:+e.target.value})}>
          <option value="">不限</option>
          {[...new Set([10,20,40,60,90,minutes].filter(Boolean))].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n} 分钟</option>)}
        </select></label>
        {intent && <button className="text" onClick={onClear}><X size={13}/>清除搜索条件</button>}
      </div>
      <div className="squad15-state">
        <strong aria-live="polite">{!consent ? '等待同意' : ready+' / '+size+' 台就绪'}</strong>
        <div className="squad15-seats">{Array.from({length:size},(_,i)=>{
          const ok=consent&&i<ready
          return <span className={ok?'ok':''} key={i}>
            {ok ? <CheckCircle2 size={15}/> : <Monitor size={15}/>}
            {i+1} 号 · {!consent?'未知':ok?'就绪':state==='check'?'待检查':'更新中'}
          </span>
        })}</div>
        <p>{details}</p>
        <div className="squad15-choices">
          {checked&&!brief ? <button className="primary" onClick={()=>open('game','val')}><Icon id="val" size={17}/>无畏契约 · 极速模式</button>
            : consent && <button className="secondary" onClick={()=>open('warm')}><Timer size={15}/>反应热身</button>}
          <button className="secondary" onClick={next}>
            {!consent?'模拟全员同意':state==='updating'?'模拟更新完成':state==='check'?'重新检查机位':'撤销共享'}
          </button>
          {consent&&!checked&&<button className="text" onClick={()=>{share(false);set('updating')}}>撤销共享</button>}
        </div>
        <small>演练使用预设机位，无需真实授权。临时小队仅用于沟通，每个人都要自行启动、登录和在游戏内组队。</small>
      </div>
    </div>
  </details>
}
