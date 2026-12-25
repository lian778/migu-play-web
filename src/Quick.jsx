import React, { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  Ellipsis,
  ChevronLeft,
  ChevronRight,
  Crown,
  Pin,
  PinOff,
  Download,
  KeyRound,
  Play,
  Star,
  SlidersHorizontal,
  Info,
  MonitorUp,
  Headphones,
  UsersRound,
  Check,
  RotateCcw,
  Grip,
  ChevronDown,
  Gamepad2,
} from 'lucide-react'
import { useApp, Empty } from './base'
import { games, catalog } from './data'
import { ownedGames } from './accountData'
import { perksFor, passGames } from './Perks'
import { isExtra } from './Pool'
import { mallGames } from './providerData'
import { columnsFor, genres, sceneFilter, discover, batchOrder, nextBatch } from './shelf9'
import { Special14 } from './Special14'
import { quickArt } from './quickArt'
import { GiftBadge20, hasGift20 } from './Gifts20'

const first = [
  'lol',
  'val',
  'delta',
  'cs2',
  'naraka',
  'pubg',
  'dota',
  'apex',
  'steam2358720',
  'steam1551360',
  'steam2357570',
  'steam2767030',
  'steam1426210',
  'steam1091500',
  'steam1245620',
  'steam1174180',
  'steam367520',
  'steam2001120',
  'steam1260320',
  'steam1623730',
  'steam322330',
  'steam1364780',
  'steam2246340',
  'rocket',
  'steam1086940',
  'steam728880',
]
const byId = new Set(catalog.map((g) => g.id))
const uniq = (ids) => [...new Set(ids.filter((id) => byId.has(id)))]
const ordered = uniq([...first, ...byId])
const names = {
  steam1551360: '地平线 5',
  steam1817070: '漫威蜘蛛侠',
  steam4069520: '超级高尔夫',
  steam1659420: '神秘海域',
  steam1888930: '最后生还者 1',
  steam359550: '彩虹六号',
  steam1449850: '游戏王 MD',
  steam2050650: '生化危机 4',
  steam1196590: '生化危机 8',
  steam883710: '生化危机 2',
  steam1142710: '战锤 3',
  steam2399830: '方舟：飞升',
  steam813780: '帝国时代 2',
  steam933110: '帝国时代 3',
  steam1030300: '丝之歌',
  steam1057090: '奥日与萤火意志',
  steam2420110: '西之绝境',
  steam1325200: '仁王 2',
  steam814380: '只狼',
  steam292030: '巫师 3',
  steam2246340: '怪猎：荒野',
  steam582010: '怪猎：世界',
  steam1448440: '卧龙',
  steam1091500: '赛博朋克 2077',
  steam1850570: '死亡搁浅',
  steam227300: '欧洲卡车模拟 2',
  gta6: 'GTA VI · 概念版',
}
export const iconName = (g) => names[g.id] || g.name
const extras = ['手游模拟', '小游戏', '常用软件', '游戏工具']
export const quickSrc = (id) => quickArt[id] || games[id].icon
export const inPool = (data, id) => data?.items.find((i) => i.id === id)
export const ready = (data, id) => id !== 'gta6' && (!isExtra(id) || inPool(data, id)?.status === 'ready')

