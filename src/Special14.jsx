import React, { useState, useEffect } from 'react'
import {
  ArrowUpRight,
  ArrowDown01,
  Check,
  Cherry,
  Clover,
  Diamond,
  Flame,
  Grid2X2,
  Layers,
  Moon,
  RotateCcw,
  Star,
  Target,
  Timer,
} from 'lucide-react'
import { Modal, useApp } from './base'
import { DeskPanel, groups as deskGroups, useDesk } from './Desk9'
import './special14.css'

const art = '/art/extras14/'
const tencent = 'https://syzs.qq.com/'
const mobile = [
  { id: 'syzs', name: '腾讯手游助手', image: art + 'syzs.ico', url: tencent },
  { id: 'mumu', name: 'MuMu 模拟器', image: art + 'mumu.ico', url: 'https://mumu.163.com/' },
  ...[
    ['王者荣耀', 'com.tencent.tmgp.sgame'],
    ['和平精英', 'com.tencent.tmgp.pubgmhd'],
    ['金铲铲之战', 'com.tencent.jkchess'],
    ['蛋仔派对', 'com.tencent.tmgp.party'],
    ['我的世界', 'com.netease.x19'],
    ['植物大战僵尸2', 'com.tencent.tmgp.pvz2hdtxyyb'],
  ].map(([name, pkg]) => {
    const id = pkg.split('.').at(-1)
    return { id, name, image: art + id + '.png', url: tencent + 'appdetail/' + pkg, game: true }
  }),
]
const arcade = [
  {
    id: 'aim',
    name: '点靶练习',
    glyph: Target,
    color: '#ff6549',
    rule: '连续点中 12 个亮起的靶心，点中第一个开始计时。',
  },
  {
    id: 'count',
    name: '数字接力',
    glyph: ArrowDown01,
    color: '#4887ff',
    rule: '按顺序点完 1 到 16。点中数字 1 开始计时。',
  },
  {
    id: 'pair',
    name: '翻牌配对',
    glyph: Layers,
    color: '#9f65fe',
    rule: '每次翻两张牌，用尽量少的次数找出全部 6 对。',
  },
  {
    id: 'light',
    name: '点亮方格',
    glyph: Grid2X2,
    color: '#12b998',
    rule: '点一下会切换自己与上下左右的亮暗。试着全部点亮。',
  },
  { id: 'warm', name: '反应训练', glyph: Timer, color: '#e48b22' },
]

function Shelf({ items, columns, onPick }) {
  return (
    <div className="q-grid special-grid14" style={{ '--qcols': columns }}>
      {items.map((item) => {
        const Glyph = item.glyph
        return (
          <button
            key={item.id}
            className="q-tap special-item14"
            title={item.name}
            onClick={() => onPick(item)}
          >
            <span
              className={'q-art ' + (item.image ? 'special-art14' : 'special-glyph14')}
              style={{ '--tint14': item.color }}
            >
              {item.image ? (
                <img
                  src={item.image.startsWith('/') ? item.image : '/art/desk9/' + item.image}
                  draggable="false"
                  alt=""
                />
              ) : (
                <Glyph strokeWidth={1.9} />
              )}
            </span>
            <span className="q-name">{item.name}</span>
          </button>
        )
      })}
    </div>
  )
}

function MobileLink({ item, close }) {
  const client = item.game ? '腾讯手游助手' : item.name
  return (
    <Modal title={item.name} onClose={close} wide="d9-panel">
      <div className="d9-client">
        <img src={item.image} className="d9-mark" alt="" />
        <p>
          {item.game
            ? '在已安装腾讯手游助手的机位，打开助手后搜索「' + item.name + '」，按客户端提示登录。'
            : '请从桌面打开 ' + client + '。如果机位未安装，请联系网管确认是否支持。'}
        </p>
      </div>
      <div className="d9-actions">
        <a className="d9-primary" href={item.url} target="_blank" rel="noreferrer">
          {item.game ? '查看电脑版详情' : '访问官网'} <ArrowUpRight size={15} />
        </a>
        {item.game && (
          <a href={tencent} target="_blank" rel="noreferrer">
            腾讯手游助手官网 <ArrowUpRight size={15} />
          </a>
        )}
        {client === '腾讯手游助手' && (
          <a href={tencent + 'support/6757'} target="_blank" rel="noreferrer">
            运行条件 <ArrowUpRight size={15} />
          </a>
        )}
      </div>
    </Modal>
  )
}

function shuffle(n) {
  const list = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const prev = list[i]
    list[i] = list[j]
    list[j] = prev
  }
  return list
}

// Start from the solved board and apply legal, reversible moves.
function toggle(lights, index) {
  const x = index % 3,
    y = Math.floor(index / 3)
  return lights.map((on, i) => (Math.abs((i % 3) - x) + Math.abs(Math.floor(i / 3) - y) <= 1 ? !on : on))
}
function newBoard(mode) {
  if (mode === 'light') return shuffle(9).slice(0, 4).reduce(toggle, Array(9).fill(true))
  if (mode === 'pair') return shuffle(12).map((v) => v % 6)
  return shuffle(16)
}

