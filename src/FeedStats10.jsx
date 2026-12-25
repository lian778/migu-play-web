import React, { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import './feed-stats10.css'

const changed = 'migu:feed-stats'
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
  if (!['view', 'open', 'claim'].includes(event) || item?.id == null) return
  try {
    if (!sessionStorage.getItem('migu.key')) return
    const rows = readRows()
    const id = String(item.id)
    let row = rows.find((r) => r.id === id)
    if (!row) {
      row = {
        id,
        title: String(item.title || id),
        category: String(item.category || '其他'),
        partner: String(item.partner || ''),
        view: 0,
        open: 0,
        claim: 0,
      }
      rows.push(row)
    }
    if (event === 'view' && row.view) return
    row[event] += 1
    sessionStorage.setItem(storageKey(), JSON.stringify(rows))
    window.dispatchEvent(new Event(changed))
  } catch {
    // 不将数据写到其他位置。
  }
}

function Counts({ items }) {
  return ['view', 'open', 'claim'].map((key) => <td key={key}>{items.reduce((n, r) => n + r[key], 0)}</td>)
}

export function FeedStats10() {
  const [rows, setRows] = useState(readRows)
  const [expanded, expand] = useState(null)
  const [confirm, ask] = useState(false)
  useEffect(() => {
    const refresh = () => setRows(readRows())
    window.addEventListener(changed, refresh)
    return () => window.removeEventListener(changed, refresh)
  }, [])
  const groups = new Map()
  for (const row of rows) {
    if (!groups.has(row.category)) groups.set(row.category, [])
    groups.get(row.category).push(row)
  }
  const clear = () => {
    sessionStorage.removeItem(storageKey())
    setRows([])
    expand(null)
    ask(false)
  }
  return (
    <section className="feedStats10" aria-label="首页推广效果">
      <div className="mk-split">
        <h3>首页推广效果 · 当前标签页</h3>
        {rows.length > 0 &&
          (confirm ? (
            <div className="fs-clear">
              <button onClick={() => ask(false)}>取消</button>
              <button onClick={clear}>确认清空统计</button>
            </div>
          ) : (
            <button onClick={() => ask(true)}>清空统计</button>
          ))}
      </div>
      {rows.length ? (
        <table aria-label="首页推广分类统计，点击分类查看明细">
          <thead>
            <tr>
              <th scope="col">内容分类</th>
              <th scope="col">曝光条数</th>
              <th scope="col">点击次数</th>
              <th scope="col">领取或报名</th>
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
                    <th scope="row">
                      {row.title}
                      {row.partner && <small>{row.partner}</small>}
                    </th>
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
        <div className="mk-table mk-none">浏览首页下方的推荐内容后，这里会显示分类统计。</div>
      )}
      <p className="hint">
        仅统计本次会话的发现推荐，不计「进行中」或「我的礼包」回看。卡片可见一半计一次曝光，点击可重复计数。领取或报名按成功操作计，特权启用与加速订单另计。
      </p>
    </section>
  )
}
