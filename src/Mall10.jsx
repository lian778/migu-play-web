import { Showcase, sortFeatured16 } from './ShopFaces16'
import { skinSets } from './skinSets10'
import React, { useState } from 'react'
import {
  ChevronRight,
  Star,
  ChevronDown,
  Gamepad2,
  Users,
  Search,
  Crosshair,
  Crown,
  SlidersHorizontal,
} from 'lucide-react'
import { games, avatars } from './data'
import { Icon, Modal, Empty, useApp } from './base'
import { listings, mallGames, holdsCapacity } from './providerData'

// The extra facets are illustrative descriptions for the local sample listings.
const profiles = {
  p0: ['巅峰', '跑图教学'],
  p1: ['超凡大师', '下路辅助'],
  p2: ['超凡入圣', '枪法复盘'],
  p3: ['无间修罗', '双排身法'],
  p4: ['黄金大师', '战术报点'],
  p5: ['钻石', '海岛搜点'],
  p6: ['傲世宗师', '中野联动'],
  p7: ['黑鹰', '任务撤离'],
  p8: ['钻石', '入门指导'],
  p9: ['陨星', '三排补位'],
  p10: ['传奇之鹰', '残局复盘'],
  p11: ['铂金', '四排补位'],
  p12: ['华贵铂金', '上路对线'],
  p13: ['巅峰', '转点规划'],
  p14: ['铂金', '烟位补位'],
  p15: ['大师', '车队指挥'],
  p16: ['陨星', '基础连招'],
  p17: ['黄金新星', '道具教学'],
  p18: ['黑鹰', '团队报点'],
  p19: ['璀璨钻石', '大乱斗'],
  p20: ['白金', '载具驾驶'],
  p21: ['超凡入圣', '哨位防守'],
  p22: ['黄金大师', '地图教学'],
  p23: ['蚀月', '钩锁连招'],
  r12: ['璀璨钻石', '双系列典藏'],
  r13: ['黄金', '小队组排'],
  r14: ['超凡入圣', '武器收藏'],
  r15: ['传奇之鹰', '纪念收藏'],
  r16: ['大师', '载具收藏'],
  r17: ['无间修罗', '武器收藏'],
  r18: ['铂金', '赛季涂装'],
  r19: ['华贵铂金', '未来战士'],
  r20: ['白银精英', '休闲体验'],
  r21: ['钻石', '特工皮肤'],
  r22: ['铂金', '饰品收藏'],
  r23: ['黄金', '经典组排'],
  r0: ['流光翡翠', '未来战士系列'],
  r1: ['钻石', '特工套装'],
  r2: ['黑鹰', '赛季限定外观'],
  r3: ['陨星', '双排时装'],
  r4: ['黄金大师', '枪械收藏'],
  r5: ['钻石', '海岛车队'],
  r6: ['白金', '组排套组'],
  r7: ['荣耀黄金', '灵能特工系列'],
  r8: ['铂金', '干员套装'],
  r9: ['铂金', '赛季衣橱'],
  r10: ['黄金新星', '经典收藏'],
  r11: ['铂金', '赛季装扮'],
}
const offset = (time) => (({ '30 分钟后': 30, '1 小时后': 60, '2 小时后': 120 })[time] || 0) * 60000
export const starts = (i) =>
  i.kind === 'rent'
    ? ['分配后起算']
    : i.slot === '接单中'
      ? ['现在', '30 分钟后', '1 小时后']
      : ['30 分钟后', '1 小时后', '2 小时后']