const symbols = [
  [Clover, '四叶草', '#74f8ba'],
  [Diamond, '钻石', '#67bbff'],
  [Moon, '月亮', '#ceacff'],
  [Star, '星星', '#ffd570'],
  [Flame, '火焰', '#ff8c52'],
  [Cherry, '樱桃', '#ff799c'],
]
function MiniRound({ item, restart }) {
  const mode = item.id
  const [board, change] = useState(() => newBoard(mode))
  const [done, collect] = useState([])
  const [choice, flip] = useState([])
  const [turns, count] = useState(0)
  const [start, begin] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const timed = mode === 'count' || mode === 'aim'
  const total = mode === 'aim' ? 12 : board.length
  const progress = mode === 'light' ? board.filter(Boolean).length : done.length
  const won = progress === total
  useEffect(() => {
    if (start === null || won) return
    const timer = setInterval(() => setElapsed(performance.now() - start), 100)
    return () => clearInterval(timer)
  }, [start, won])

  function play(i) {
    if (won || (mode !== 'aim' && done.includes(i))) return
    if (mode === 'light') {
      change(toggle(board, i))
      count(turns + 1)
    } else if (mode === 'pair') {
      if (choice.length !== 1) {
        flip([i])
        return
      }
      const first = choice[0]
      if (i === first) return
      count(turns + 1)
      if (board[i] === board[first]) {
        collect([...done, first, i])
        flip([])
      } else flip([first, i])
    } else {
      const hit = board[i] === progress
      if (start === null && !hit) return
      count(turns + 1)
      if (!hit) return
      const now = performance.now()
      if (start === null) begin(now)
      else setElapsed(now - start)
      collect([...done, i])
    }
  }
  const summary = timed ? (elapsed / 1000).toFixed(2) + ' 秒' : turns + (mode === 'pair' ? ' 次' : ' 步')
  return (
    <>
      <p>{item.rule}</p>
      <div className="mini-status14">
        <b role="status">
          {won
            ? '挑战完成'
            : mode === 'pair'
              ? '配对 ' + progress / 2 + ' / 6'
              : mode === 'light'
                ? '点亮 ' + progress + ' / 9'
                : mode === 'count'
                  ? '下一个 ' + (progress + 1)
                  : '命中 ' + progress + ' / 12'}
        </b>
        {timed && <span>失误 {turns - done.length}</span>}
        <strong>{summary}</strong>
      </div>
      <div className={'mini-board14 game-' + mode}>
        {board.map((v, i) => {
          const solved = mode !== 'aim' && done.includes(i)
          const up = mode === 'pair' && (solved || choice.includes(i))
          const lit = (mode === 'aim' && v === progress && !won) || (mode === 'light' && v)
          const [Glyph, name, color] = symbols[v] || []
          const label =
            mode === 'count'
              ? String(v + 1)
              : mode === 'pair'
                ? up
                  ? name
                  : '背面'
                : mode === 'aim'
                  ? lit
                    ? '靶心'
                    : '空位'
                  : v
                    ? '亮'
                    : '暗'
          return (
            <button
              key={i}
              aria-label={mode === 'count' ? label : i + 1 + ' 号 · ' + label}
              data-on={lit || up}
              disabled={won || solved}
              onClick={() => play(i)}
            >
              {mode === 'aim' && lit && <Target />}
              {mode === 'count' && (solved ? <Check /> : v + 1)}
              {mode === 'pair' && (up ? <Glyph color={color} /> : <i />)}
            </button>
          )
        })}
      </div>
      <button className={'mini-again14' + (won ? ' won' : '')} onClick={restart}>
        <RotateCcw size={15} />
        {won ? '再玩一次' : '重新开始'}
      </button>
    </>
  )
}

// 首页和搜索共用同一份入口与打开逻辑，避免搜索结果指向过期的工具。
const categories = [
  { title: '手游模拟', items: mobile },
  { title: '小游戏', items: arcade },
  ...deskGroups.map(({ title, items }) => ({ title: title === '本地应用' ? '常用软件' : title, items })),
]
const term = (text) => text.toLowerCase().replace(/\s/g, '')
export function findShortcuts(text) {
  const query = term(text).replace(/^(?:帮我|请)?(?:打开|启动|查看|运行|进入)/, '')
  if (!query) return []
  const matches = new Map()
  for (const { title, items } of categories) {
    if (query === title || (query === '本地应用' && title === '常用软件')) return [{ title, exact: true }]
    for (const item of items) {
      const names = [item.name, ...(item.aliases || [])].map(term)
      const exact = names.includes(query)
      if (!matches.has(item.id) && names.some((n) => n.includes(query)))
        matches.set(item.id, { title, item, exact })
    }
  }
  return [...matches.values()].sort((a, b) => Number(b.exact) - Number(a.exact))
}

export function useShortcuts(onClose) {
  const { open, setShelf, nav } = useApp()
  const { panel, setPanel, launch, close } = useDesk(onClose)
  const [round, replay] = useState(0)
  function pick(item) {
    if (item.id === 'warm') return open('warm')
    if (mobile.includes(item) || arcade.includes(item)) return setPanel(item)
    launch(item)
  }
  function select({ title, item }) {
    if (item) return pick(item)
    setShelf({ tab: 0, genre: title, index: 0, skip: 0 })
    nav('home')
  }
  const dialog = !panel ? null : mobile.includes(panel) ? (
    <MobileLink item={panel} close={close} />
  ) : arcade.includes(panel) ? (
    <Modal title={panel.name} onClose={close} wide="mini14">
      <MiniRound key={round} item={panel} restart={() => replay((n) => n + 1)} />
    </Modal>
  ) : (
    <DeskPanel panel={panel} close={close} />
  )
  return { pick, select, dialog }
}

export function Special14({ category, columns }) {
  const { pick, dialog } = useShortcuts()
  const { items } = categories.find(({ title }) => category === title)
  return (
    <>
      <Shelf columns={columns} items={items} onPick={pick} />
      {dialog}
    </>
  )
}
