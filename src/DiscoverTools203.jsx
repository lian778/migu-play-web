import React, { useLayoutEffect, useState } from 'react'
import { ArrowRight, Check, Search } from 'lucide-react'
import { Modal, Icon } from './base'
import { games, norm } from './data'

// The quick-launch deck above the feed changes height after measuring its
// columns. Anchor to the final position without overriding manual scrolling.
export function useFeedAnchor203(feed, restore) {
  useLayoutEffect(() => {
    let timer, frame, ro
    const stop = () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      ro?.disconnect()
    }
    function align() {
      stop()
      if (!feed.current || location.hash !== '#discover') return
      const offset = history.state?.feedOffset || 0
      const jump = () => {
        if (!feed.current || location.hash !== '#discover') return
        const { top } = feed.current.getBoundingClientRect()
        if (Math.abs(top + offset) > 1) window.scrollBy({ top: top + offset, behavior: 'instant' })
      }
      jump()
      frame = requestAnimationFrame(jump)
      ro = new ResizeObserver(jump)
      for (const node of feed.current.parentElement.children) ro.observe(node)
      timer = setTimeout(stop, 1600)
    }
    function onChange() {
      restore()
      if (location.hash === '#discover') align()
      else stop()
    }
    align()
    const keys = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    keys.forEach((name) => window.addEventListener(name, stop, { passive: true, capture: true }))
    window.addEventListener('hashchange', onChange)
    window.addEventListener('migu-feed-align', align)
    return () => {
      stop()
      keys.forEach((name) => window.removeEventListener(name, stop, true))
      window.removeEventListener('hashchange', onChange)
      window.removeEventListener('migu-feed-align', align)
    }
  }, [])
}

export function GameFilter203({ entries, active, close, choose }) {
  const [search, type] = useState('')
  const query = norm(search)
  const rows = entries.filter(([id]) => {
    const g = games[id]
    return [g.name, g.en, g.id, ...(g.alias || [])].some((t) => norm(t).includes(query))
  })
  return (
    <Modal wide="filterPanel203" title="按游戏筛选" onClose={close}>
      <label className="search203">
        <Search size={17} />
        <input
          autoFocus
          type="search"
          aria-label="搜索发现中的游戏"
          placeholder="输入游戏名或简称"
          value={search}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && rows.length) choose(rows[0][0])
          }}
        />
      </label>
      <div className="matches203" key={query}>
        {!query && (
          <button onClick={() => choose('')} aria-pressed={!active}>
            <span>全部游戏</span>
            {!active && <Check size={16} />}
          </button>
        )}
        {rows.map(([id, labels]) => (
          <button key={id} onClick={() => choose(id)} aria-pressed={id === active}>
            <Icon id={id} size={33} />
            <span>
              {games[id].name}
              <small>{[...labels].join(' · ')}</small>
            </span>
            {id === active ? <Check size={16} /> : <ArrowRight size={15} />}
          </button>
        ))}
        {!rows.length && (
          <p>
            当前分类下没找到这款游戏。<button onClick={() => type('')}>清除搜索</button>
          </p>
        )}
      </div>
    </Modal>
  )
}