export function availableAt(i, orders, time = '现在', length = '1 小时') {
  const active = orders.filter((o) => o.item === i.id && holdsCapacity(o))
  if (i.kind === 'rent') return Math.max(0, i.stock - active.length)
  if (!starts(i).includes(time)) return false
  const start = Date.now() + offset(time)
  return !active.some((o) => {
    const other = o.created + offset(o.time)
    return start < other + parseInt(o.length) * 3600000 && other < start + parseInt(length) * 3600000
  })
}
const skin = (n) => '/art/perks/' + n + '.jpg'
const leagueSkins = {
  r0: [0, 4, 3, 2, 5],
  r7: [7, 8, 9, 10, 11],
  r12: [9, 1, 3, 10, 4],
  r19: [6, 2, 0, 1, 4],
}
const champions = [
  '艾克',
  '锤石',
  '崔斯特',
  '菲奥娜',
  '凯特琳',
  '卢锡安',
  '潘森',
  '慎',
  '劫',
  '蔚',
  '维克托',
  '派克',
]
const gallery = (i) => {
  if (skinSets[i.id]) return skinSets[i.id].art
  if (i.game === 'lol') return leagueSkins[i.id].map(skin)
  const g = games[i.game]
  const images = [g.art, ...g.shots]
  const first = [0, 3, 1, 2][Math.floor(Number(i.id.slice(1)) / 6)]
  return [...images.slice(first), ...images.slice(0, first)]
}
export function Portrait({ item }) {
  const [failed, setFailed] = useState(false)
  return (
    <img
      className="m10-face"
      data-host={item.id}
      alt=""
      src={failed ? avatars[item.avatar] : '/hosts/' + item.id.slice(1) + '.jpg'}
      onError={() => setFailed(true)}
    />
  )
}
function Price({ i, action, offer }) {
  const mins = i.minimum || 1
  const price = i.price * mins - offer.value
  return (
    <div className="m10-pay">
      <b>¥{price}</b>
      <small>
        {offer.value ? (offer.active ? '券后 · ' : '首单 · ') : '/ '}
        {mins} 小时
      </small>
      <span>
        {action}
        <ChevronRight size={14} />
      </span>
    </div>
  )
}
function Listing({ i, show, available, later, offer }) {
  const play = i.kind === 'play'
  const [level, tag] = profiles[i.id]
  const gear = skinSets[i.id]
  const specialty = gear?.label || tag
  const galleryImages = play ? [] : gallery(i)
  return (
    <button
      className={'pm-card m10-' + i.kind}
      data-listing={i.id}
      onClick={() => show(i, play && !available ? later : null)}
    >
      <div className="m10-media">
        {play ? (
          <Portrait item={i} />
        ) : gear ? (
          <div className={'item-gear16 gear-' + i.id}>
            <img alt={gear.names[0]} src={gear.art[0]} />
            <span>
              {gear.art.slice(1).map((src, n) => (
                <img key={src} alt={gear.names[n + 1]} src={src} />
              ))}
            </span>
          </div>
        ) : i.game === 'lol' ? (
          <div className="m10-skins">
            {galleryImages.map((src) => (
              <img src={src} key={src} alt="" />
            ))}
          </div>
        ) : (
          <img className="m10-bg" alt="" src={galleryImages[0]} />
        )}
        <span className="m10-gname">
          <Icon id={i.game} size={19} />
          {games[i.game].name}
        </span>
        <span className={'m10-state' + (available ? ' ready' : '')}>
          <i />
          {play
            ? available
              ? '接单中'
              : later
                ? '可预约'
                : '已约满'
            : available
              ? '剩 ' + available + ' 个'
              : '暂无库存'}
        </span>
        {play ? (
          <div className="m10-name">
            <strong>{i.name}</strong>
            <span>
              <Star size={13} fill="currentColor" />
              {i.rating}
            </span>
            <em>已接 {i.count} 单</em>
          </div>
        ) : (
          <div className="m10-name">
            <strong>{i.voice}</strong>
            <em>{level}</em>
          </div>
        )}
      </div>
      <div className="m10-card-body">
        {play ? (
          <>
            <div className="m10-facets">
              <span>{level}</span>
              <span>{specialty}</span>
              <span>{i.voice}</span>
            </div>
            <p>{i.intro}</p>
          </>
        ) : (
          <>
            <div className="m10-title">
              <b>{gear ? gear.label + ' · 套装' : i.name}</b>
              <span>{i.type}</span>
            </div>
            <p>
              {gear
                ? gear.names
                    .slice(0, 3)
                    .map((n) => n.split(' |')[0].split(' ').at(-1))
                    .join(' · ')
                : i.intro}
            </p>
            <div className="m10-facets">
              <span>{gear ? gear.art.length + ' 款展示' : specialty}</span>
              <span>{i.minimum} 小时起租</span>
              {i.discount < 1 && <span className="m10-sale">4 小时 9 折</span>}
            </div>
          </>
        )}
        <Price
          i={i}
          offer={offer}
          action={
            play ? (available ? '约 TA 玩' : later ? '选时段' : '看详情') : available ? '选时长' : '看详情'
          }
        />
      </div>
    </button>
  )
}

