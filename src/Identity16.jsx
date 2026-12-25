import React, { useState } from 'react'
import { Crown, MapPin, ChevronRight, Clock3, Info } from 'lucide-react'
import { useApp, Avatar, Modal, Icon } from './base'
import { games } from './data'
import { historyRows, played, progressInfo } from './recordSeed'

const library = [
  ['steam2358720', 268],
  ['steam1551360', 248],
  ['steam1426210', 198],
  ['steam413150', 48],
]
const items = [
  ['val', 868, '枪械皮肤'],
  ['lol', 608, '英雄皮肤'],
  ['cs2', 315, '武器外观'],
  ['delta', 128, '外观套装'],
]
const sum = (rows) => rows.reduce((n, [, price]) => n + price, 0)
const yuan = (n) => '¥' + n.toLocaleString('zh-CN')
const value = yuan(sum(library) + sum(items))
const summary = progressInfo(historyRows)
const duration = (n) => Math.floor(n / 60) + ' 小时 ' + (n % 60) + ' 分'
const areas = ['本店', '南京市']
const tierNames = [
  ['本店传奇', '门店王牌', '开黑主力', '常驻玩家'],
  ['金陵传说', '金陵高手', '城市精英', '江畔新星'],
]
const nicknames = [
  '时光机',
  '风之谷',
  '晚风',
  '小北',
  '云中鸽',
  '闪电猫',
  '半杯青柠',
  '星尘',
  '江心洲',
  '黑糖',
  '砂糖橘',
  '银河来信',
]
// Both boards share the same cross-platform play time. Peer ranks and counts belong to the sample profile only.
function standing(area, days) {
  const minutes = historyRows.reduce((n, r) => (r.id === 'gta6' ? n : n + played(r, days)), 0)
  const [place, count, gap] = (
    days === 7
      ? [
          [7, 126, 19],
          [283, 8290, 3],
        ]
      : [
          [12, 162, 32],
          [637, 9432, 6],
        ]
  )[area]
  const fraction = place / count
  return {
    minutes,
    place,
    count,
    gap,
    title: tierNames[area][fraction <= 0.01 ? 0 : fraction <= 0.05 ? 1 : fraction <= 0.1 ? 2 : 3],
  }
}
function Wallet({ close }) {
  return (
    <Modal title="账号参考价值" wide="wallet16" onClose={close}>
      <div className="money16">{value}</div>
      <p className="desc">
        按这份演示档案重新购入游戏和外观的示例预算。所有金额均为演示假设，不代表实际消费、账号售价或可提现金额。
      </p>
      {[
        [library, '游戏本体'],
        [items, '游戏内外观'],
      ].map(([rows, label]) => (
        <section key={label}>
          <h4>
            {label}
            <strong>{yuan(sum(rows))}</strong>
          </h4>
          {rows.map(([id, amount, cat]) => (
            <div key={id}>
              <Icon id={id} size={26} />
              <span>
                {games[id].name}
                {cat ? ' · ' + cat : ''}
              </span>
              <b>{yuan(amount)}</b>
            </div>
          ))}
        </section>
      ))}
      <small>免费游戏本体、临时特权、租赁和概念游戏均不计价。未读取你的真实账号资产。</small>
    </Modal>
  )
}
function Neighbors({ initial, close }) {
  const [area, change] = useState(initial)
  const [days, period] = useState(7)
  const { data } = useApp()
  const { minutes, place, count, gap, title } = standing(area, days)
  const board = [-2, -1, 0, 1, 2].map((i) => ({
    id: place + i,
    name: i ? nicknames[(place + i) % nicknames.length] : data.me.name,
    time: minutes - i * gap,
  }))
  return (
    <Modal title="游玩时长榜" wide="neighbors16" onClose={close}>
      <div className="boardSwitch16">
        {[
          [areas, area, change],
          [[7, 30], days, period],
        ].map(([list, selected, set], i) => (
          <div key={i}>
            {list.map((label, j) => (
              <button
                key={label}
                aria-pressed={selected === (i ? label : j)}
                onClick={() => set(i ? label : j)}
              >
                {i ? '近 ' + label + ' 天' : label}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="myRank16">
        <div>
          <strong>#{place}</strong>
          <span> / {count.toLocaleString()} 人</span>
        </div>
        <b>{title}</b>
      </div>
      <p className="desc">
        你在{areas[area]}排前 {((100 * place) / count).toFixed(1)}%，与上一名相差 {gap} 分钟。
      </p>
      <section aria-label="排名相近的玩家">
        {board.map((r) => (
          <div key={r.id} className={r.id === place ? 'mine' : ''}>
            <span>#{r.id}</span>
            <b>
              {r.name}
              {r.id === place ? '（我）' : ''}
            </b>
            <time>{duration(r.time)}</time>
          </div>
        ))}
      </section>
      <small>
        演示榜单 · 南京市为示例地区。按跨平台记录汇总，剔除概念游戏。称号按前 1%、5%、10%
        及其他分档，榜单仅展示附近名次。
      </small>
    </Modal>
  )
}
export function Identity16({ children }) {
  const { data } = useApp()
  const [view, set] = useState(null)
  const close = () => set(null)
  return (
    <section className="identity16">
      <div className="profile16">
        <div className="name16">
          <Avatar player={data.me} size={42} />
          <div>
            <h3>{data.me.name}</h3>
            <span>跨平台游戏档案</span>
          </div>
        </div>
        <button className="worth16" onClick={() => set('value')}>
          <span>
            账号参考价值 <Info size={14} />
          </span>
          <strong>
            {value}
            <ChevronRight size={20} />
          </strong>
        </button>
        <div className="totals16">
          <span>
            <b>{summary.games}</b> 款游戏
          </span>
          <span>
            <b>{summary.hours}</b> 小时
          </span>
          <span>
            <b>{summary.earned}</b> 项成就
          </span>
        </div>
        {children}
      </div>
      <div className="standing16">
        <h3>
          <Clock3 size={16} />
          游玩时长榜 <small>近 7 天 · 演示</small>
        </h3>
        {areas.map((label, i) => {
          const { place, count, title } = standing(i, 7),
            I = i ? MapPin : Crown
          return (
            <button key={label} onClick={() => set(i)}>
              <I size={19} />
              <span>
                {label}
                <small>{title}</small>
              </span>
              <strong>#{place}</strong>
              <small>/ {count.toLocaleString()}</small>
              <ChevronRight size={15} />
            </button>
          )
        })}
      </div>
      {view === 'value' ? (
        <Wallet close={close} />
      ) : view !== null ? (
        <Neighbors initial={view} close={close} />
      ) : null}
    </section>
  )
}
