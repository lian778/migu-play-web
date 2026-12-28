import { EventTeaser17 } from './Events17'
import React, { useEffect, useState, useLayoutEffect, useRef } from 'react'
import {
  ArrowUp,
  ChevronRight,
  Crown,
  Gift,
  Trophy,
  Gamepad2,
  X,
  TicketCheck,
  Zap,
  RotateCcw,
} from 'lucide-react'
import { useApp, Icon } from './base'
import { games, catalog } from './data'
import { films } from './Movies'
import { FeedVideo11 } from './FeedVideo11'
import { passGames, perksFor, showReturnGift } from './Perks'
import { offers, coveredByStore, stages } from './offers'
import { trackFeed10 } from './FeedStats10'
import { progress15 } from './Pilot15'
import './feed10.css'
import { GiftPreview19, SkinPreview19 } from './FeedOffers19'
import { Reward10, giftItems20, useRewards20 } from './Gifts20'

const contest = '游戏活动',
  gift = '服务礼包',
  boost = '游戏加速',
  pass = '网吧特权',
  pick = '游戏推荐',
  ongoing = '进行中',
  mine = '我的礼包'
const types = { [boost]: Zap, [contest]: Trophy, [gift]: Gift, [pass]: Crown, [pick]: Gamepad2 }
const tabs = ['推荐', contest, gift, pass, pick, ongoing, mine]
const categories = { [boost]: 'boost', [contest]: 'event', [gift]: 'gift', [pass]: 'pass', [pick]: 'pick' }
const poster = (id = 'lol', n) => (n == null ? games[id].hero : games[id].shots[n])
const missions = [
  [
    'aim',
    'val',
    '无畏契约 · 极速对决',
    '完成 2 场极速模式，解锁准星主题包',
    '准星主题包',
    '报名后完成两场极速模式，无胜负要求。',
    '游戏厂商活动',
    0.78,
    '/art/val-friends.jpg',
    true,
  ],
  [
    'horizon',
    'steam1551360',
    '地平线 5 · 夜间竞速',
    '完赛任意一场公路赛，领赛车涂装包',
    '赛车涂装包',
    '报名后完成任意一场公路赛。使用本人的游戏账号参与，不限赛车级别。',
    '游戏厂商活动',
    0.7,
    poster('steam1551360'),
    true,
  ],
]
const samples = [
  ...missions.map(([id, game, title, sub, prize, rule, partner, ratio, art, ad]) => ({
    id,
    game,
    title,
    sub,
    prize,
    rule,
    partner,
    ratio,
    art,
    ad,
    category: contest,
  })),
  ...giftItems20,
]
const selected = [
  'steam2358720',
  'steam1091500',
  'steam1426210',
  'steam1245620',
  'steam1817070',
  'steam413150',
  'steam1174180',
  'steam553850',
  'steam2357570',
  'steam728880',
  'steam1086940',
  'steam582010',
  'steam646570',
  'steam814380',
  'steam1260320',
  'steam2246340',
  'steam1623730',
  'steam2379780',
]
const editorial = [...new Set([...selected, ...catalog.filter((g) => g.steam).map((g) => g.id)])]
  .filter((id) => games[id])
  .map((id, i) => {
    const g = games[id]
    return {
      id: 'game-' + id,
      game: id,
      category: pick,
      title: g.name,
      partner: g.developer || '游戏推荐',
      art: g.hero,
      sub: [g.tag, g.cap === 1 ? '单人体验' : g.cap === 2 ? '双人合作' : '多人同玩', g.pad ? '支持手柄' : '']
        .filter(Boolean)
        .join('  ·  '),
      ratio: [0.91, 0.7, 0.65, 0.84, 0.6][i % 5],
    }
  })