export function ExtraInfo({ item: i, initialSlide = 0 }) {
  const [level, tag] = profiles[i.id]
  const gear = skinSets[i.id]
  const specialty = gear?.label || tag
  const [selected, choose] = useState(initialSlide)
  if (i.kind === 'play')
    return (
      <div className="m10-facets">
        <span>{level}</span>
        <span>{specialty}</span>
        <span>{i.voice}</span>
      </div>
    )
  const slides = gallery(i)
  return (
    <div className={gear ? 'm10-gallery has-gear10' : 'm10-gallery'}>
      <div className="m10-preview">
        <img src={slides[selected]} alt="商品示意图" />
      </div>
      <div>
        <b>{specialty}</b>
        <small>
          {i.voice} · {level} · {i.minimum} 小时起租
        </small>
        <small>
          {gear
            ? gear.names[selected]
            : i.game === 'lol'
              ? '外观预览 · ' + champions[leagueSkins[i.id][selected]]
              : '游戏画面示意'}
        </small>
        <div>
          {slides.map((src, n) => (
            <button
              key={src}
              aria-label={'预览第 ' + (n + 1) + ' 张'}
              aria-pressed={n === selected}
              onClick={() => choose(n)}
            >
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
function Match({ game, firstSlot, close, show }) {
  const [selected, pick] = useState(game || mallGames[0])
  const [mode, prefer] = useState('不限')
  const [slot, when] = useState('现在')
  const [budget, cost] = useState('不限')
  const [result, submit] = useState(false)
  const options = listings.play
    .filter(
      (i) =>
        i.game === selected &&
        firstSlot(i, slot) &&
        (mode === '不限' || mode === i.type) &&
        (budget === '不限' || i.price <= parseInt(budget)),
    )
    .sort((a, b) => Number(b.rating) - Number(a.rating))
  const row = (label, labels, value, onPick) => (
    <div className="pm-pick">
      <b>{label}</b>
      <div>
        {labels.map((x) => (
          <button key={x} aria-pressed={value === x} onClick={() => onPick(x)}>
            {x}
          </button>
        ))}
      </div>
    </div>
  )
  return (
    <Modal title={result ? '匹配结果' : '自助匹配'} onClose={close} wide="pm-modal">
      <div className="pm-box">
        {result ? (
          <>
            <p>
              {games[selected].name} · {slot} · {mode === '不限' ? '类型不限' : mode} ·{' '}
              {budget === '不限' ? '预算不限' : budget}
            </p>
            {options.length ? (
              options.map((i) => (
                <button
                  className="m10-result"
                  key={i.id}
                  onClick={() => {
                    close()
                    show(i, firstSlot(i, slot))
                  }}
                >
                  <Portrait item={i} />
                  <span>
                    <b>
                      {i.name} · {i.type}
                    </b>
                    <small>
                      {profiles[i.id].join(' · ')} · {i.rating} 分
                    </small>
                    <small>最早可约 · {firstSlot(i, slot)}</small>
                  </span>
                  <b>¥{i.price}/时</b>
                  <ChevronRight size={15} />
                </button>
              ))
            ) : (
              <p>目前没有符合全部条件的陪玩，可以调整开始时间或预算。</p>
            )}
            <button className="secondary" onClick={() => submit(false)}>
              调整需求
            </button>
          </>
        ) : (
          <>
            <div className="pm-pick">
              <b>想玩什么游戏</b>
              <div className="m10-choosegame">
                {mallGames.map((x) => (
                  <button key={x} aria-pressed={selected === x} onClick={() => pick(x)}>
                    <Icon id={x} size={22} />
                    {games[x].name}
                  </button>
                ))}
              </div>
            </div>
            {row('想怎么玩', ['不限', '娱乐开黑', '技术陪练', '新手带玩'], mode, prefer)}
            {row('开始时间', ['现在', '稍后预约'], slot, when)}
            {row('每小时预算', ['不限', '30 元以内', '40 元以内'], budget, cost)}
            <p>只匹配模拟陪玩档案。由你选人和确认订单，不会自动扣费。</p>
            <button className="primary" onClick={() => submit(true)}>
              立即匹配
            </button>
          </>
        )}
      </div>
    </Modal>
  )
}
export function Choices({ name, items, value, set }) {
  return (
    <label className="pm-select">
      <select aria-label={name} value={value} onChange={(e) => set(e.target.value)}>
        {items.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <ChevronDown size={14} />
    </label>
  )
}
export function Catalog({ play, gameId, game, choose, show, orders, offers16 }) {
  const { nav, pref } = useApp()
  const [expanded, toggle] = useState(false)
  const [mode, prefer] = useState('全部类型'),
    [sort, orderBy] = useState('推荐排序'),
    [now, online] = useState(false)
  const voiceLabel = play ? '全部口音' : '全部区服'
  const [voice, accent] = useState(voiceLabel),
    [price, budget] = useState('全部价格'),
    [word, query] = useState(''),
    [match, open] = useState(false)
  const eligible = listings[play ? 'play' : 'rent'].filter((i) => !game || game === i.game)
  const switchGame = (id) => {
    choose(id)
    prefer('全部类型')
    accent(voiceLabel)
    online(false)
    budget('全部价格')
    query('')
  }
  const available = (i) => availableAt(i, orders)
  const firstSlot = (i, preference = '稍后预约') =>
    starts(i).find(
      (time) => (preference === '现在' ? time === '现在' : time !== '现在') && availableAt(i, orders, time),
    )
  let visible = eligible.filter(
    (i) =>
      (mode === '全部类型' || mode === i.type) &&
      (!now || available(i)) &&
      (voice === voiceLabel || i.voice === voice) &&
      (price === '全部价格' || i.price <= parseInt(price)) &&
      [
        games[i.game].name,
        i.name,
        i.intro,
        i.type,
        i.voice,
        ...profiles[i.id],
        ...(leagueSkins[i.id] || []).map((n) => champions[n]),
        ...(skinSets[i.id]?.names || []),
        skinSets[i.id]?.label,
      ]
        .join(' ')
        .toLowerCase()
        .includes(word.trim().toLowerCase()),
  )
  if (sort === '推荐排序') {
    visible = sortFeatured16(visible, play ? 'play' : 'rent')
    visible.sort(
      (a, b) => Number(!!(available(b) || firstSlot(b))) - Number(!!(available(a) || firstSlot(a))),
    )
  }
  if (sort === '价格从低到高') visible.sort((a, b) => a.price - b.price)
  if (sort === '价格从高到低') visible.sort((a, b) => b.price - a.price)
  if (sort === '评分优先') visible.sort((a, b) => +b.rating - +a.rating)
  if (sort === '接单量优先') visible.sort((a, b) => b.count - a.count)
  if (sort === '库存优先') visible.sort((a, b) => available(b) - available(a))
  return (
    <>
      {!word &&
        mode === '全部类型' &&
        voice === voiceLabel &&
        price === '全部价格' &&
        !now &&
        sort === '推荐排序' && (
          <Showcase
            {...{ play, game, show }}
            offers={offers16}
            paused={pref.pausedServices}
            slotFor={(i) => starts(i).find((t) => availableAt(i, orders, t))}
          />
        )}
      <div className="m10-actions">
        <div className="pm-games">
          <button aria-pressed={!game} onClick={() => switchGame('')}>
            <Gamepad2 size={20} />
            全部游戏
          </button>
          {mallGames.map((id) => (
            <button key={id} aria-pressed={id === game} onClick={() => switchGame(id)}>
              <Icon id={id} size={27} />
              {games[id].name}
            </button>
          ))}
        </div>
        {play ? (
          <button className="m10-match" onClick={() => open(true)}>
            <Crosshair size={17} />
            自助匹配
          </button>
        ) : (
          <button className="m10-match gold" onClick={() => nav('perks')}>
            <Crown size={17} />
            先查免费特权
          </button>
        )}
      </div>
      {gameId && !mallGames.includes(gameId) && !game && (
        <p className="pm-note">{games[gameId]?.name} 暂无服务，已为你展示全部游戏。</p>
      )}
      <div className="pm-tools">
        <div>
          <label className="m10-search">
            <Search size={16} />
            <input
              type="search"
              aria-label="搜索商品"
              value={word}
              onChange={(e) => query(e.target.value)}
              placeholder={play ? '昵称、段位或擅长位置' : '区服、段位或皮肤'}
            />
          </label>
          <button className="pm-filter16" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
            <SlidersHorizontal size={14} />
            筛选
            {[mode !== '全部类型', voice !== voiceLabel, price !== '全部价格'].filter(Boolean).length || ''}
          </button>
          <button className="pm-online-toggle" onClick={() => online(!now)} aria-pressed={now}>
            <i />
            {play ? '仅看接单中' : '仅看有库存'}
          </button>
        </div>
        <div>
          <Choices
            name="排序"
            items={[
              '推荐排序',
              '价格从低到高',
              '价格从高到低',
              ...(play ? ['评分优先', '接单量优先'] : ['库存优先']),
            ]}
            value={sort}
            set={orderBy}
          />
        </div>
      </div>
      {expanded && (
        <div className="pm-more16">
          {' '}
          <Choices
            name="服务类型"
            items={['全部类型', ...new Set(eligible.map((i) => i.type))]}
            value={mode}
            set={prefer}
          />
          <Choices
            name={play ? '口音' : '区服'}
            items={[voiceLabel, ...new Set(eligible.map((i) => i.voice))]}
            value={voice}
            set={accent}
          />
          <Choices
            name="小时价格"
            items={['全部价格', ...(play ? [25, 30, 40] : [5, 7, 9]).map((x) => x + ' 元以内')]}
            value={price}
            set={budget}
          />
          <button
            className="pm-link"
            onClick={() => {
              switchGame(game)
              orderBy('推荐排序')
            }}
          >
            重置筛选
          </button>
        </div>
      )}
      <p className="pm-note pm-count16">
        <span aria-live="polite">
          <b>
            {visible.length} {play ? '位陪玩' : '款账号'}
          </b>
          {offers16[play ? 'play' : 'rent'].value > 0 ? '首单价 · 结算前可领券' : ''}
        </span>
        {play ? (
          <button className="pm-link" onClick={() => nav('lobby')}>
            <Users size={15} />
            同店免费组队
            <ChevronRight size={14} />
          </button>
        ) : (
          <button className="pm-link" onClick={() => nav('mall/orders')}>
            查看订单
            <ChevronRight size={14} />
          </button>
        )}
      </p>
      <div className="pm-grid">
        {visible.map((i) => (
          <Listing
            key={i.id}
            i={i}
            offer={offers16[i.kind]}
            show={show}
            available={available(i)}
            later={play && firstSlot(i)}
          />
        ))}
      </div>
      {!visible.length && (
        <Empty title="暂时没有符合条件的服务">
          <button className="secondary" onClick={() => switchGame('')}>
            清空筛选
          </button>
        </Empty>
      )}
      {match && <Match game={game} close={() => open(false)} show={show} firstSlot={firstSlot} />}
    </>
  )
}
