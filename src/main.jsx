import { MilaProvider20, MilaEntry20 } from './Mila20'
import { ended17, BillingGate17, BillingDialog17, useBilling17 } from './Billing17'
import { usePass17, PassInfo17 } from './Pass17'
import { useEvents17 } from './Events17'
import { enterSeat, seatToken } from './endSeat15'
import { Monitor13 } from './Monitor13'
import { Performance13, Reports13, Session13, Recap13, File13, useJournal13 } from './Report13'
import { usePool, isExtra, PoolGuard15 } from './Pool'
import { portable17 } from './profile17'
import { ImageChoice, pinShortcut } from './MyPC'
import { Perks, Skins, Together } from './Perks'
import { Crown } from 'lucide-react'
import { Trailer, useAmbient } from './Movies'
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Search, Assistant } from './Home'
import { Home, Library, GameDetail, Gallery, More, Launch } from './Discover'
import { Services, Hardware, Timer, Plan, Memo, TimerChip } from './Services'
import { Team, Lobby, Create, RoomDetail } from './Teams'
import { Space, Profile } from './Space'
import { Modal, Confirm, State, Avatar, Icon, Empty, ActionRow } from './base'
import { Records } from './Records'
import { GuideDialog16 } from './Guides16'
import { products } from './providerData'
import { PartnerMall } from './PartnerMall'
import { GtaDemo } from './GtaDemo'
import { ChartNoAxesColumn, ShoppingBag } from 'lucide-react'
import Warmup from './Warmup'
import {
  PanelLeft,
  Compass,
  Layers,
  Menu,
  House,
  UsersRound,
  LayoutGrid,
  Search as Lens,
  Bell,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Settings2,
  Plus,
  MessagesSquare,
  WifiOff,
} from 'lucide-react'
import { games, getRoom, defaultPrefs, fits } from './data'
import './app.css'
import './design.css'
import { Accounts } from './Accounts'
import { Shop, useCommerce } from './Market'
import './market.css'
import './perks.css'
import './my-pc.css'
import './v6.css'
import './v7.css'
import './v8.css'
import './v9.css'
import { PerkMenu11 } from './PerkMenu11'
import './home11.css'
import './detail12.css'
import './home14.css'
import { UserRound, PanelsTopLeft } from 'lucide-react'
import { PilotOps, usePilot15, Reward15 } from './Pilot15'
import './v15.css'
import { RunPlan16 } from './Flow16'
import './v16.css'
import './discover203.css'
import './afterMatch21.css'
const staffEntry = location.hash.match(/^#ops\/([a-f0-9]{36})$/)
if (staffEntry) {
  sessionStorage.setItem('migu.op15', staffEntry[1])
  history.replaceState({}, '', location.pathname + '#ops')
}
const token = seatToken({ newPlayer: new URLSearchParams(location.search).has('guest'), staff: !!staffEntry })
const storageKey = 'migu.space.' + token

const starterGames = ['lol', 'val', 'delta']
const initialFavorites = (saved) => {
  const ids = Array.isArray(saved.fav) ? saved.fav.filter((id) => Object.hasOwn(games, id)) : []
  return saved.favoritesInitialized || ids.length ? ids : starterGames
}
const readPrefs = (account) => {
  try {
    const local = JSON.parse(sessionStorage.getItem(storageKey) || '{}') || {}
    const dirty = sessionStorage.getItem('migu.pending.' + token) === String(account.version)
    const session = { ...local }
    for (const k of Object.keys(portable17({}))) delete session[k]
    const saved = dirty ? local : { ...session, ...account.prefs }
    return {
      ...defaultPrefs,
      ...saved,
      environment: account.environment || 'base',
      fav: initialFavorites(saved),
      favoritesInitialized: true,
      pausedServices: JSON.parse(sessionStorage.getItem(storageKey) || '{}').pausedServices || {},
      partnerOrders: JSON.parse(sessionStorage.getItem(storageKey) || '{}').partnerOrders || [],
      gameAccounts: JSON.parse(sessionStorage.getItem(storageKey) || '{}').gameAccounts || {},
    }
  } catch {
    return { ...defaultPrefs, fav: starterGames, favoritesInitialized: true }
  }
}
const pages = {
  monitor: ['本机监控', ChartNoAxesColumn, Monitor13],
  reports: ['游戏报告', ChartNoAxesColumn, Reports13],
  performance: ['配置与性能', ChartNoAxesColumn, Performance13],
  ops: ['店员工作台', Layers, PilotOps],
  home: ['首页', House, Home],
  library: ['游戏库', LayoutGrid, Library],
  perks: ['网吧特权', Crown, Perks],
  records: ['游戏数据', ChartNoAxesColumn, Records],
  mall: ['服务中心', ShoppingBag, PartnerMall],
  lobby: ['开黑大厅', UsersRound, Lobby],
  team: ['我的小队', MessagesSquare, Team],
  space: ['我的', UserRound, Space],
  services: ['服务中心', PanelsTopLeft, Services],
}
import { hasStats19 } from './records19.js'
function hashPage(k = location.hash.slice(1)) {
  if (k === 'services/stats' || (k.startsWith('services/stats/') && hasStats19(k.slice(15)))) return k
  if (k === 'services/tools') return k
  if (k === 'discover') return 'home'
  const [, kind, game, item] = k.split('/')
  if (
    /^mall\/(play|rent)\/[^/]+\/[pr]\d+$/.test(k) &&
    products[item]?.game === game &&
    products[item]?.kind === kind
  )
    return k
  return /^(space\/(install|saves|preferences|desktop|games|account|rewards|windows))$/.test(k) ||
    /^reports\/[a-zA-Z0-9-]+$/.test(k) ||
    (k.startsWith('performance/') && Object.hasOwn(games, k.slice(12))) ||
    (k.startsWith('records/') && Object.hasOwn(games, k.slice(8))) ||
    /^mall\/(orders|play|rent)$/.test(k) ||
    (/^mall\/(play|rent)\/[^/]+$/.test(k) && Object.hasOwn(games, k.split('/')[2])) ||
    Object.hasOwn(pages, k) ||
    (k.startsWith('game/') && Object.hasOwn(games, k.slice(5)))
    ? k
    : null
}
history.scrollRestoration = 'manual'
const blank = {
  me: { id: 'guest', name: '连接中', avatar: 0 },
  rooms: [],
  requests: [],
  pending: [],
  messages: [],
}
const destinations17 = ['home', 'library', 'lobby', 'services', 'space']
const parent17 = (page) =>
  page === 'space/install'
    ? 'services'
    : {
        mall: 'services',
        monitor: 'services',
        team: 'lobby',
        records: 'space',
        reports: 'space',
        performance: 'library',
        game: 'library',
        perks: 'home',
      }[page.split('/')[0]] || page.split('/')[0]
function App({ account }) {
  const [pref, setPref] = useState(() => readPrefs(account)),
    [page, setPage] = useState(() => hashPage() || pref.startup),
    [data, set] = useState(blank),
    [busy, lock] = useState(false),
    [error, fail] = useState(false),
    [modal, dialog] = useState(null),
    [activePlan16, applyPlan16] = useState(null),
    [dialogDepth, adjustDialogs] = useState(0),
    [watch, watchFor] = useState(null),
    [drawer, reveal] = useState(false),
    [hidden, hide] = useState(false),
    [listing, setListing] = useState({
      q: '',
      group: '全部',
      tag: '',
      sort: '精选',
      view: pref.libraryView || 'grid',
    }),
    [shelf, setShelf] = useState({ tab: 0, genre: '', index: 0, skip: 0 }),
    [slide, setSlide] = useState(() => {
      const feature = new URLSearchParams(location.search).get('feature')
      return feature && Object.hasOwn(games, feature) ? feature : 'lol'
    })
  const motion = useAmbient(),
    [hoverId, hover] = useState('')
  const [inFeed, markFeed] = useState(false)
  const activePage = page.split('/')[0]
  const gameId = page.startsWith('game/') ? page.slice(5) : null
  useEffect(() => {
    const label = page === 'home' && inFeed ? '发现' : pages[activePage]?.[0] || '首页'
    document.title = (gameId ? games[gameId].name : label) + ' · migu'
  }, [page, inFeed])
  useEffect(() => {
    if (!pref.alarm) return
    const time = setTimeout(
      () => {
        const alarm = pref.alarm
        update({ alarm: null })
        notice((games[alarm.id]?.name || '开玩') + ' · ' + alarm.minutes + ' 分钟到了，休息一下吧')
      },
      Math.max(0, pref.alarm.until - Date.now()),
    )
    return () => clearTimeout(time)
  }, [pref.alarm])
  const [snack, tell] = useState(''),
    [events, log] = useState([]),
    [lastRead, read] = useState(null)
  const apiLock = useRef(false),
    seq = useRef(0),
    timer = useRef(),
    init = useRef(false),
    profile = useRef(pref.profile)
  const toast = useCallback((v) => {
    tell(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => tell(''), 3200)
  }, [])
  const journal = useJournal13(token, toast)
  const update = useCallback(
    (patch) =>
      setPref((p) => {
        const changes = typeof patch === 'function' ? patch(p) : patch
        return { ...p, ...(changes.playSave ? { savedAt: Date.now() } : {}), ...changes }
      }),
    [],
  )
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(pref))
    } catch {
      toast('本次会话空间不足，请检查同步状态')
    }
  }, [pref])
  useEffect(() => {
    const update = () => {
      const el = document.getElementById('discover')
      markFeed(!!el && el.getBoundingClientRect().top <= 40)
    }
    if (page !== 'home') return
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [page, pref.quickOnly])
  const nav = (k) => {
    applyPlan16(null)
    const discover = k === 'discover'
    k = hashPage(k) || 'home'
    if ((hashPage() || page) !== k || (discover && location.hash !== '#discover')) {
      const el = document.getElementById('discover')
      const inDiscover = el && el.getBoundingClientRect().top <= 40
      const feedOffset = inDiscover && el ? Math.max(0, -el.getBoundingClientRect().top) : 0
      history.replaceState({ ...history.state, scroll: window.scrollY, feedOffset }, '', inDiscover ? '#discover' : '#' + (hashPage() || page))
      history.pushState({ back: true, from: page }, '', discover ? '#discover' : '#' + k)
    }
    if (discover) {
      markFeed(true)
      window.dispatchEvent(new CustomEvent('migu-feed', {detail:'推荐'}))
    } else if (k === 'home' && location.hash === '#discover') {
      history.replaceState({}, '', '#home')
      markFeed(false)
    }
    setPage(k)
    reveal(false)
    dialog(null)
    if (!discover) window.scrollTo(0, 0)
  }
  const back = () => (history.state?.back ? history.back() : nav('library'))
  const close = () => {
    applyPlan16(null)
    dialog(null)
  }
  function open(kind, arg) {
    reveal(false)
    if (kind === 'flow16') {
      if (!arg || !games[arg.game]) return
      if (!(arg.warm || arg.boost || arg.record)) return open('continue16', arg.game)
      applyPlan16(null)
      return dialog({ kind, arg })
    }
    if (kind === 'planReady16') {
      applyPlan16(arg)
      if (arg.warm) return dialog({ kind: 'warm', arg: { next: arg.game, flow: true } })
      kind = 'continue16'
      arg = arg.game
    }
    // A manual warm-up has already run or been skipped. Keep boost and recording.
    const warmed = kind === 'afterWarm203'
    if (warmed) kind = 'run'
    const saved = kind === 'run' && (pref.games17?.[arg] || (arg === pref.plan?.game ? pref.plan : null))
    const routine = warmed && saved ? { ...saved, warm: false } : saved
    if (routine && arg !== 'gta6' && (routine.warm || routine.boost || routine.record))
      return open('flow16', routine)
    if (kind === 'run') applyPlan16(null)
    if (kind === 'continue16') kind = 'run'
    if (kind === 'shop' && arg?.kind === 'orders') return nav('mall/orders')
    if (['shop', 'skins', 'playTogether'].includes(kind) && page === 'ops') nav('services')
    if (kind === 'shop' && arg?.kind === 'revive') return dialog({ kind: 'reward15', arg })
    if (kind === 'shop' && arg?.kind === 'pass')
      return arg.game ? dialog({ kind: 'pass17', arg: arg.game }) : nav('perks')
    if (kind === 'game') return nav('game/' + arg)
    if (kind === 'navigate') return nav(arg)
    if (kind === 'run') return open(arg === 'gta6' ? 'concept' : 'launch', arg)
    dialog({ kind, arg })
  }
  useEffect(() => {
    const handle = () => {
      if (document.querySelector('dialog.scene18[open],dialog.sim16[open]')) {
        window.dispatchEvent(new Event('migu-leave19'))
        return
      }
      applyPlan16(null)
      setPage(hashPage() || 'home')
      dialog(null)
      reveal(false)
      const y = history.state?.scroll || 0
      requestAnimationFrame(() => {
        if (location.hash === '#discover') window.dispatchEvent(new Event('migu-feed-align'))
        else window.scrollTo(0, y)
      })
    }
    const hot = (e) => {
      if (e.key === 'Escape') {
        const wasOpen = !!document.querySelector('.showmenu')
        reveal(false)
        if (!wasOpen && !document.querySelector('dialog[open]') && location.hash.startsWith('#game/')) back()
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) open('search')
      }
    }
    window.addEventListener('hashchange', handle)
    window.addEventListener('keydown', hot)
    return () => {
      window.removeEventListener('hashchange', handle)
      window.removeEventListener('keydown', hot)
    }
  }, [])
  const notice = useCallback(
    (t) => {
      toast(t)
      log((old) => [t, ...old].slice(0, 8))
    },
    [toast],
  )
  const act = useCallback(
    async function send(a) {
      if (apiLock.current) return null
      const version = ++seq.current
      if (a) {
        apiLock.current = true
        lock(true)
      }
      try {
        const resp = await fetch(a ? '/api/action' : '/api/state', {
          headers: { 'X-Player': token, 'Content-Type': 'application/json' },
          method: a ? 'POST' : 'GET',
          body: a ? JSON.stringify(a) : undefined,
          signal: AbortSignal.timeout(6000),
        })
        const d = await resp.json()
        if (!resp.ok) {
          if (resp.status === 401) {
            ended17(token)
            return null
          }
          if (a) toast(d.error || '操作失败')
          else fail(true)
          return null
        }
        if (version === seq.current) {
          set(d)
          fail(false)
          if (d.notice) notice(d.notice)
          if (!init.current) {
            init.current = true
            if (
              profile.current &&
              (profile.current.name !== d.me.name || profile.current.avatar !== d.me.avatar)
            )
              send({ type: 'profile', ...profile.current })
            if (!profile.current) update({ profile: { name: d.me.name, avatar: d.me.avatar } })
          }
        }
        return d
      } catch (e) {
        fail(true)
        if (a) toast('本机服务暂时未连接，请稍后再试')
        return null
      } finally {
        if (a) {
          lock(false)
          apiLock.current = false
        }
      }
    },
    [notice, toast],
  )
  const rooms = data.rooms.filter((r) => pref.showDemo || !r.demo),
    mine = getRoom(data)
  const browsingFeed = page === 'home' && inFeed && !modal && !dialogDepth
  // Keep the normal cadence for open teams, matching, and pending requests.
  const stateInterval =
    browsingFeed && !mine && !watch && !data.pending.length && !data.requests.length && !error ? 8000 : 1600
  useEffect(() => {
    act()
    const t = setInterval(() => act(), stateInterval)
    return () => clearInterval(t)
  }, [act, stateInterval])
  useEffect(() => {
    if (!watch) return
    const match = rooms.find((r) => fits(r, watch))
    if (match) {
      watchFor(null)
      notice('找到合适的队伍 · ' + match.title + '，去大厅看看')
    }
  }, [watch, rooms])
  const unread = data.messages.filter(
    (m) => !m.system && m.playerId !== data.me.id && m.time > (lastRead || 0),
  ).length
  useEffect(() => {
    if (page === 'team' && data.messages.length) read(data.messages.at(-1).time)
  }, [page, data.messages.at(-1)?.id])
  const Page = gameId ? GameDetail : (pages[activePage] || pages.home)[2],
    arg = modal?.arg
  const n = data.requests.length + unread,
    displayName = data.me.name
  const staff = page === 'ops' && !!sessionStorage.getItem('migu.op15')
  const pilot = usePilot15(token, staff, toast)
  const core = useCommerce(staff, toast, token)
  const pass17 = usePass17(token, staff, toast)
  const events17 = useEvents17(token, staff, toast)
  const billing17 = useBilling17(token, account, pref, staff)
  const commerce = { ...core, pilot, pass17 }
  useEffect(() => {
    if (page !== 'ops') sessionStorage.removeItem('migu.op15')
  }, [page])
  const pool = usePool(
    token,
    activePage === 'space' ||
      (activePage === 'home' && !browsingFeed) ||
      activePage === 'library' ||
      page === 'ops' ||
      isExtra(gameId) ||
      (modal?.kind === 'flow16' && isExtra(modal.arg?.game)) ||
      activePage === 'services' ||
      modal?.kind === 'launch',
  )
  const previousJobs = useRef([])
  useEffect(() => {
    if (!pool.data) return
    const previous = previousJobs.current
    const complete = pool.data.items.filter((i) => i.mine && i.status === 'ready' && previous.includes(i.id))
    if (complete.length)
      notice(
        complete.map((i) => '《' + games[i.id].name + '》').join('、') +
          '安装演练完成，可在「我的 → 桌面与存档」添加到桌面',
      )
    previousJobs.current = pool.data.items.filter((i) => i.mine && i.status !== 'ready').map((i) => i.id)
  }, [pool.data, notice])
  const pinDesktop = (id) => pinShortcut(id, pref, update, toast)
  const tools = {
    pass17: () => <PassInfo17 id={arg} />,
    reward15: () => <Reward15 arg={arg} />,
    preview13: () => (
      <PoolGuard15 key={arg} id={arg}>
        <Session13 id={arg} />
      </PoolGuard15>
    ),
    again21: () => (
      <PoolGuard15 key={arg.id} id={arg.id}>
        <Session13 id={arg.id} from={arg.from} />
      </PoolGuard15>
    ),
    recap13: () => <Recap13 session={arg} />,
    file13: () => <File13 id={arg} />,
    billing17: () => <BillingDialog17 />,
    images: () => <ImageChoice id={arg} />,
    skins: () => <Skins initial={arg} key={arg ?? 'all'} />,
    playTogether: () => <Together gameId={arg} />,
    accounts: () => <Accounts initial={arg} />,
    shop: () => <Shop key={arg.kind + ':' + (arg.id || '')} arg={arg} />,
    profile: () => <Profile />,
    film: () => <Trailer id={arg} />,
    concept: () => <GtaDemo />,
    guide16: () => <GuideDialog16 target={arg} />,
    gallery: () => <Gallery {...arg} />,
    more: () => <More id={arg} />,
    launch: () => <Launch id={arg} />,
    memo: () => <Memo id={arg} />,
    plan: () => <Plan id={arg} />,
    flow16: () => <RunPlan16 plan={arg} />,
    hardware: () => <Hardware initial={arg} />,
    timer: () => <Timer id={arg} />,
    create: () => <Create seed={arg} />,
    room: () => <RoomDetail id={arg} />,
    confirm: () => <Confirm {...arg} />,
    search: () => <Search />,
    ask: () => <Assistant initial={arg} />,
    rank12: () => (
      <Modal wide="warmmodal">
        <Warmup
          playerId={token}
          onRank={async (samples) => {
            const ok = await act({ type: 'challenge12', game: arg, samples })
            if (ok) {
              close()
              toast('已更新本次上机的个人最佳成绩')
            }
            return !!ok
          }}
        />
        <p className="rankNote12">选择上榜后，昵称和成绩仅在本地菜单共享。可随时撤榜，下机后清除。</p>
      </Modal>
    ),
    warm: () => (
      <Modal wide="warmmodal">
        <Warmup
          playerId={token}
          onClose={() => (arg?.next ? open(arg.flow ? 'continue16' : 'afterWarm203', arg.next) : close())}
          onShare={
            mine && !arg?.next
              ? async (text) => {
                  let ok = await act({ type: 'chat', text })
                  if (ok) toast('已分享到小队')
                  return !!ok
                }
              : null
          }
        />
        {arg?.next && (
          <button className="text skip" onClick={() => open(arg.flow ? 'continue16' : 'afterWarm203', arg.next)}>
            跳过热身，前往{games[arg.next].name}
            <ChevronRight />
          </button>
        )}
      </Modal>
    ),
    news: () => (
      <Modal title="消息与提醒">
        {(mine || n > 0 || data.pending.length > 0) && (
          <ActionRow
            title={mine?.title || '入队申请'}
            text={
              n
                ? data.requests.length + ' 条入队申请 · ' + unread + ' 条新消息'
                : data.pending.length
                  ? '等待队长通过'
                  : '已在小队中'
            }
          >
            <button className="secondary" onClick={() => nav('team')}>
              查看
            </button>
          </ActionRow>
        )}
        {watch && (
          <ActionRow title="等待合适的新招募" text={watch.q}>
            <button className="text green" onClick={() => watchFor(null)}>
              取消提醒
            </button>
          </ActionRow>
        )}
        {!events.length && !watch && !mine && !data.pending.length && (
          <Empty title="暂时没有新消息" desc="新的申请和小队消息会出现在这里。" />
        )}
        {events.map((m, i) => (
          <div className="hint" key={i}>
            {m}
          </div>
        ))}
        {events.length > 0 && (
          <button className="text" onClick={() => log([])}>
            清除已读
          </button>
        )}
      </Modal>
    ),
  }
  return (
    <State.Provider
      value={{
        billing17,
        events17,
        journal,
        pilot,
        commerce,
        pool,
        pinDesktop,
        page,
        automatic: pref.autoplay ?? motion,
        covered: !!modal || drawer || dialogDepth > 0,
        adjustDialogs,
        hoverId,
        hover,
        snack,
        listing,
        setListing,
        shelf,
        setShelf,
        slide,
        setSlide,
        back,
        pref,
        data,
        mine,
        rooms,
        act,
        toast,
        update,
        nav,
        clearListing16: () => {
          if (!page.startsWith('mall/') || page.split('/').length !== 4) return
          const base = page.split('/').slice(0, 3).join('/')
          history.replaceState(history.state, '', '#' + base)
          setPage(base)
        },
        open,
        close,
        activePlan16,
        busy,
        token,
        watch,
        setWatch: watchFor,
      }}
    >
      <MilaProvider20 reveal={reveal}>
      <div
        className={
          'shell theme-' +
          pref.theme +
          ' ' +
          (drawer ? 'showmenu ' : '') +
          (hidden ? 'collapsed ' : '') +
          (gameId || page === 'home' ? 'panorama ' : '') +
          (gameId ? 'detailRoute' : page === 'home' ? 'homeRoute' : '')
        }
      >
        {drawer && <button className="veil" onClick={() => reveal(false)} aria-label="收起菜单" />}
        <aside aria-label="主菜单">
          <div className="brandrow">
            <button aria-label="migu 首页" className="brand" onClick={() => nav('home')}>
              <img src="/mark.svg" alt="" />
              <img className="migu-word" src="/art/migu.svg" alt="migu" />
            </button>
            <button
              className="sq hideAside"
              onClick={() => {
                reveal(false)
                if (matchMedia('(min-width:946px)').matches) hide(true)
              }}
              aria-label="隐藏侧边栏"
            >
              <PanelLeft />
            </button>
          </div>
          <button className="finder" onClick={() => open('search')}>
            <Lens size={17} />
            <span>搜索</span>
            <kbd>{/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>
          </button>
          <nav>
            {['home', 'discover', ...destinations17.filter((k) => k !== 'space' && k !== 'home')]
              .map((k) => {
                const [label, Symbol] = k === 'discover' ? ['发现', Compass] : pages[k]
                const active = (page === 'home' && inFeed ? 'discover' : parent17(page)) === k
                return (
                  <button
                    key={k}
                    className={'navitem' + (active ? ' active' : '')}
                    aria-label={label}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => nav(k)}
                  >
                    <Symbol />
                    {label}
                    {k === 'lobby' &&
                      (n > 0 ? <span className="counter">{n}</span> : mine && <i className="dot" />)}
                  </button>
                )
              })}
          </nav>
          {mine && (
            <button className="navitem v7-team" aria-label="我的小队" onClick={() => nav('team')}>
              <Icon id={mine.game} size={24} />
              <span>
                {mine.title}
                <small>
                  {mine.members.length}/{mine.cap} · 我的小队
                </small>
              </span>
              <ChevronRight size={14} />
            </button>
          )}
          <div className="starlist">
            <div className="navhead">
              我的收藏
              <button
                aria-label="添加收藏"
                title="前往游戏库添加收藏"
                onClick={() => {
                  setListing((v) => ({ ...v, q: '', tag: '', group: '全部' }))
                  nav('library')
                }}
              >
                <Plus size={15} />
              </button>
            </div>
            {pref.fav.map(
              (id) =>
                games[id] && (
                  <button
                    key={id}
                    className={'navitem fav ' + (gameId === id ? 'chosenFav' : '')}
                    onClick={() => open('game', id)}
                  >
                    <Icon id={id} size={26} />
                    <span>{games[id].name}</span>
                  </button>
                ),
            )}
            {!pref.fav.length && (
              <button
                className="text"
                onClick={() => {
                  setListing((v) => ({ ...v, q: '', tag: '', group: '全部' }))
                  nav('library')
                }}
              >
                添加游戏
              </button>
            )}
          </div>
          <MilaEntry20 />
          <div className={'navbottom mine18' + (parent17(page) === 'space' ? ' selected18' : '')}>
            <button
              className="user"
              onClick={() => nav('space')}
              aria-label="我的"
              aria-current={parent17(page) === 'space' ? 'page' : undefined}
            >
              <Avatar player={data.me} size={34} />
              <span>
                <b>{displayName}</b>
                <small>我的</small>
              </span>
            </button>
            <button
              className="sq"
              title="个人信息与设置"
              aria-label="个人信息"
              onClick={() => nav('space/account')}
            >
              <Settings2 size={17} />
            </button>
          </div>
        </aside>
        <main>
          <div className="content">
            <header className="top">
              <div className="toolbar">
                <button className="glass sq burger" onClick={() => reveal(true)} aria-label="展开菜单">
                  <Menu />
                </button>
                {hidden && (
                  <button className="glass sq showAside" onClick={() => hide(false)} aria-label="显示侧边栏">
                    <PanelLeft />
                  </button>
                )}
                {gameId && (
                  <button className="glass sq dockBack9" aria-label="返回" onClick={back}>
                    <ChevronLeft size={19} />
                  </button>
                )}
                {page === 'home' && (
                  <button
                    className="v7-search"
                    aria-label="搜索游戏、玩法或服务"
                    onClick={() => open('search')}
                  >
                    <Lens size={17} />
                    <span>搜索游戏、玩法或服务</span>
                    <kbd>{/Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
                  </button>
                )}
              </div>
              <div className="row controls">
                <MilaEntry20 small />
                <TimerChip />
                <PerkMenu11 />
                {page !== 'ops' && (
                  <button
                    className="site glass seatBtn17"
                    onClick={() => open('billing17')}
                    aria-label="计费账号与下机"
                  >
                    <i
                      style={
                        error || ['error', 'conflict'].includes(billing17.status)
                          ? { background: '#ff9961' }
                          : {}
                      }
                    />
                    {error ? '连接中断' : billing17.seat + ' 号机'}
                    <ChevronDown size={14} />
                  </button>
                )}
                <button className="glass sq quickSearch" onClick={() => open('search')} aria-label="搜索">
                  <Lens />
                </button>
                <button className="sq glass bell" onClick={() => open('news')} aria-label="消息与提醒">
                  <Bell />
                  {(n > 0 || events.length > 0 || watch) && <i />}
                </button>
              </div>
            </header>
            {error && (
              <div className="offline">
                <WifiOff size={16} />
                本机服务暂时未连接，正在重试。请保持启动窗口运行。
              </div>
            )}
            <Page
              key={activePage === 'mall' ? page.split('/').slice(0, 3).join('/') : page}
              id={activePage === 'records' ? page.split('/')[1] : gameId}
              section={activePage === 'mall' ? page.split('/')[1] || 'play' : undefined}
              initialListing={activePage === 'mall' ? page.split('/')[3] : undefined}
              gameId={activePage === 'mall' ? page.split('/')[2] : undefined}
            />
          </div>
        </main>
        <div className="mobile">
          {destinations17.map((k) => {
            const [v, I] = pages[k]
            return (
              <button key={k} className={parent17(page) === k ? 'green' : ''} onClick={() => nav(k)}>
                {k === 'space' ? <Avatar player={data.me} size={21} /> : <I size={20} />}
                {k === 'services' ? '服务' : k === 'lobby' ? '开黑' : v}
              </button>
            )
          })}
        </div>
        {modal && <React.Fragment key={modal.kind}>{tools[modal.kind]()}</React.Fragment>}
        {snack &&
          (!modal ? (
            <div role="status" className="toast">
              {snack}
            </div>
          ) : null)}
      </div>
      </MilaProvider20>
    </State.Provider>
  )
}
enterSeat(token, () => {
  const root = createRoot(document.getElementById('root'))
  root.render(<BillingGate17 token={token}>{(account) => <App account={account} />}</BillingGate17>)
  return () => root.unmount()
})

import './v13.css'
import './v17.css'
import './v18.css'
import './stats19.css'
