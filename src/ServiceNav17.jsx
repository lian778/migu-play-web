import React from 'react'
import { Info } from 'lucide-react'
import { useApp } from './base'
export function ServiceNav17({ active, about, game, count, children }) {
  const { nav } = useApp()
  const rows = [
    ['featured', '精选'],
    ['stats', '战绩查询'],
    ['play', '游戏陪玩'],
    ['rent', '游戏租号'],
    ['tools', '游戏工具'],
    ['orders', '我的订单'],
  ]
  return (
    <>
      <div className="head17">
        <h1>服务中心</h1>
        <div className="headerActions18">
          {children}
          {about && active !== 'orders' && (
            <button className="text" aria-label="服务说明" onClick={() => about(true)}>
              <Info size={15} />
              <span>服务说明</span>
            </button>
          )}
        </div>
      </div>
      <div className="rail17 serviceNav18" aria-label="服务中心分区">
        {rows.map(([id, title]) => (
          <button
            key={id}
            aria-current={id === active ? 'page' : undefined}
            onClick={() =>
              nav(
                id === 'featured'
                  ? 'services'
                  : id === 'stats'
                    ? 'services/stats' + (game ? '/' + game : '')
                    : id === 'tools'
                      ? 'services/tools'
                      : 'mall/' + id + (game && id !== 'orders' ? '/' + game : ''),
              )
            }
          >
            {title}
            {id === 'orders' && count > 0 ? <small> {count}</small> : null}
          </button>
        ))}
      </div>
    </>
  )
}