function specials(c, pref) {
  const promos = Object.fromEntries(samples.map((item) => [item.id, item]))
  for (const game of passGames) {
    const p = perksFor(c, game)
    if (!p.available) continue
    promos[game] = {
      id: 'pass-' + game,
      game,
      category: pass,
      partner: '门店特权',
      title:
        games[game].name +
        ' · ' +
        (game === 'val'
          ? '精选枪械皮肤'
          : game === 'lol'
            ? p.skins
              ? '英雄与轮换皮肤'
              : '全英雄体验'
            : game === 'delta'
              ? '轮换枪械外观'
              : 'Steam 网吧特权'),
      sub: '全店包月 · 登录自动享受',
      ratio: game === 'lol' ? 0.76 : 0.61,
      art: game === 'delta' ? '/art/v12/official/df-priv2.jpg' : poster(game, 1),
      skins: p.skins,
      shop: 'pass',
    }
  }
  const coupon = c.orders.find((o) => o.kind === 'event')
  const returning = c.pilot.order
  if (
    coupon ||
    (!c.offline &&
      c.enabled.event &&
      c.remaining >= offers.event.fee &&
      !offers.event.games.every((g) => coveredByStore(c.plan, g)))
  )
    promos.gta = {
      id: 'event-gta',
      game: 'gta6',
      category: contest,
      title: 'GTA VI · 存档体验',
      partner: '加速服务商',
      shop: 'event',
      status: coupon?.status,
      ad: true,
      sub: coupon ? stages[coupon.status] : '载入概念版存档，领 30 分钟加速券',
      ratio: 0.68,
      art: games.gta6.shots[0],
    }
  if (showReturnGift(pref, c))
    promos.revive = {
      id: 'return-lol',
      game: 'lol',
      category: contest,
      title: '英雄联盟 · 峡谷回归礼',
      partner: '游戏活动方',
      shop: 'revive',
      status: returning?.status,
      ad: true,
      sub: returning ? progress15(c.pilot) : '回归玩家完成一局，领下次上机 30 分钟券',
      ratio: 0.65,
      art: '/art/core/lol-hero.jpg',
    }
  const included = offers.boost.games.find((g) => coveredByStore(c.plan, g))
  if (included && c.enabled.boost && !c.offline)
    promos.boost = {
      id: 'boost-' + included,
      game: included,
      category: boost,
      title: games[included].name + ' · 本店包月加速',
      sub: '上机期间免费使用',
      partner: '加速服务商',
      shop: 'boost',
      ratio: 0.64,
      art: poster(included, 0),
    }
  const order = [
    'revive',
    0,
    'supply',
    'val',
    'lol',
    1,
    'aim',
    'fps',
    'delta',
    2,
    'gta',
    'gear',
    3,
    'battle',
    'naraka',
    4,
    'horizon',
    'boost',
    'apex',
    5,
  ]
  const first = order.map((k) => (typeof k === 'number' ? editorial[k] : promos[k])).filter(Boolean)
  // A new partner gift should always appear in 服务礼包 and 我的礼包, even without a featured slot.
  first.push(...giftItems20.filter((item) => !order.includes(item.id)))
  const priority = { 游戏特权: 'pass', 游戏活动: 'event', 包月加速: 'boost' }[c.highlight]
  const hero = first.find((x) => priority && x.shop === priority)
  return [...(hero ? [hero, ...first.filter((x) => x !== hero)] : first), ...editorial.slice(6)]
}

function Art10({ item }) {
  if (item.skins)
    return (
      <div className="album10">
        {[4, 9, 3].map((n) => (
          <img key={n} alt="" loading="lazy" src={'/art/perks/' + n + '.jpg'} />
        ))}
      </div>
    )
  return <img alt="" loading="lazy" src={item.art} />
}

