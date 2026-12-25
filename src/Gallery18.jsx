import React from 'react'
import { ChevronRight, ChevronDown, Star, Gamepad2, Ticket } from 'lucide-react'
import { useApp, Icon } from './base'
import { games } from './data'
import { Desk9 } from './Desk9'
import { listings, mallGames } from './providerData'
import { skinSets } from './skinSets10'
import { sortFeatured16 } from './ShopFaces16'
import { nextSlot18 } from './servicePicks18'
import './services18.css'

export function Picker18({ game, choose }) {
  return (
    <label className="pickGame18">
      {game ? <Icon id={game} size={18} /> : <Gamepad2 size={17} />}
      {games[game]?.name || '全部游戏'}
      <ChevronDown size={14} />
      <select aria-label="按游戏查看服务" value={game} onChange={(e) => choose(e.target.value)}>
        <option value="">全部游戏</option>
        {mallGames.map((k) => (
          <option key={k} value={k}>
            {games[k].name}
          </option>
        ))}
      </select>
    </label>
  )
}

const headlines = {
  p1: '下路双排，辅助补位',
  p2: '一起练急停和预瞄',
  p13: '一起跑航天基地',
  p7: '组队开麦做任务',
  p17: '一起练常用烟位',
  p3: '双排练身法和连招',
  p5: '海岛新手双排',
}
const featuredGear = {
  r4: '蝴蝶刀 · 渐变之色',
  r1: '幻影 · 全息波普',
  r14: '幻影 · 离子武器',
  r21: '幻影 · RGX 11z Pro',
  r10: 'AK-47 · 二西莫夫',
}
function picture(i, featured) {
  if (i.kind === 'play') return '/hosts/' + i.id.slice(1) + '.jpg'
  if (skinSets[i.id]) return skinSets[i.id].art[0]
  const g = games[i.game]
  if (featured) return g.art
  if (i.game === 'lol') {
    const skin = { r0: 0, r7: 7, r12: 9, r19: 6 }[i.id]
    return '/art/perks/' + skin + '.jpg'
  }
  const shot = [0, 3, 1, 2][Math.floor(Number(i.id.slice(1)) / 6)] - 1
  return g.shots[shot] || g.art
}

function Product18({ item: i, offer, featured, select, time }) {
  const play = i.kind === 'play',
    gear = skinSets[i.id]
  const length = i.minimum || 1
  const cost = i.price * length - offer.value
  const first = !!offer.value
  const discount = first && !offer.active
  const click = () => {
    if (discount) offer.claim()
    select(i, time)
  }
  const name = play ? i.name : featuredGear[i.id] || i.name
  const game = games[i.game].name
  const charge = length === 1 ? '小时' : length + ' 小时'
  const offerCopy = discount ? '领券后' : first ? '券后' : ''
  const displayTime = play ? (time === '现在' ? '可立即约' : time) : i.voice
  const full = play ? headlines[i.id] || i.type : name
  const title =
    game +
    ' · ' +
    name +
    ' · ' +
    (featured && play ? full : i.type) +
    '，' +
    displayTime +
    '，' +
    offerCopy +
    ' ¥' +
    cost +
    ' / ' +
    charge
  if (!featured)
    return (
      <button
        className={'pick18 ' + (gear ? 'pickGear18' : '')}
        onClick={click}
        aria-label={title}
        data-service={i.id}
      >
        <span className="pict18">
          <img src={picture(i)} alt="" />
        </span>
        <span className="spec18">
          <b>{name}</b>
          <small>
            {game} · {play ? i.type : i.voice}
          </small>
        </span>
        <span className="linePrice18">
          <b>
            ¥{cost}
            <small> / {charge}</small>
          </b>
          <small>{offerCopy || displayTime}</small>
        </span>
        <ChevronRight size={14} />
      </button>
    )
  return (
    <button
      onClick={click}
      data-service={i.id}
      aria-label={title}
      className={'mainPick18 ' + (play ? 'friendly18' : gear ? 'armory18' : 'collection18')}
    >
      <img className="cover18" src={picture(i, true)} alt="" />
      <span className="aboutPick18">
        <span className="pickCaption18">
          <Icon id={i.game} size={22} />
          {game}
          <i /> {displayTime}
        </span>
        <strong>{full}</strong>
        <span className="detailPick18">
          {play ? (
            <>
              {i.name}
              <Star size={12} fill="currentColor" />
              {i.rating}　{i.voice}
            </>
          ) : (
            i.intro
          )}
        </span>
        <span className="price18">
          <b>¥{cost}</b> / {charge}
          {first && (
            <span>
              <Ticket size={13} />
              {discount ? '首单减' : '已减'} ¥{offer.value}
            </span>
          )}
        </span>
        <span className="action18">
          {discount ? '领券' : ''}
          {play ? '预约' : '试租'}
          <ChevronRight size={15} />
        </span>
      </span>
    </button>
  )
}

function Picks18({ kind, game, orders, offers16, show }) {
  const { pref, nav } = useApp()
  const play = kind === 'play'
  const paused = pref.pausedServices?.[kind]
  const selected = sortFeatured16(
    listings[kind].filter((i) => !game || game === i.game),
    kind,
  )
    .map((item) => ({ item, time: nextSlot18(item, orders) }))
    .filter((x) => !!x.time)
  const link = 'mall/' + kind + (game ? '/' + game : '')
  const title = play ? '游戏陪玩' : '游戏租号'
  const all = play ? '全部陪玩' : '全部租号'
  return (
    <section className="picks18" aria-label={title + '精选'}>
      <div className="pickHeader18">
        <h2>{title}</h2>
        {!paused && (
          <button onClick={() => nav(link)}>
            {all}
            <ChevronRight size={15} />
          </button>
        )}
      </div>
      {paused || !selected.length ? (
        <div className="paused18">
          {paused ? title + '暂时停止接单' : play ? '当前暂无可预约档期' : '当前游戏暂无可租库存'}
          <button className="secondary" onClick={() => nav(paused ? 'mall/orders' : 'mall/' + kind)}>
            {paused ? '查看订单' : '查看其他游戏'}
          </button>
        </div>
      ) : (
        <div className="pickGroup18">
          {selected.slice(0, 3).map(({ item, time }, index) => (
            <Product18
              key={item.id}
              item={item}
              time={time}
              featured={index === 0}
              select={show}
              offer={offers16[kind]}
            />
          ))}
        </div>
      )}
    </section>
  )
}
export function Gallery18(props) {
  const { nav } = useApp()
  return (
    <div className="gallery18">
      <div className="pairs18">
        {['play', 'rent'].map((kind) => (
          <Picks18 key={kind} kind={kind} {...props} />
        ))}
      </div>
      <p className="note18">仅限成年人 · 照片为示意，商品和价格均为演示，不会实际扣款。</p>
      <div className="servicePage">
        <div className="pickHeader18">
          <h2>常用工具与应用</h2>
          <button onClick={() => nav('services/tools')}>
            更多工具
            <ChevronRight size={15} />
          </button>
        </div>
        <Desk9 />
      </div>
    </div>
  )
}
