import React, { useState } from 'react'
import { useApp } from './base'
import { ChevronRight } from 'lucide-react'
import './feed-stats10.css'

const claims = new Map()
function record(token, event, id) {
  const send = () =>
    fetch('/api/feed203', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player': token },
      body: JSON.stringify({ event, id }),
      keepalive: true,
      signal: AbortSignal.timeout(4000),
    }).catch(() => {})
  // A fast redeem can otherwise arrive before the claim. Don't hold up the UI.
  if (event === 'redeem' && claims.has(id)) claims.get(id).then(send)
  else if (event === 'claim')
    claims.set(
      id,
      send().finally(() => claims.delete(id)),
    )
  else send()
}

const storageKey = () => 'migu.feed10.' + sessionStorage.getItem('migu.key')

function readRows() {
  try {
    const rows = JSON.parse(sessionStorage.getItem(storageKey()) || '[]')
    return Array.isArray(rows) ? rows.filter((r) => r && typeof r.id === 'string') : []
  } catch {
    return []
  }
}

// 暴露给首页的本机记录入口。统计不可用时仍可继续浏览和领取。
export function trackFeed10(event, item) {
  if (!['view', 'open', 'claim', 'redeem'].includes(event) || item?.id == null) return
  try {
    const token = sessionStorage.getItem('migu.key')
    if (!token) return
    const id = String(item.id)
    const rows = readRows()
    let row = rows.find((r) => r.id === id)
    if (event === 'redeem' && !row?.claim) return
    if (!row) {
      row = {
        id,
        title: String(item.title || id),
        category: String(item.category || '其他'),
        partner: String(item.partner || ''),
        view: 0,
        open: 0,
        claim: 0,
        redeem: 0,
      }
      rows.push(row)
    }
    // An intentional open (including a direct claim) before one second still qualifies.
    if (event === 'open' && !row.view) {
      record(token, 'view', id)
      row.view = 1
    }
    if (event !== 'open' && row[event]) return
    record(token, event, id)
    row[event] = (row[event] || 0) + 1
    sessionStorage.setItem(storageKey(), JSON.stringify(rows))
  } catch {
    // 不将数据写到其他位置。
  }
}

function Counts({ items }) {
  const offer = items.some((r) => r.category === '游戏活动' || r.category === '服务礼包')
  return ['view', 'open', 'claim', 'redeem'].map((key) => (
    <td key={key}>
      {!offer && (key === 'claim' || key === 'redeem') ? '—' : items.reduce((n, row) => n + row[key], 0)}
    </td>
  ))
}

export function FeedStats10() {
  const { commerce } = useApp()
  const rows = commerce.feedStats203 || []
  const [expanded, expand] = useState(null)
  const groups = new Map()
  for (const row of rows) {
    if (!groups.has(row.category)) groups.set(row.category, [])
    groups.get(row.category).push(row)
  }
  return (
    <section className="feedStats10" aria-label="首页推广效果">
      <div className="mk-split">
        <h3>发现页互动</h3>
        <small>本店演示 · {commerce.offline ? '同步已暂停' : '本次服务启动以来'}</small>
      </div>
      {rows.length ? (
        <table aria-label="首页推广分类统计，点击分类查看明细">
          <thead>
            <tr>
              <th scope="col">内容分类</th>
              <th scope="col">曝光</th>
              <th scope="col">点击</th>
              <th scope="col">领取或报名</th>
              <th scope="col">兑换</th>
            </tr>
          </thead>
          {[...groups].map(([name, items]) => (
            <tbody key={name}>
              <tr>
                <th scope="row">
                  <button
                    aria-expanded={expanded === name}
                    onClick={() => expand(expanded === name ? null : name)}
                  >
                    <ChevronRight size={14} />
                    {name}
                  </button>
                </th>
                <Counts items={items} />
              </tr>
              {expanded === name &&
                items.map((row) => (
                  <tr key={row.id} className="fs-item">
                    <th scope="row">{row.title}</th>
                    <Counts items={[row]} />
                  </tr>
                ))}
            </tbody>
          ))}
          <tfoot>
            <tr>
              <th scope="row">合计</th>
              <Counts items={rows} />
            </tr>
          </tfoot>
        </table>
      ) : (
        <div className="mk-table mk-none">
          {commerce.offline
            ? '暂时无法同步发现页数据'
            : commerce.feedStats203
              ? '玩家浏览首页的发现内容后，这里会显示各类互动。'
              : '正在同步…'}
        </div>
      )}
      <p className="hint">
        汇总连接本机服务的玩家端记录，重启清空，不用于结算。卡片至少一半连续可见 1
        秒，或主动打开、直接领取，计一次曝光。每次上机按内容去重，点击按次计。
        在发现页领取或报名后，后续成功兑换才计入。领取、报名和兑换各计一次。门店挑战、特权生效和加速订单另计。
      </p>
    </section>
  )
}
