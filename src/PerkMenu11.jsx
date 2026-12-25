import React, { useEffect, useId, useRef, useState } from 'react'
import { ChevronRight, Crown } from 'lucide-react'
import { useApp } from './base'
import { games } from './data'
import { quickArt } from './quickArt'
import { passGames, perksFor } from './Perks'
import './perk-menu11.css'

export function PerkMenu11() {
  const { commerce, covered, nav, open } = useApp()
  const [mode, setMode] = useState(null)
  const root = useRef(null)
  const trigger = useRef(null)
  const leave = useRef()
  const id = useId()
  const expanded = !!mode && !covered
  const peek = () => {
    clearTimeout(leave.current)
    if (!covered) setMode((value) => value || 'peek')
  }
  const dismiss = () => {
    clearTimeout(leave.current)
    setMode(null)
  }
  useEffect(() => {
    if (covered) dismiss()
    if (!expanded) return
    const outside = (e) => {
      if (!root.current?.contains(e.target)) dismiss()
    }
    const escape = (e) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      if (root.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true })
      dismiss()
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    window.addEventListener('blur', dismiss)
    const scroll = () => {
      if (mode === 'peek' || trigger.current?.getBoundingClientRect().bottom < 0) dismiss()
    }
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      clearTimeout(leave.current)
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('blur', dismiss)
      window.removeEventListener('scroll', scroll)
    }
  }, [expanded, covered, mode])

  const privileges = passGames
    .map((game) => ({ game, ...perksFor(commerce, game) }))
    .filter((p) => p.available)
  const state = commerce.pass17
  return (
    <div
      ref={root}
      className="perk-menu11"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') peek()
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse' || mode !== 'peek') return
        leave.current = setTimeout(() => {
          if (!root.current?.querySelector(':focus-visible'))
            setMode((value) => (value === 'peek' ? null : value))
        }, 150)
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="perk-trigger11"
        aria-label="网吧特权"
        aria-expanded={expanded}
        aria-controls={expanded ? id : undefined}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) peek()
        }}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown') return
          e.preventDefault()
          setMode('selected')
          requestAnimationFrame(() => root.current?.querySelector('.perk-row11')?.focus())
        }}
        onClick={() => (mode === 'selected' ? dismiss() : setMode('selected'))}
      >
        <Crown size={16} />
        网吧特权
      </button>
      {expanded && (
        <div className="perk-anchor11">
          <section id={id} className="perk-panel11" aria-label="本店游戏特权">
            <div className="perk-heading11">
              <strong>本店游戏特权</strong>
              {privileges.length > 0 && <span className="subCount17">{privileges.length} 款</span>}
              <button
                onClick={() => {
                  dismiss()
                  nav('perks')
                }}
              >
                全部权益
                <ChevronRight size={14} />
              </button>
            </div>
            {!privileges.length ? (
              <p className="hint" role="status">
                {state?.offline
                  ? '门店包月信息暂不可用'
                  : state?.revision == null
                    ? '正在同步门店包月清单…'
                    : '本店暂未开通包月特权'}
              </p>
            ) : (
              <p className="subSummary17">全店包月 · 登录游戏后自动享受 · 演示</p>
            )}
            {privileges.map(({ game, details, tier }) => (
              <button
                key={game}
                className="perk-row11"
                data-game={game}
                onClick={() => {
                  dismiss()
                  open('pass17', game)
                }}
              >
                <img width="39" height="39" alt="" src={quickArt[game] || games[game].icon} />
                <span>
                  <b>
                    {games[game].name}
                    <em>{game === 'lol' ? tier + '档' : game === 'naraka' ? 'Steam 版' : '国服'}</em>
                  </b>
                  <small>{details.slice(0, 3).join(' · ')}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
            {privileges.some((p) => p.skins) && (
              <button
                className="perk-skins11"
                onClick={() => {
                  dismiss()
                  open('skins')
                }}
              >
                <span>
                  {[4, 0, 9].map((i) => (
                    <img key={i} src={'/art/perks/' + i + '.jpg'} alt="" />
                  ))}
                </span>
                查看本期轮换皮肤
                <ChevronRight size={15} />
              </button>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