function FeedCard({ item, stage, onShow, dismiss, personal, claim, height }) {
  const card = useRef(null)
  const { covered } = useApp()
  const { id, title, category, game, ratio, sub } = item
  const Type = types[category]
  const playable = category === pick && !!films[game]
  const Body = playable ? 'div' : 'button'
  const Poster = playable ? FeedVideo11 : 'div'
  const Caption = playable ? 'button' : 'div'
  const progress = { joined: '看进度', earned: '去用券', eligible: '看进度', qualified: '领机时' }
  const action = item.status
    ? progress[item.status] || '查看记录'
    : item.shop === 'boost'
      ? '查看服务'
      : stage === 'used'
        ? '已兑换'
        : stage === 'ready'
          ? '去兑换'
          : stage === 'joined'
            ? '看进度'
            : category === contest
              ? '参与活动'
              : category === pass
                ? '查看权益'
                : category === gift
                  ? '领礼包'
                  : '查看详情'
  useEffect(() => {
    if (personal || covered) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          entry.intersectionRatio >= 0.5 &&
          !document.hidden &&
          !document.querySelector('dialog[open]')
        ) {
          trackFeed10('view', item)
          stop()
        }
      },
      { threshold: 0.5 },
    )
    const observe = () => {
      observer.disconnect()
      if (!document.hidden && card.current) observer.observe(card.current)
    }
    function stop() {
      observer.disconnect()
      document.removeEventListener('visibilitychange', observe)
    }
    document.addEventListener('visibilitychange', observe)
    observe()
    return stop
  }, [id, personal, covered])
  const details = {
    onClick: (event) => {
      // The first click can switch this very button from claim to details.
      if (item.items && event.detail > 1) return
      onShow(item)
    },
    'aria-label': title + ' ' + action,
  }
  const status = personal && { joined: '已报名', ready: '待兑换', used: '已兑换' }[stage]
  return (
    <article
      ref={card}
      onKeyDown={(e) => {
        if (item.items && e.repeat && e.key === 'Enter') e.preventDefault()
      }}
      style={{ '--height19': height + 'px' }}
      className={'tile10 type-' + categories[category]}
      data-feed={id}
    >
      {item.items ? (
        <GiftPreview19 {...{ item, stage, details, personal, claim }} />
      ) : id === 'pass-val' ? (
        <SkinPreview19 {...{ item, details }} />
      ) : (
        <Body className="main-tile10" {...(!playable && details)}>
          <Poster className="poster10" style={{ aspectRatio: 1 / ratio }} {...(playable && { game })}>
            <Art10 item={item} />
            <span className="type10">
              <Type size={14} />
              {category}
              {status && ' · ' + status}
            </span>
            {item.ad && !personal && <small className="ad10">广告</small>}
          </Poster>
          <Caption className="caption10" {...(playable && details)}>
            <strong>{title}</strong>
            <p>{sub}</p>
            <div className="by10">
              <Icon id={game} size={21} />
              <span>{item.partner}</span>
              <b>
                {action}
                <ChevronRight size={13} />
              </b>
            </div>
          </Caption>
        </Body>
      )}
      {!personal && (
        <button
          className="dismiss10"
          title="隐藏本条推荐"
          aria-label={'隐藏' + title}
          onClick={() => dismiss(id)}
        >
          <X size={14} />
        </button>
      )}
    </article>
  )
}