export function quickList(pref, pool, rooms) {
  const allow = (id) => ready(pool.data, id)
  const owned = ownedGames(pref).map((x) => x.id)
  const active = rooms.filter((r) => !r.demo).map((r) => r.game)
  const extra = (pool.data?.items || []).filter((i) => i.status === 'ready' && i.mine).map((i) => i.id)
  return uniq([
    ...pref.pins,
    ...pref.quickOrder,
    ...pref.recent,
    ...pref.fav,
    ...owned,
    ...extra,
    ...active,
    ...ordered,
  ]).filter(allow)
}
function useColumns(ref) {
  const [cols, set] = useState(8)
  useLayoutEffect(() => {
    const el = ref.current
    function size() {
      const w = el.clientWidth
      set(columnsFor(w))
    }
    size()
    const observer = new ResizeObserver(size)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return cols
}
function QuickMenu({ popup, hide }) {
  const { pref, nav, open, update, toast, pinDesktop, pool } = useApp()
  const { id, x, y } = popup
  const g = games[id],
    pin = pref.pins.includes(id),
    fav = pref.fav.includes(id)
  const box = useRef(null)
  useLayoutEffect(() => {
    const el = box.current
    const fit = () => {
      el.style.left = Math.max(6, Math.min(x, innerWidth - el.offsetWidth - 10)) + 'px'
      el.style.top = Math.max(6, Math.min(y, innerHeight - el.offsetHeight - 10)) + 'px'
    }
    fit()
    el.querySelector('button')?.focus({ preventScroll: true })
    const leave = (e) => {
      if (!el.contains(e.target)) hide()
    }
    const close = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        hide()
        popup.control?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('pointerdown', leave, true)
    document.addEventListener('focusin', leave)
    document.addEventListener('keydown', close)
    window.addEventListener('resize', fit)
    window.addEventListener('scroll', leave, true)
    return () => {
      document.removeEventListener('pointerdown', leave, true)
      document.removeEventListener('focusin', leave)
      document.removeEventListener('keydown', close)
      window.removeEventListener('resize', fit)
      window.removeEventListener('scroll', leave, true)
    }
  }, [popup])
  const actions = [
    [Play, id === 'gta6' ? '模拟启动' : '启动选项', () => open('run', id)],
    [Info, '游戏详情', () => nav('game/' + id)],
    (pin || ready(pool.data, id)) && [
      pin ? PinOff : Pin,
      pin ? '取消固定' : '固定到首页',
      () => {
        const pins = pin ? pref.pins.filter((v) => v !== id) : [id, ...pref.pins]
        update({ pins })
        toast(pin ? '已取消固定' : '已固定到首页')
      },
    ],
    [
      Star,
      fav ? '取消收藏' : '加入收藏',
      () => {
        update({ fav: fav ? pref.fav.filter((v) => v !== id) : [id, ...pref.fav] })
        toast(fav ? '已取消收藏' : '已加入我的收藏')
      },
    ],
    [SlidersHorizontal, '启动设置', () => open('plan', id)],
    [MonitorUp, '添加到桌面', () => pinDesktop(id)],
    mallGames.includes(id) && [Headphones, '查看陪玩', () => nav('mall/play/' + id)],
    mallGames.includes(id) && [KeyRound, '查看租号', () => nav('mall/rent/' + id)],
    g.cap > 1 && [UsersRound, '同店组队', () => open('playTogether', id)],
  ].filter(Boolean)
  return createPortal(
    <div
      className="q-menu"
      ref={box}
      role="group"
      aria-label={g.name + '快捷操作'}
      onContextMenu={(e) => e.preventDefault()}
    >
      <strong>{g.name}</strong>
      {actions.map(([I, name, act]) => (
        <button
          key={name}
          onClick={() => {
            hide()
            act()
          }}
        >
          <I size={16} />
          {name}
        </button>
      ))}
    </div>,
    document.body,
  )
}
function GameGlyph({ id, preview, selected, menu, editable, move, edit, position, count, popup }) {
  const { pref, commerce, pool, rooms, mine, open } = useApp()
  const g = games[id],
    pending = isExtra(id) && !ready(pool.data, id)
  const [over, setOver] = useState(false)
  const ref = useRef()
  const cancel = () => {
    clearTimeout(ref.current)
    ref.current = null
  }
  useEffect(() => cancel, [id, preview, edit, popup])
  const focus = () => {
    cancel()
    if (!preview || popup || edit) return
    ref.current = setTimeout(() => preview(id), 340)
  }
  const room = rooms.find((r) => !r.demo && r.game === id && r.cap > r.members.length)
  const p = passGames.includes(id) && perksFor(commerce, id)
  const linked = ownedGames(pref).find((x) => x.id === id)
  const badge = pending
    ? [Download, '需自助安装', 'download']
    : edit && pref.pins.includes(id)
      ? [Pin, '已固定', 'pin']
      : mine?.game === id || room
        ? [
            UsersRound,
            mine?.game === id ? '已在队中' : '同店缺 ' + (room.cap - room.members.length) + ' 人',
            'team',
          ]
        : p?.available
          ? [Crown, '全店包月 · 自动享受 · 演示', 'crown']
          : linked
            ? [Gamepad2, (linked.demo ? '示例 · ' : '') + '游戏库已关联', 'linked']
            : null
  const showMenu = (e, right = false) => {
    e.preventDefault()
    cancel()
    const area = e.currentTarget.getBoundingClientRect()
    menu({
      id,
      x: right && e.clientX ? e.clientX : area.left,
      y: right && e.clientY ? e.clientY : area.bottom + 6,
      control: e.currentTarget,
    })
  }
  const ImageBadge = badge?.[0]
  return (
    <div
      className={'q-slot' + (selected ? ' q-selected' : '') + (over ? ' q-over' : '')}
      data-quick-id={id}
      onPointerMove={(e) => {
        // Page reflow underneath a resting pointer must not change the selected game.
        if (e.pointerType === 'mouse' && !e.buttons && !ref.current && !selected) focus()
      }}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onDragOver={(e) => {
        if (editable && e.dataTransfer.types.includes('application/x-migu-id')) {
          e.preventDefault()
          setOver(true)
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOver(false)
      }}
      onDrop={(e) => {
        setOver(false)
        if (!editable) return
        e.preventDefault()
        move(e.dataTransfer.getData('application/x-migu-id'), id)
      }}
      onContextMenu={(e) => showMenu(e, true)}
    >
      <button
        className="q-tap"
        aria-label={'查看详情 · ' + g.name}
        title={
          g.name +
          ' · ' +
          (badge ? badge[1] + ' · ' : '') +
          (pending ? '查看安装' : id === 'gta6' ? '概念演示' : '单击查看详情，右键查看更多')
        }
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) focus()
        }}
        onBlur={cancel}
        onPointerDown={cancel}
        draggable={!!editable}
        onDragStart={(e) => {
          cancel()
          e.dataTransfer.setData('application/x-migu-id', id)
          e.dataTransfer.effectAllowed = 'move'
        }}
        onClick={(e) => {
          cancel()
          if (edit) showMenu(e)
          else {
            preview?.(id)
            open('game', id)
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) showMenu(e)
        }}
      >
        <span className="q-art">
          <img
            alt=""
            src={quickSrc(id)}
            draggable="false"
            onError={(e) => {
              if (e.currentTarget.getAttribute('src') !== g.icon) e.currentTarget.src = g.icon
            }}
          />
          {!edit && hasGift20(id) && <GiftBadge20 id={id} />}
          {badge && (
            <span className={'q-status q-' + badge[2]} title={badge[1]}>
              <ImageBadge size={13} fill={badge[2] === 'crown' ? 'currentColor' : 'none'} />
            </span>
          )}
        </span>
        <span className="q-name">{iconName(g)}</span>
      </button>
      {!edit && (
        <button className="q-extra" aria-label={g.name + '更多操作'} onClick={(e) => showMenu(e)}>
          <Ellipsis size={15} />
        </button>
      )}
      {edit && (
        <div className="q-arrows">
          <button disabled={position === 0} aria-label={'向前移动' + g.name} onClick={() => move(id, -1)}>
            <ChevronLeft size={15} />
          </button>
          <button
            disabled={position === count - 1}
            aria-label={'向后移动' + g.name}
            onClick={() => move(id, 1)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
export function GlyphGrid({
  items,
  selected,
  preview,
  editable = false,
  move,
  edit = false,
  cols,
  offset = 0,
  all = items,
}) {
  const [popup, menu] = useState(null)
  useEffect(() => menu(null), [items.join(','), edit])
  return (
    <>
      <div className={'q-grid' + (edit ? ' editing' : '')} style={cols ? { '--qcols': cols } : undefined}>
        {items.map((id, i) => (
          <GameGlyph
            id={id}
            key={id}
            selected={selected === id}
            preview={preview}
            editable={editable}
            move={move}
            menu={menu}
            edit={edit}
            position={offset + i}
            count={all.length}
            popup={popup}
          />
        ))}
      </div>
      {popup && <QuickMenu popup={popup} hide={() => menu(null)} />}
    </>
  )
}
export function useHomeDeck() {
  const { pref, rooms, pool, shelf, setShelf, slide, setSlide, commerce } = useApp()
  const { index, genre, skip } = shelf
  const ref = useRef()
  const columns = useColumns(ref)
  const all = quickList(pref, pool, rooms)
  const tags = [...new Set(all.map((id) => games[id].tag))]
  const size = columns * 2
  const [day] = useState(() => {
    const d = new Date()
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
  })
  const priority = [
    ...rooms.filter((r) => !r.demo && r.members.length < r.cap).map((r) => r.game),
    ...passGames.filter((id) => perksFor(commerce, id).available),
  ]
  const primary = !genre
  // 固定图标可能超过一排，尤其是窗口变窄时。推荐和换批都只处理余下的游戏。
  const pinned = pref.pins.filter((id) => all.includes(id)).length
  const fixedCount = Math.max(columns, pinned)
  const ordered = primary && !pref.quickOrder.length ? discover(all, fixedCount, priority, day) : all
  const ids = primary ? batchOrder(ordered, fixedCount, skip) : sceneFilter(all, genre)
  const pages = Math.max(1, Math.ceil(ids.length / size))
  const current = Math.min(index, pages - 1)
  const offset = current * size
  const visible = ids.slice(offset, offset + size)
  // A narrower window changes grid capacity, not the game being watched.
  const selection = useRef(null)
  useLayoutEffect(() => {
    if (columnsFor(ref.current.clientWidth) !== columns) return
    const previous = selection.current
    selection.current = { genre, index, skip }
    if (!previous && primary && index === 0) return
    // Reordering on a late status response must not replace the selected game.
    if (previous && previous.genre === genre && previous.index === index && previous.skip === skip) return
    if (visible.length && !visible.includes(slide)) setSlide(visible[0])
  }, [visible.join(','), genre, index, columns, skip])
  function select(genre = '') {
    setShelf({ genre, index: 0, skip: 0 })
  }
  return {
    ref,
    ids,
    all,
    tags,
    columns,
    fixedCount,
    size,
    pages,
    current,
    offset,
    visible,
    primary,
    select,
    genre,
    skip,
    setShelf,
  }
}

function Pager({ deck }) {
  const { current, pages, setShelf } = deck
  if (pages === 1) return null
  const go = (n) => setShelf((s) => ({ ...s, index: (current + n + pages) % pages }))
  return (
    <div className="q-pagination" role="group" aria-label="图标分页">
      <button aria-label="上一页游戏" onClick={() => go(-1)}>
        <ChevronLeft size={17} />
      </button>
      <span aria-live="polite" title={'第 ' + (current + 1) + ' 页，共 ' + pages + ' 页'}>
        {current + 1}
        <em> / {pages}</em>
      </span>
      <button aria-label="下一页游戏" onClick={() => go(1)}>
        <ChevronRight size={17} />
      </button>
    </div>
  )
}

export function QuickDeck({ deck, selected, preview }) {
  const { pref, update, toast } = useApp()
  const {
    ref,
    ids,
    all,
    tags,
    columns,
    fixedCount,
    size,
    pages,
    current,
    offset,
    visible,
    primary,
    select,
    genre,
    skip,
    setShelf,
  } = deck
  const [edit, setEdit] = useState(false)
  useEffect(() => {
    if (!primary) setEdit(false)
  }, [primary])
  const compact = !!pref.quickOnly
  const special = extras.includes(genre)
  function move(from, destination) {
    const i = ids.indexOf(from),
      j = typeof destination === 'number' ? i + destination : ids.indexOf(destination)
    if (i === j || i < 0 || j < 0 || j >= ids.length) return
    if (pref.pins.includes(from) !== pref.pins.includes(ids[j]))
      return toast('固定游戏保留在最前面，可先取消固定')
    const order = [...ids]
    order.splice(i, 1)
    order.splice(j, 0, from)
    const hidden = pref.quickOrder.filter((id) => !ids.includes(id))
    update({
      quickOrder: [...order, ...hidden],
      pins: [...order.filter((id) => pref.pins.includes(id)), ...pref.pins.filter((id) => !ids.includes(id))],
    })
    setShelf((s) => ({ ...s, skip: 0, index: Math.floor(j / size) }))
  }
  function change(g) {
    setEdit(false)
    select(g)
  }
  const grid = (items, start) => (
    <GlyphGrid
      items={items}
      selected={selected}
      preview={preview}
      editable={primary}
      move={move}
      edit={edit}
      cols={columns}
      all={ids}
      offset={start}
    />
  )
  const filters = Object.keys(genres).filter((v) => sceneFilter(all, v).length > 0)
  const genreCount =
    columns >= 12 ? 6 : columns >= 9 ? 5 : columns >= 7 ? 3 : columns >= 6 ? 2 : columns === 5 ? 1 : 0
  const featured = ['', ...filters.slice(0, genreCount), ...extras.slice(0, columns < 4 ? 2 : 3)]
  const other = genre && !featured.includes(genre)
  const strip = useRef(null)
  useLayoutEffect(() => {
    const el = strip.current,
      chosen = el?.querySelector('[aria-pressed="true"]')
    if (!el || !chosen) return
    const a = el.getBoundingClientRect(),
      b = chosen.getBoundingClientRect()
    if (b.right > a.right || b.left < a.left) el.scrollLeft += b.left - a.left - (a.width - b.width) / 2
  }, [genre, columns, edit])
  return (
    <section
      ref={ref}
      className={'quick-deck q9 deck14' + (compact ? ' q-compact' : '')}
      aria-label="游戏快捷方式"
    >
      <div className="filter9">
        {edit ? (
          <div className="q-explain">
            <span>拖动或用箭头调整顺序</span>
            {pages > 1 && current === 0 && fixedCount < size && (
              <button
                onClick={() =>
                  setShelf((old) => ({
                    ...old,
                    skip: nextBatch(skip, fixedCount, ids.length, size - fixedCount),
                  }))
                }
              >
                换一批
              </button>
            )}
            <button
              onClick={() => {
                update({ quickOrder: [] })
                select()
              }}
            >
              <RotateCcw size={14} />
              恢复默认顺序
            </button>
          </div>
        ) : (
          <>
            <div className="genres" role="group" aria-label="游戏场景" ref={strip}>
              {featured.map((t) => (
                <button key={t} aria-pressed={genre === t} onClick={() => change(t)}>
                  {t || '全部'}
                </button>
              ))}
            </div>
            <label className={'more9' + (other ? ' chosen' : '')}>
              <span>{other ? genre.replace(/^#/, '') : '更多'}</span>
              <ChevronDown size={13} />
              <select aria-label="更多游戏分类" value={genre} onChange={(e) => change(e.target.value)}>
                <option value="">全部游戏</option>
                <optgroup label="应用和工具">
                  {extras.map((t) => (
                    <option value={t} key={t}>
                      {t}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="游戏场景">
                  {filters.map((t) => (
                    <option value={t} key={t}>
                      {t}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="全部类型">
                  {tags.map((t) => (
                    <option key={t} value={'#' + t}>
                      {t}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
          </>
        )}
        <div className="arrange14">
          {primary && (
            <button
              className={'q-edit' + (edit ? ' q-saving' : '')}
              aria-label={edit ? '完成排列' : '排列图标'}
              title={edit ? '完成排列' : '排列全部游戏图标'}
              onClick={() => setEdit(!edit)}
            >
              {edit ? (
                <>
                  <Check size={16} />
                  <span>完成</span>
                </>
              ) : (
                <>
                  <Grip size={16} />
                  <span>排列</span>
                </>
              )}
            </button>
          )}
          {!special && <Pager deck={deck} />}
        </div>
      </div>
      {special ? (
        <Special14 key={genre} category={genre} columns={columns} />
      ) : ids.length ? (
        grid(visible, offset)
      ) : (
        <Empty title="没有匹配的游戏">
          <button className="secondary" onClick={() => change('')}>
            查看全部
          </button>
        </Empty>
      )}
    </section>
  )
}
