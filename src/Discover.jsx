import { ReviewHint20, MilaAuto21 } from './Mila20'
import { hasStats19 } from './records19.js'
import { shortcutName18, template18 } from './round18'
import { GuideShortcut16 } from './Guides16'
import { PlanNotice16 } from './Flow16'
import { GameHub12, Privilege13 } from './GameHub12'
import { Dock, GameAction, Profile, ClubStatus } from './Cafe'
import { GiftButton20 } from './Gifts20'
import { Feed10 } from './Feed10'
import { twoPlayer } from './shelf9'
import { QuickDeck, GlyphGrid, useHomeDeck } from './Quick'
import { Desk15 } from './Desk9'
import { BenefitLine15, Platform15 } from './Pilot15'
import { Feature } from './Feature'
import { Grid3x3 } from 'lucide-react'
import { PoolEntry, isExtra } from './Pool'
import { PrivilegeLabel, GamePerk, perksFor } from './Perks'
import { ownedGames } from './accountData'
import { Backdrop, TileFilm, films } from './Movies'
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { useApp, Modal, SearchBox, StarBtn, Empty, Icon, Heading } from './base'
import { games, catalog, matchGame } from './data'
import { Service } from './Services'
import {
  Play,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  LayoutGrid,
  List,
  BookOpen,
  Newspaper,
  LifeBuoy,
  Maximize2,
  Cloud,
} from 'lucide-react'
const duo = [
  'steam2001120',
  'steam728880',
  'steam620',
  'steam268910',
  'steam1509960',
  'steam1426210',
  'steam322330',
]
const artFor = (g) => (g.id === 'val' ? '/art/val-night.jpg' : g.art)
const platform = (g) => (g.steam ? 'Steam' : g.id === 'gta6' ? '概念演示' : '游戏官网')
const tagFor = (g) => (g.id === 'gta6' ? 'PC 概念演示' : g.cap === 1 ? '单人' : g.cap === 2 ? '双人' : '多人')
function swipe(fn) {
  let x = 0,
    y = 0
  return {
    onTouchStart: (e) => {
      x = e.touches[0].clientX
      y = e.touches[0].clientY
    },
    onTouchEnd: (e) => {
      const t = e.changedTouches[0]
      if (Math.abs(t.clientX - x) > 50 && Math.abs(t.clientY - y) < 50) fn(t.clientX < x ? 1 : -1)
    },
  }
}
const highlights14 = ['lol', 'delta', 'steam2358720', 'val', 'steam1551360', 'steam1426210', 'gta6']
export function Home() {
  const { pref, slide, setSlide, update } = useApp()
  const deck = useHomeDeck()
  const current = deck.visible[0] || 'lol'
  const featured =
    deck.genre && deck.visible.length
      ? deck.visible.slice(0, 7)
      : [...new Set([current, ...highlights14])].slice(0, 7)
  return (
    <div className="home home14">
      {!pref.quickOnly && <Feature id={slide} select={setSlide} featured={featured} />}
      {pref.quickOnly && (
        <button className="restore14" onClick={() => update({ quickOnly: false })}>
          显示游戏推荐 <ChevronRight size={14} />
        </button>
      )}
      <QuickDeck
        deck={deck}
        selected={pref.quickOnly ? null : slide}
        preview={pref.quickOnly ? null : setSlide}
      />
      <Desk15 />
      {(!pref.quickOnly || location.hash === '#discover') && <Feed10 />}
    </div>
  )
}
function Rail({ title, ids, more }) {
  const r = useRef()
  const move = (d) => {
    const el = r.current
    let max = el.scrollWidth - el.clientWidth
    const end = d > 0 ? el.scrollLeft >= max - 3 : el.scrollLeft <= 3
    el.scrollTo({
      left: end ? (d > 0 ? 0 : max) : el.scrollLeft + d * el.clientWidth * 0.87,
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <section className="rail" aria-label={title}>
      <div className="sectionTitle">
        {more ? (
          <button className="goAll" onClick={more}>
            {title}
            <ChevronRight />
          </button>
        ) : (
          <h2>{title}</h2>
        )}
        <div className="railTools">
          <button aria-label={'向左浏览' + title} onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label={'向右浏览' + title} onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="shelf" ref={r}>
        {ids.map((id) => (
          <Tile id={id} key={id} rail />
        ))}
      </div>
    </section>
  )
}
function Tile({ id, rail = false }) {
  const { open, rooms, pref, mine, automatic, hover, covered } = useApp()
  const uid = React.useId(),
    timer = useRef()
  const stop = () => {
    clearTimeout(timer.current)
    hover((v) => (v === uid ? '' : v))
  }
  useEffect(() => stop, [uid])
  const preview = (e) => {
    if (!films[id] || !automatic || covered || e.pointerType !== 'mouse') return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => hover(uid), 470)
  }
  const g = games[id],
    room = rooms.find((r) => !r.demo && r.game === id && r.cap > r.members.length)
  const linked = ownedGames(pref).find((x) => x.id === id)
  const sub =
    mine?.game === id
      ? '已加入小队 · ' + mine.mode
      : room
        ? '同店缺 ' + (room.cap - room.members.length) + ' 人 · ' + room.mode
        : pref.notes[id]
          ? pref.notes[id]
          : g.tag + ' · ' + tagFor(g)
  return (
    <div
      className={'tile tile-' + g.id}
      onPointerEnter={preview}
      onPointerLeave={stop}
      onPointerCancel={stop}
    >
      <button className="tileTap" onClick={() => open('game', id)} aria-label={g.name}>
        <div className="cover">
          <img loading="lazy" src={artFor(g)} alt="" />
          <TileFilm id={id} uid={uid} />
          <PrivilegeLabel id={id} />
        </div>
        <div className="tileInfo">
          <b>{g.name}</b>
          <small>
            {linked
              ? (linked.demo ? '示例 · ' : '') +
                (linked.provider === 'steam' ? 'Steam' : 'WeGame') +
                (linked.hours == null ? ' · 已关联' : ' · ' + Number(linked.hours.toFixed(2)) + ' 小时')
              : rail
                ? sub
                : g.tag + ' · ' + (isExtra(id) ? '自助安装' : platform(g))}
          </small>
        </div>
      </button>
      {films[id] && (
        <button
          className="tilePreview"
          title="播放视频"
          aria-label={'播放' + g.name + '视频'}
          onClick={() => {
            stop()
            open('film', id)
          }}
        >
          <Play fill="currentColor" size={14} />
        </button>
      )}
      {!rail && <StarBtn id={g.id} />}
    </div>
  )
}
export function Library() {
  const { pref, listing, setListing, open, nav, update, commerce } = useApp()
  const mine = new Set(ownedGames(pref).map((x) => x.id))
  const { q, group, tag, sort, view } = listing
  const categories = useRef(null)
  useLayoutEffect(() => {
    const el = categories.current
    const showGroup = () => {
      const current = el.querySelector('[aria-pressed="true"]')
      if (!current || el.scrollWidth <= el.clientWidth) return
      const rail = el.getBoundingClientRect()
      const tab = current.getBoundingClientRect()
      if (tab.left < rail.left || tab.right > rail.right)
        el.scrollLeft += tab.left - rail.left - (rail.width - tab.width) / 2
    }
    showGroup()
    const observer = new ResizeObserver(showGroup)
    observer.observe(el)
    return () => observer.disconnect()
  }, [group])
  const set = (p) => {
    if (p.view) update({ libraryView: p.view })
    setListing((old) => ({ ...old, ...p }))
  }
  const tags = [...new Set(catalog.map((g) => g.tag))]
  const filtered = catalog.filter(
    (g) =>
      matchGame(g, q) &&
      (!tag || g.tag === tag) &&
      (group === '全部' ||
        (group === '特权' && perksFor(commerce, g.id).available) ||
        (group === '自助安装' && isExtra(g.id)) ||
        (group === '已关联' && mine.has(g.id)) ||
        (group === '收藏' && pref.fav.includes(g.id)) ||
        (group === '单人' && (g.solo || g.cap === 1)) ||
        (group === '双人' && (duo.includes(g.id) || twoPlayer.includes(g.id))) ||
        (group === '多人' && g.cap > 1) ||
        (group === '概念版' && g.id === 'gta6')),
  )
  const order = [
    'lol',
    'val',
    'steam2358720',
    'steam1551360',
    'delta',
    'steam1426210',
    'cs2',
    'steam1245620',
    'naraka',
    'steam1091500',
    'steam2001120',
  ]
  filtered.sort((a, b) =>
    sort === '名称'
      ? a.name.localeCompare(b.name, 'zh-CN')
      : sort === '年份'
        ? b.year - a.year
        : (order.includes(a.id) ? order.indexOf(a.id) : 100) -
          (order.includes(b.id) ? order.indexOf(b.id) : 100),
  )
  return (
    <div className="page library">
      <Heading label="游戏库" extra={<small>{filtered.length} 款</small>}>
        <SearchBox value={q} set={(v) => set({ q: v })} placeholder="搜索游戏名称或别名" />
      </Heading>
      <div className="libtools">
        <div className="segments" ref={categories}>
          {['全部', '特权', '自助安装', '已关联', '收藏', '单人', '双人', '多人', '概念版'].map((v) => (
            <button aria-pressed={v === group} key={v} onClick={() => set({ group: v })}>
              {v}
            </button>
          ))}
        </div>
        <div className="sorters">
          <select aria-label="游戏类型" value={tag} onChange={(e) => set({ tag: e.target.value })}>
            <option value="">全部类型</option>
            {tags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select aria-label="游戏排序" value={sort} onChange={(e) => set({ sort: e.target.value })}>
            <option value="精选">推荐排序</option>
            <option value="名称">按名称</option>
            <option value="年份">按发行年份</option>
          </select>
          <div className="segments">
            <button
              aria-label="网格视图"
              aria-pressed={view === 'grid'}
              onClick={() => set({ view: 'grid' })}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              aria-label="图标视图"
              title="图标视图"
              aria-pressed={view === 'icons'}
              onClick={() => set({ view: 'icons' })}
            >
              <Grid3x3 size={16} />
            </button>
            <button
              aria-label="列表视图"
              aria-pressed={view === 'list'}
              onClick={() => set({ view: 'list' })}
            >
              <List size={17} />
            </button>
          </div>
        </div>
      </div>
      {group === '自助安装' && (
        <div className="market-linked">
          <span>无盘库以外的游戏可自助安装。机房已有的游戏无需重复下载。</span>
          <button className="text green" onClick={() => nav('space/install')}>
            查看安装进度
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      {group === '特权' && (
        <div className="market-linked">
          本店包月，全店机位自动享受 · 演示
          <button className="text green" onClick={() => open('shop', { kind: 'pass' })}>
            查看全部特权
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      {group === '已关联' && (
        <div className="market-linked">
          <span>
            {mine.size
              ? '已匹配 ' + mine.size + ' 款 · 仅供本次上机参考'
              : '导入 Steam 或 WeGame 清单，看看这里有哪些常玩的游戏。'}
          </span>
          <button className="text green" onClick={() => open('accounts')}>
            {mine.size ? '管理关联' : '关联游戏库'}
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      {group === '已关联' && !mine.size ? null : !filtered.length ? (
        <Empty title="没有匹配的游戏" desc="换个关键词，或者放宽筛选条件。">
          <button className="secondary" onClick={() => set({ group: '全部', q: '', tag: '' })}>
            清空筛选
          </button>
        </Empty>
      ) : view === 'icons' ? (
        <div className="q-library-grid">
          <GlyphGrid items={filtered.map((g) => g.id)} />
        </div>
      ) : (
        <div className={'catalogue ' + view}>
          {filtered.map((g) => (
            <Tile id={g.id} key={g.id} />
          ))}
        </div>
      )}
    </div>
  )
}
export function GameDetail({ id }) {
  const { open, pref, nav, setListing } = useApp()
  const g = games[id],
    group = catalog
      .filter((x) => x.id !== id)
      .sort(
        (a, b) =>
          Number(b.tag === g.tag) - Number(a.tag === g.tag) ||
          Number(b.cap === g.cap) - Number(a.cap === g.cap),
      )
      .slice(0, 9)
  const slideSet = g.shots
  const steam = g.steam
  const focus = hasStats19(id)
  const [part, activate] = useState('stats19')
  return (
    <div className={'gameDetails' + (focus ? ' focus18' : '')}>
      <section className="theater detail">
        <Backdrop g={g} key={g.id} />
        <div className="spotInfo">
          <span className="english">{g.en.toUpperCase() === g.name.toUpperCase() ? g.developer : g.en}</span>
          <h1>{g.name}</h1>
          {id === 'lol' ? (
            <BenefitLine15 />
          ) : (
            <Privilege13
              g={g}
              fallback={
                <p>
                  {[
                    id === 'gta6' ? '概念演示' : g.tag,
                    ...g.modes.filter((x) => x !== g.tag).slice(0, 2),
                  ].join('　·　')}
                </p>
              }
            />
          )}
          <div className="spotActions">
            <GameAction id={id} />
            <GiftButton20 id={id} />
            {id === 'val' || id === 'delta' ? <GuideShortcut16 game={id} /> : null}
            <StarBtn id={id} />
          </div>
        </div>
        <ReviewHint20 id={id} />
      </section>
      {isExtra(id) && (
        <div id="cafe-install">
          <PoolEntry id={id} />
        </div>
      )}
      {id === 'gta6' && (
        <div className="vi-info">
          <span>PC 移植版为概念演示。预告与画面来自主机版，未提供 PC 安装包。</span>
          <a href={g.link} target="_blank" rel="noreferrer">
            Rockstar 官网 <ArrowUpRight size={15} />
          </a>
        </div>
      )}
      <ClubStatus id={id} />
      <GameHub12 key={id} g={g} part={focus ? part : null} activate={activate} />
      <div className="moreInfo18" hidden={focus && part !== 'info'}>
        <section className="galleryBlock">
          <h2>游戏画面</h2>
          <div className="imageStrip">
            {slideSet.map((url, i) => (
              <button
                key={url}
                aria-label={'放大第 ' + (i + 1) + ' 张画面'}
                onClick={() => open('gallery', { id, slideSet, index: i })}
              >
                <img src={url} alt={g.name + ' · ' + '游戏画面'} />
                <Maximize2 size={19} />
              </button>
            ))}
          </div>
        </section>
        <section className="about">
          <div className="copy">
            <h2>关于这款游戏</h2>
            <p>{g.summary}</p>
            <h3>上手建议</h3>
            <p>{g.tip}</p>
            {pref.notes[id] && (
              <>
                <h3>我的备忘</h3>
                <p>{pref.notes[id]}</p>
              </>
            )}
          </div>
          <div className="infoRows">
            {[
              ['游戏入口', platform(g)],
              ['主要玩法', g.modes.join('、')],
              ['同店招募', g.cap > 1 ? '2' + (g.cap > 2 ? '–' + g.cap : '') + ' 人小队' : '仅单人'],
              g.account && ['关联账号', g.account],
              (g.pad || g.cloud || g.local) && [
                'Steam 功能',
                [g.pad && '手柄', g.cloud && '云存档', g.local && '本地多人'].filter(Boolean).join('、'),
              ],
            ]
              .filter(Boolean)
              .map(([a, b]) => (
                <div key={a}>
                  <span>{a}</span>
                  <b>{b}</b>
                </div>
              ))}
          </div>
        </section>
        {steam && (
          <>
            <h2>社区与支持</h2>
            <div className="svcGrid supportLinks">
              <Service
                icon={BookOpen}
                label="社区指南"
                desc="Steam 玩家攻略 · 需能访问社区"
                link={'https://steamcommunity.com/app/' + steam + '/guides/?l=schinese'}
              />
              <Service
                icon={Newspaper}
                label="游戏动态"
                desc="最新公告和版本更新"
                link={'https://store.steampowered.com/news/app/' + steam + '/?l=schinese'}
              />
              <Service
                icon={LifeBuoy}
                label="Steam 客服"
                desc="获取安装和运行帮助"
                link={'https://help.steampowered.com/zh-cn/wizard/HelpWithGame/?appid=' + steam}
              />
            </div>
          </>
        )}
        <Rail
          title="相似游戏"
          ids={group.map((x) => x.id)}
          more={() => {
            setListing((x) => ({ ...x, group: '全部', tag: g.tag, q: '' }))
            nav('library')
          }}
        />
      </div>
      <Dock g={g} />
    </div>
  )
}
export function Gallery({ slideSet, index, id }) {
  const [pos, set] = useState(index)
  const move = (d) => set((i) => (i + d + slideSet.length) % slideSet.length)
  useEffect(() => {
    const listen = (e) => {
      if (e.key === 'ArrowRight') move(1)
      if (e.key === 'ArrowLeft') move(-1)
    }
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])
  return (
    <Modal wide="viewer">
      <div {...swipe(move)}>
        <img alt={games[id].name + ' · 画面 ' + (pos + 1)} src={slideSet[pos]} />
      </div>
      <div className="viewerControls">
        <button aria-label="上一张画面" className="sq" onClick={() => move(-1)}>
          <ChevronLeft />
        </button>
        {pos + 1} / {slideSet.length}
        <button aria-label="下一张画面" className="sq" onClick={() => move(1)}>
          <ChevronRight />
        </button>
      </div>
    </Modal>
  )
}
export { More16 as More } from './Flow16'
export function Launch({ id }) {
  const { pref, update, toast, close, open, pool } = useApp()
  const g = games[id]
  const item = pool.data?.items.find((i) => i.id === id)
  const pending = isExtra(id) && (pool.error || item?.status !== 'ready')
  const record = () => update((p) => ({ recent: [id, ...p.recent.filter((v) => v !== id)].slice(0, 6) }))
  if (template18(id))
    return (
      <Modal wide="start18">
        <div className="startArt18" style={{ '--art': 'url(' + g.hero + ')' }}>
          <Icon id={id} size={44} />
          <h2>{g.name}</h2>
        </div>
        <div className="startBody18">
          <PlanNotice16 id={id} />
          <Profile id={id} />
          {pref.notes[id] && <p className="myNote">{pref.notes[id]}</p>}
          <div className="startHint18">
            <img src="/mark.svg" alt="" />
            <span>
              局内助手
              <small>{id === 'val' ? '试准星、看帧率、追踪本店活动' : '开计时、看延迟、追踪本店活动'}</small>
            </span>
            <kbd>{shortcutName18()}</kbd>
          </div>
          <MilaAuto21 />
          <button
            className="whiteCta"
            onClick={() => {
              record()
              open('preview13', id)
            }}
          >
            <Play size={15} fill="currentColor" />
            模拟启动
          </button>
          <p className="startNote18">进入模拟对局后，也能点右上角气泡打开助手。</p>
          <div className="startLinks18">
            <a href={g.link} target="_blank" rel="noreferrer">
              游戏官网 <ArrowUpRight size={13} />
            </a>
            <button onClick={() => open('images', id)}>启动排查</button>
          </div>
        </div>
      </Modal>
    )
  return (
    <Modal title={g.steam ? '在 Steam 中启动' : '启动确认'}>
      <div className="launchDetails">
        <Icon id={id} size={45} />
        <div>
          <h3>{g.name}</h3>
          <small>
            {g.tag} · {g.developer}
          </small>
        </div>
      </div>
      <PlanNotice16 id={id} />
      <Profile id={id} />
      <GamePerk id={id} compact />
      <Platform15 g={g} />
      {pref.notes[id] && <p className="myNote">{pref.notes[id]}</p>}
      <p className="desc">
        {g.steam
          ? '需要本机已安装 Steam，并在客户端登录有使用资格的账号。尚未安装游戏时，可前往商店获取。'
          : '网页版可模拟网吧客户端启动，或前往游戏官网。演练不会运行游戏或写入真实战绩。'}
      </p>
      {g.cloud && (
        <div className="saveCheck">
          <Cloud size={19} />
          <p>
            这款游戏支持 Steam 云。换机后先确认客户端已完成同步。如遇冲突，请先核对两份存档的时间。{' '}
            <a
              href="https://help.steampowered.com/zh-cn/faqs/view/68D2-35AB-09A9-7678"
              target="_blank"
              rel="noreferrer"
            >
              同步帮助
            </a>
          </p>
        </div>
      )}
      {g.account && <p className="hint">{g.account} · 部分玩法可能需要关联账号。</p>}
      {id === 'rocket' && <p className="hint">官网可能需要完成浏览器验证。</p>}
      {isExtra(id) && (
        <div className="pc-start">
          <p className="hint">
            {pending ? '机房安装尚未确认。' : '机房共享副本已就绪（演练）。'}
            打开 Steam 将使用本机的客户端与游戏文件。
          </p>
          {pending && (
            <button className="text green" onClick={() => open('game', id)}>
              {item?.status === 'loading' || item?.status === 'waiting' ? '查看安装进度' : '查看机房安装'}
              <ChevronRight size={16} />
            </button>
          )}
        </div>
      )}
      {g.steam && !pending && (
        <button
          className="trial13 primary16"
          onClick={() => {
            record()
            open('preview13', id)
          }}
        >
          <Play size={15} />
          模拟启动 · 查看局内性能
          <ChevronRight size={15} />
        </button>
      )}
      <button className="text green pc-help" onClick={() => open('images', id)}>
        游戏打不开？检查系统兼容性 <ChevronRight size={16} />
      </button>
      <div className="actions">
        <a href={g.link} target="_blank" rel="noreferrer" className="secondary" onClick={close}>
          {g.steam ? 'Steam 商店' : '打开游戏官网'}
          <ArrowUpRight />
        </a>
        {!g.steam && (
          <button
            className="primary"
            onClick={() => {
              record()
              open('preview13', id)
            }}
          >
            <Play fill="currentColor" />
            模拟启动
          </button>
        )}
        {g.steam && !pending && (
          <a
            className="primary"
            href={'steam://rungameid/' + g.steam}
            onClick={() => {
              record()
              close()
              toast('请在 Steam 中确认。如无响应，请先打开客户端。')
            }}
          >
            <Play fill="currentColor" />
            打开 Steam
          </a>
        )}
      </div>
    </Modal>
  )
}