// Each item goes to the shortest column. Its media area is reserved before lazy image loading.
function Masonry10({ items, ...props }) {
  const ref = useRef()
  const [width, setWidth] = useState(() => innerWidth * 0.8)
  useLayoutEffect(() => {
    const el = ref.current
    const resize = () => setWidth(el.clientWidth)
    const ro = new ResizeObserver(resize)
    resize()
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const n = width >= 1570 ? 5 : width >= 1100 ? 4 : width >= 755 ? 3 : width >= 520 ? 2 : 1
  const heaps = Array.from({ length: n }, () => ({ h: 0, items: [] }))
  for (const [index, entry] of items.entries()) {
    const item = index < n && n >= 3 ? { ...entry, ratio: 0.55 } : entry
    const heap = heaps.reduce((a, b) => (a.h <= b.h ? a : b))
    const cardWidth = (width - (n - 1) * (innerWidth <= 1200 ? 13 : 16)) / n
    const height =
      item.id === 'pass-val'
        ? Math.max(254, cardWidth * 0.78)
        : Math.max(180, cardWidth * item.ratio, item.items?.length === 2 ? 208 : 0)
    heap.items.push({ item, height })
    heap.h += height + 18
  }
  return (
    <div ref={ref} className="water10">
      {heaps.map((heap, i) => (
        <div key={i}>
          {heap.items.map(({ item, height }) => (
            <FeedCard height={height} key={item.id} item={item} stage={props.states[item.id]} {...props} />
          ))}
        </div>
      ))}
    </div>
  )
}
export function Feed10() {
  const { commerce: c, pref, open, nav, toast, slide, events17 } = useApp()
  const { states, hidden, save, advance: updateReward } = useRewards20()
  const [tab, setTab] = useState(() => history.state?.feedFilter || '推荐')
  const [count, setCount] = useState(() => history.state?.feedLength || 16)
  const [current, choose] = useState(null)
  const feed = useRef(null),
    more = useRef(null)
  useLayoutEffect(() => {
    if (location.hash === '#discover' && !history.state?.scroll)
      feed.current?.scrollIntoView({ block: 'start' })
  }, [])
  const filter = (t, scroll = false) => {
    setTab(t)
    setCount(16)
    history.replaceState(
      { ...history.state, feedFilter: t, feedLength: 16, scroll: 0 },
      '',
      '#discover',
    )
    if (scroll)
      requestAnimationFrame(() =>
        feed.current?.scrollIntoView({
          block: 'start',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        }),
      )
  }
  useEffect(() => {
    const handler = (e) => {
      if (tabs.includes(e.detail)) filter(e.detail, true)
    }
    window.addEventListener('migu-feed', handler)
    return () => window.removeEventListener('migu-feed', handler)
  }, [])
  function advance(item) {
    // Keep the Discover conversion report scoped to claims made from this feed.
    if (updateReward(item) && !states[item.id]) trackFeed10('claim', item)
  }
  const list = specials(c, pref)
  const wallet = list.filter(
    (x) =>
      states[x.id] ||
      (x.shop === 'revive' && c.pilot.order) ||
      (x.shop === 'event' && c.orders.some((o) => o.kind === 'event')),
  )
  const pending = wallet.filter((x) =>
    x.shop === 'revive'
      ? ['joined', 'pending', 'issuing'].includes(x.status) ||
        c.pilot.order?.review ||
        c.pilot.order?.redeemPending
      : x.shop === 'event'
        ? ['joined', 'eligible', 'earned'].includes(x.status)
        : states[x.id] === 'joined',
  )
  const personal = tab === mine || tab === ongoing
  const items =
    tab === mine
      ? wallet
      : tab === ongoing
        ? pending
        : list.filter(
            (item) =>
              (!wallet.includes(item) || item.items) &&
              (tab === '推荐' || tab === item.category) &&
              !hidden.includes(item.id),
          )
  if ([contest, pass, gift].includes(tab))
    items.sort((a, b) => Number(b.game === slide) - Number(a.game === slide))
  const show = async (item) => {
    const origin = location.href
    const promotion = !personal
    if (promotion && item.shop === 'revive') {
      const current = await c.pilot.refresh()
      if (!current?.enabled || current.order || current.remaining < 1)
        return toast('活动状态已更新，请查看进行中或我的礼包')
    }
    if (promotion && item.shop === 'event') {
      const current = await c.act()
      if (
        !current?.enabled.event ||
        current.remaining < offers.event.fee ||
        offers.event.games.every((g) => coveredByStore(current.plan, g)) ||
        current.orders.some((o) => o.kind === 'event')
      )
        return toast('活动状态已更新，请重新查看')
    }
    if (location.href !== origin || !feed.current) return
    if (promotion) trackFeed10('open', item)
    if (item.shop === 'revive')
      return open('reward15', { source: '发现', promotion: promotion ? item : null })
    if (item.shop === 'pass') return open('pass17', item.game)
    if (item.shop)
      return open('shop', { kind: item.shop, game: item.game, promotion: promotion ? item : null })
    if (item.category === pick) return nav('game/' + item.game)
    choose(item)
  }
  const backToGames = () => {
    if (location.hash !== '#discover') return window.scrollTo(0, 0)
    nav('home')
    // #discover and #home share one React route. Collapse this temporary
    // wallet immediately when leaving it in icons-only mode.
    if (pref.quickOnly) setTab(null)
  }
  const expand = () => {
    const size = count + 12
    history.replaceState({ ...history.state, feedLength: size }, '')
    setCount(size)
  }
  useEffect(() => {
    if (!more.current) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) expand()
      },
      { rootMargin: '240px' },
    )
    io.observe(more.current)
    return () => io.disconnect()
  }, [tab, items.length, count])
  if (pref.quickOnly && tab === null) return null
  return (
    <section ref={feed} className="feed10" id="discover" aria-label="发现游戏和活动">
      <header>
        <h2>发现</h2>
        <div className="filters10">
          {tabs.map((t) => (
            <button
              key={t}
              className={t === mine ? 'wallet11' : t === ongoing ? 'progressTab15' : undefined}
              aria-pressed={tab === t}
              onClick={() => filter(t, true)}
            >
              {t === mine && <Gift size={15} />}
              {t}
              {t === mine && wallet.length > 0 ? ' ' + wallet.length : ''}
            </button>
          ))}
        </div>
        {hidden.length > 0 && (
          <button className="restore10" onClick={() => save({ hidden: [] })}>
            <RotateCcw size={14} />
            恢复隐藏
          </button>
        )}
        <small>活动及权益为演示</small>
        <button className="back10" aria-label="返回顶部" onClick={backToGames}>
          <ArrowUp size={16} />
        </button>
      </header>
      {(tab === '推荐' || tab === contest) && <EventTeaser17 />}
      {personal && !c.pilot.identity && (
        <button className="recover15" onClick={() => open('reward15', { source: '找回活动' })}>
          <TicketCheck size={18} /> 用原演练身份查找回归礼与机时券 <ChevronRight size={16} />
        </button>
      )}
      {!items.length && !(tab === contest && events17?.events.length) && (
        <div className="empty10">
          {personal ? (
            <>
              <Gift />
              <b>{tab === ongoing ? '还没有进行中的任务' : '还没有领取礼包或报名活动'}</b>
              <button className="secondary" onClick={() => filter(gift)}>
                去领礼包
              </button>
            </>
          ) : (
            <>
              <b>
                {tab === pass
                  ? c.pass17?.offline
                    ? '门店包月信息暂不可用'
                    : c.pass17?.revision == null
                      ? '正在同步门店包月清单…'
                      : hidden.some((id) => id.startsWith('pass-'))
                        ? '本栏暂无更多权益'
                        : '本店暂未开通包月特权'
                  : '本栏暂无内容'}
              </b>
              <button className="secondary" onClick={() => filter('推荐')}>
                看看推荐
              </button>
            </>
          )}
        </div>
      )}
      <Masonry10
        items={items.slice(0, count)}
        states={states}
        claim={(item) => {
          if (states[item.id]) return
          trackFeed10('open', item)
          advance(item)
        }}
        onShow={show}
        personal={personal}
        dismiss={(id) => {
          save({ hidden: [...hidden, id] })
          toast('已隐藏，可从发现栏恢复')
        }}
      />
      {count < items.length && (
        <button ref={more} className="load10" onClick={expand}>
          加载更多
        </button>
      )}
      <button className="uptop10" onClick={backToGames}>
        <ArrowUp size={16} />
        返回游戏菜单
      </button>
      {current && (
        <Reward10
          viewWallet={
            tab === mine
              ? null
              : () => {
                  choose(null)
                  filter(mine, true)
                }
          }
          item={current}
          stage={states[current.id]}
          advance={advance}
          onClose={() => choose(null)}
        />
      )}
    </section>
  )
}
