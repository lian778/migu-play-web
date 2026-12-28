import React from 'react'
import { useApp, Avatar } from './base'
import {
  ChevronRight,
  Settings2,
  ChartNoAxesColumn,
  Monitor,
  Link2,
  ReceiptText,
  Wallet,
  Cloud,
  Gamepad,
  Gift,
  LogOut,
} from 'lucide-react'
import { Identity16 } from './Identity16'
import { MyEvents17 } from './Events17'
import { useWallet20, useRewards20 } from './Gifts20'
import { SyncStatus17 } from './Billing17'
import { GameSettings17 } from './GameSettings17'
import { ownedGames } from './accountData'

import { Overview, Saves } from './MyPC'
import { ServiceNav17 } from './ServiceNav17'
import { PoolPanel } from './Pool'
export function MyHub17({ children }) {
  const { page, nav } = useApp()
  if (page === 'space/install')
    return (
      <div className="page servicePage">
        <ServiceNav17 active="tools" />
        <PoolPanel />
      </div>
    )
  const tabs = [
    ['space', '概览'],
    ['space/games', '游戏设置'],
    ['space/windows', '桌面与存档'],
    ['space/rewards', '本店活动'],
    ['space/account', '个人信息'],
  ]
  const current =
    page === 'space/saves' ? 'space/windows' : page === 'space/preferences' ? 'space/account' : page
  return (
    <div className="page pc-area my17">
      <div className="head17">
        <h1>我的</h1>
        <SyncStatus17 />
      </div>
      <div className="rail17" aria-label="我的分区">
        {tabs.map(([key, title]) => (
          <button key={key} aria-current={key === current ? 'page' : undefined} onClick={() => nav(key)}>
            {title}
          </button>
        ))}
      </div>
      {page === 'space' && <Overview17 />}
      {page === 'space/games' && <GameSettings17 />}
      {page === 'space/rewards' && <MyEvents17 />}
      {current === 'space/windows' && (
        <>
          <div className="toggle17 mydesktop17">
            {[
              ['space/windows', 'Windows 桌面'],
              ['space/saves', '游戏存档'],
            ].map(([k, t]) => (
              <button key={k} aria-pressed={page === k} onClick={() => nav(k)}>
                {t}
              </button>
            ))}
          </div>
          {page === 'space/saves' ? <Saves /> : <Overview />}
        </>
      )}
      {current === 'space/account' && <Info17>{children}</Info17>}
    </div>
  )
}
function Overview17() {
  const { data, pref, open, nav, events17: s, billing17: b } = useApp()
  const viewWallet = useWallet20()
  const { states } = useRewards20()
  const ready = Object.values(states).filter((stage) => stage === 'ready').length
  const linked = ownedGames(pref).filter((g) => !g.demo)
  const saved = new Set([...Object.keys(pref.games17 || {}), ...Object.keys(pref.display8 || {})])
  const balance = s.offline || s.loading ? '—' : '¥ ' + (s.balance / 100).toFixed(2)
  return (
    <>
      {linked.length ? (
        <button className="linked17" onClick={() => nav('records')}>
          <Avatar player={data.me} size={52} />
          <div>
            <h3>{data.me.name}</h3>
            <small>已导入 {linked.length} 款游戏 · 查看累计时长</small>
          </div>
          <ChevronRight />
        </button>
      ) : (
        <Identity16>
          <button className="featured16" onClick={() => nav('records')}>
            模拟档案
            <ChevronRight size={13} />
          </button>
        </Identity16>
      )}
      <div className="myColumns17">
        <section>
          <h3>我的资产</h3>
          <div className="list17">
            <Row17
              glyph={Wallet}
              label="活动网费"
              tone="green"
              value={balance}
              onClick={() => nav('space/rewards')}
            />
            <Row17
              glyph={Gift}
              label="我的礼包"
              tone="gold"
              value={ready ? ready + ' 份待兑换' : ''}
              onClick={viewWallet}
            />
            <Row17 glyph={Gamepad} label="游戏数据与成就" tone="blue" onClick={() => nav('records')} />
            <Row17 glyph={ChartNoAxesColumn} label="游戏报告" tone="purple" onClick={() => nav('reports')} />
            <Row17 glyph={ReceiptText} label="我的订单" tone="gold" onClick={() => nav('mall/orders')} />
          </div>
        </section>
        <section>
          <h3>我的设置</h3>
          <div className="list17">
            <Row17
              glyph={Settings2}
              label="游戏设置"
              value={saved.size ? saved.size + ' 款已保存' : '画面、操作与启动'}
              tone="blue"
              onClick={() => nav('space/games')}
            />
            <Row17 glyph={Monitor} label="Windows 桌面" tone="purple" onClick={() => nav('space/windows')} />
            <Row17 glyph={Cloud} label="游戏存档" tone="green" onClick={() => nav('space/saves')} />
            <Row17
              glyph={Link2}
              label="关联游戏库"
              tone="gold"
              value="Steam / WeGame"
              onClick={() => open('accounts')}
            />
          </div>
        </section>
      </div>
      <div className="myFooter17">
        <span>
          {b.member}　·　{b.seat} 号机　·　计费账号自动绑定（演示）
        </span>
        <button onClick={() => open('billing17')}>
          上机信息 <ChevronRight size={14} />
        </button>
      </div>
    </>
  )
}
function Info17({ children }) {
  const { pref, open, data, billing17: b } = useApp()
  return (
    <div className="account17">
      <div className="linked17">
        <Avatar player={data.me} size={52} />
        <div>
          <h3>{data.me.name}</h3>
          <small>{b.member} · 计费会员（演示）</small>
        </div>
        <button className="secondary" onClick={() => open('profile')}>
          编辑资料
        </button>
      </div>
      <div className="list17">
        <Row17
          glyph={Monitor}
          label="当前机位"
          tone="green"
          value={b.seat + ' 号机 · 自动绑定'}
          onClick={() => open('billing17')}
        />
        <Row17
          glyph={Link2}
          label="关联游戏库"
          tone="blue"
          value={Object.keys(pref.gameAccounts || {}).length ? '管理关联' : '未关联'}
          onClick={() => open('accounts')}
        />
      </div>
      {children}
      <p className="hint">配置按计费账号自动同步。外部平台清单和本机报告只保留到本次下机。</p>
      <button className="secondary" onClick={() => open('billing17')}>
        <LogOut size={16} /> 下机
      </button>
    </div>
  )
}
function Row17({ glyph: I, label, value, onClick, tone }) {
  return (
    <button className={'myRow17 tint17-' + tone} onClick={onClick}>
      <i>
        <I size={18} />
      </i>
      <b>{label}</b>
      <span>{value}</span>
      <ChevronRight size={16} />
    </button>
  )
}
