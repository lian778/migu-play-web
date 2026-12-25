import { LibraryMila20 } from './Mila20'
import { QuickStats19 } from './Stats19'
import { hasStats19 } from './records19.js'
import { Identity16 } from './Identity16'
import { ReportEntry13 } from './Report13'
import React, { useState, useRef, useEffect } from 'react'
import {
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  ArrowUpRight,
  Trophy,
  Pin,
  PinOff,
  Link2,
  Clock3,
  UsersRound,
  Flag,
  BookOpen,
  Compass,
  MapPinned,
  Aperture,
  Sparkles,
  LockKeyhole,
  Zap,
  X,
} from 'lucide-react'
import { games } from './data'
import { ownedGames, providers } from './accountData'
import { useApp, Heading } from './base'
import { historyRows, allBadges, played, dateOf, minutesOf } from './recordSeed'
import './records.css'

const emblems = {
  相册: Aperture,
  时钟: Clock3,
  闪电: Zap,
  地图: MapPinned,
  书本: BookOpen,
  星芒: Sparkles,
  奖杯: Trophy,
  组队: UsersRound,
  旗帜: Flag,
  指南针: Compass,
}
const nameOf = (id) => (id === 'gta6' ? 'GTA VI · PC 移植概念版' : games[id]?.name)
const platformLabel = (r) => (r.id === 'gta6' ? 'PC 移植概念演示' : r.platform)
const dateLabel = (day) => (day === 0 ? '今天' : day === 1 ? '昨天' : dateOf(day))
const gameBy = (id) => historyRows.find((g) => g.id === id)

const ratio = (r) => Math.round((r.earned / r.badges.length) * 100)
function Medal({ badge, large = false }) {
  const Mark = badge.done ? emblems[badge.symbol] : LockKeyhole
  return (
    <span
      className={
        'rc-medal ' +
        (!badge.done ? 'rc-locked ' : badge.key.endsWith('-0') ? 'rc-gold ' : 'rc-blue ') +
        (large ? 'rc-big' : '')
      }
      aria-hidden="true"
    >
      <span>
        <Mark />
      </span>
    </span>
  )
}
function Tabs({ value, set, items, label }) {
  return (
    <div role="group" aria-label={label} className="rc-tabs">
      {items.map((t) => (
        <button key={t} aria-pressed={value === t} onClick={() => set(t)}>
          {t}
        </button>
      ))}
    </div>
  )
}
function Stat({ label, value, suffix }) {
  return (
    <span className="rc-stat">
      <strong>
        {value}
        <em>{suffix}</em>
      </strong>
      <small>{label}</small>
    </span>
  )
}
function BadgeDialog({ badge, close, pinned }) {
  const { update } = useApp()
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    d.showModal()
    return () => {
      d.close()
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <dialog
      className="rc-dialog"
      ref={ref}
      onCancel={close}
      aria-label="成就详情"
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="rc-sheet">
        <button className="rc-dismiss" aria-label="关闭成就详情" onClick={close}>
          <X size={17} />
        </button>
        <small>{nameOf(badge.id)} · 模拟成就</small>
        <Medal badge={badge} large />
        <h3>{badge.title}</h3>
        <p>{badge.goal}</p>
        <progress value={badge.progress} max={badge.target} />
        <small>
          {badge.done ? dateOf(badge.ago) + ' 解锁' : '尚未解锁'} · {badge.progress} / {badge.target}
        </small>
        {badge.done ? (
          <button
            className="primary"
            onClick={() => {
              update({ recordBadge: pinned ? null : badge.key })
              close()
            }}
          >
            {pinned ? <PinOff size={17} /> : <Pin size={17} />}
            {pinned ? '取消展示' : '展示在我的档案'}
          </button>
        ) : (
          <button className="secondary" onClick={close}>
            知道了
          </button>
        )}
      </div>
    </dialog>
  )
}
function Banner({ row }) {
  const { nav } = useApp()
  const item = row
  const game = games[item.id]
  return (
    <section
      className="rc-banner"
      style={{
        '--rc-position': item.id === 'gta6' ? '7%' : '27%',
        '--rc-backdrop': 'url("' + game.hero + '")',
      }}
    >
      <div className="rc-label">
        <img alt="" src={game.icon} />
        <div>
          <h3>{nameOf(item.id)}</h3>
          <small>{platformLabel(row) + ' · ' + row.rank}</small>
        </div>
      </div>
      <div className="rc-metrics">
        <Stat label="累计时长" value={row.hours} suffix=" 小时" />
        <Stat label="近 30 天" value={(played(row, 30) / 60).toFixed(1)} suffix=" 小时" />
        <Stat label="已解锁成就" value={row.earned} suffix={' / ' + row.badges.length} />
      </div>
      <div className="rc-hero-actions">
        <button className="secondary" onClick={() => nav('game/' + row.id)}>
          游戏详情
          <ArrowUpRight size={16} />
        </button>
        {['lol', 'val', 'cs2', 'delta'].includes(row.id) && (
          <button className="primary" onClick={() => nav('mall/play/' + row.id)}>
            找陪玩
            <UsersRound size={16} />
          </button>
        )}
      </div>
    </section>
  )
}
function Activity({ rows, days, setDays }) {
  const [chosen, setChosen] = useState(null)
  const mins = Array.from({ length: days }, (_, i) =>
    rows.reduce((s, r) => r.logs.reduce((a, t) => a + (t[0] === i ? t[2] : 0), s), 0),
  )
  const current = chosen == null || chosen >= days ? null : chosen
  const sum = mins.reduce((a, b) => a + b, 0),
    max = Math.max(...mins, 1)
  const selectedGames = rows.filter((r) => r.logs.some((t) => t[0] === current))
  return (
    <section className="rc-activity">
      <div className="rc-title">
        <h3>游玩时长</h3>
        <Tabs
          value={'近 ' + days + ' 天'}
          items={['近 7 天', '近 30 天']}
          set={(s) => {
            setDays(s.includes('30') ? 30 : 7)
            setChosen(null)
          }}
          label="时长周期"
        />
      </div>
      <div className="rc-chart-number">
        {minutesOf(current == null ? sum : mins[current])}
        <small>
          {current == null
            ? mins.filter(Boolean).length + ' 天活跃'
            : dateOf(current) +
              ' · ' +
              (selectedGames.length
                ? selectedGames.map((r) => (r.id === 'gta6' ? 'GTA VI' : games[r.id].name)).join('、')
                : '未游玩')}
        </small>
      </div>
      <div className={'rc-bars rc-bars-' + days}>
        {mins.map((m, i) => {
          const d = days - 1 - i,
            t = mins[d]
          return (
            <button
              key={d}
              title={dateOf(d) + ' · ' + minutesOf(t)}
              aria-label={dateOf(d) + ' · ' + minutesOf(t)}
              aria-pressed={current === d}
              onClick={() => setChosen(current === d ? null : d)}
            >
              <span style={{ height: ((t / max) * 88 || 2) + 'px' }} />
              <small>{days === 7 || (i % 6 === 0 && i < 26) || i === 29 ? dateOf(d) : ''}</small>
            </button>
          )
        })}
      </div>
    </section>
  )
}
function Achievements({ list, show, pinned }) {
  const [filter, set] = useState('全部')
  const [more, expand] = useState(false)
  const rows = list
    .filter((b) => filter === '全部' || (b.done ? '已解锁' : '未解锁') === filter)
    .sort((a, b) => Number(b.done) - Number(a.done) || (a.ago ?? 1e3) - (b.ago ?? 1e3))
  return (
    <section className="rc-achievements">
      <div className="rc-title">
        <h3>成就墙</h3>
        <Tabs
          value={filter}
          set={(v) => {
            set(v)
            expand(false)
          }}
          items={['全部', '已解锁', '未解锁']}
          label="筛选成就"
        />
      </div>
      <div className="rc-grid">
        {rows.slice(0, more ? undefined : 6).map((b) => (
          <button
            className="rc-badge"
            key={b.key}
            onClick={() => show(b)}
            aria-label={'成就 ' + b.title + ' · ' + nameOf(b.id)}
          >
            <Medal badge={b} />
            <span>
              <b>
                {b.title}
                {pinned?.key === b.key && <Pin size={12} />}
              </b>
              <small>
                {list.length > 6 ? (b.id === 'gta6' ? 'GTA VI' : games[b.id].name) + ' · ' : ''}
                {b.done ? dateOf(b.ago) + ' 解锁' : b.progress + ' / ' + b.target}
              </small>
            </span>
          </button>
        ))}
      </div>
      {rows.length > 6 && (
        <button className="rc-more" onClick={() => expand(!more)}>
          {more ? '收起' : '查看全部 ' + rows.length + ' 项'}
          <ChevronDown size={16} />
        </button>
      )}
    </section>
  )
}
function GameList({ rows, days }) {
  const { nav } = useApp()
  const [sort, change] = useState('最近玩过')
  const sorted = [...rows].sort((a, b) =>
    sort === '累计时长' ? b.hours - a.hours : sort === '成就进度' ? ratio(b) - ratio(a) : a.latest - b.latest,
  )
  return (
    <section className="rc-games">
      <div className="rc-title">
        <h3>
          示例游戏 <small>{rows.length} 款</small>
        </h3>
        <select aria-label="游戏排序" value={sort} onChange={(e) => change(e.target.value)}>
          {['最近玩过', '累计时长', '成就进度'].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      {sorted.map((r) => (
        <button
          key={r.id}
          className="rc-game"
          aria-label={'查看' + nameOf(r.id) + '数据'}
          onClick={() => {
            nav('records/' + r.id)
            history.replaceState({ ...history.state, demo16: r.id }, '')
          }}
        >
          <img alt="" src={r.id === 'gta6' ? games[r.id].shots[0] : games[r.id].art} />
          <span className="rc-game-title">
            <b>{nameOf(r.id)}</b>
            <small>
              {dateLabel(r.latest)} · {r.rank}
            </small>
          </span>
          <span className="rc-length">
            <b>{r.hours} 小时</b>
            <small>
              近 {days} 天 {+(played(r, days) / 60).toFixed(1)} h
            </small>
          </span>
          <span className="rc-complete">
            <span>
              <Trophy size={13} />
              {r.earned}/{r.badges.length}
            </span>
            <progress value={r.earned} max={r.badges.length} />
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
    </section>
  )
}
function Logs({ row, days }) {
  const [all, set] = useState(false)
  const data = row.logs.filter((t) => all || t[0] < days)
  const wins = data.filter((t) => ['胜利', '撤离'].includes(t[3])).length
  const competition = ['lol', 'val', 'cs2', 'delta'].includes(row.id)
  return (
    <section className="rc-games">
      <div className="rc-title">
        <h3>{competition ? '近期战绩' : '游玩足迹'}</h3>
        <Tabs
          label="记录周期"
          value={all ? '全部' : '近 ' + days + ' 天'}
          set={(t) => set(t === '全部')}
          items={['近 ' + days + ' 天', '全部']}
        />
      </div>
      <p className="rc-summary">
        {data.length} 次游玩 · {minutesOf(data.reduce((sum, t) => sum + t[2], 0))}
        {competition && data.length
          ? ' · ' +
            wins +
            (row.id === 'delta' ? ' 次撤离 · 撤离率 ' : ' 胜 · 胜率 ') +
            Math.round((100 * wins) / data.length) +
            '%'
          : ''}
      </p>
      {data.map(([day, time, minutes, outcome, mode, detail]) => (
        <div className="rc-log" key={day + time}>
          <b
            className={
              ['失败', '失利'].includes(outcome)
                ? 'rc-fail'
                : ['胜利', '撤离'].includes(outcome)
                  ? 'rc-win'
                  : ''
            }
          >
            {outcome}
          </b>
          <span>
            <b>{mode}</b>
            <small>{detail}</small>
          </span>
          <span>
            {dateLabel(day)} {time}
            <small>{minutesOf(minutes)}</small>
          </span>
        </div>
      ))}
      {!data.length && (
        <button className="rc-more" onClick={() => set(true)}>
          查看更早的记录
        </button>
      )}
      <small className="rc-log-note">记录样本覆盖 11 月 17 日至 12 月 16 日，累计时长含更早的游玩。</small>
    </section>
  )
}
export function Records({ id }) {
  const { pref, nav, open } = useApp()
  const [platform, select] = useState('全部')
  const [days, setDays] = useState(7)
  const [badge, show] = useState(null)
  const row = gameBy(id)
  const [demo, showDemo] = useState(!!id && history.state?.demo16 === id)
  useEffect(() => showDemo(!!id && history.state?.demo16 === id), [id])
  const linked = ownedGames(pref).filter((x) => (!id || x.id === id) && !x.demo)
  if ((linked.length && !demo) || (id && games[id] && id !== 'gta6' && (!row || !demo)))
    return (
      <div className="page rc-page">
        <Heading label={id ? nameOf(id) + ' · 游戏数据' : '我的游戏数据'}>
          {id ? (
            <button className="secondary" onClick={() => nav('records')}>
              <ArrowLeft size={16} />
              全部游戏
            </button>
          ) : (
            <button className="secondary" onClick={() => open('accounts')}>
              管理游戏库
            </button>
          )}
        </Heading>
        {(!id || hasStats19(id)) && <QuickStats19 game={id} />}
        <ReportEntry13 game={id} />
        {linked.map((item) => (
          <button
            className="rc-brief"
            key={item.provider + item.id}
            onClick={() => (id ? open('accounts', item.provider) : nav('records/' + item.id))}
          >
            <span className="rc-brief-icon">
              <Clock3 size={22} />
            </span>
            <span className="rc-main">
              <b>{id ? providers[item.provider] + ' · 累计时长' : nameOf(item.id)}</b>
              <small>{id ? '本地导入 · 以导入时记录为准' : providers[item.provider] + ' · 本地导入'}</small>
            </span>
            <span className="rc-inline">
              {item.hours == null ? '未保留时长' : Number(item.hours.toFixed(2)) + ' 小时'}
            </span>
            <ChevronRight size={17} />
          </button>
        ))}
        <p className="desc">
          {linked.length ? '导入清单不含战绩和成就。' : '暂无这款游戏的游玩记录和成就。'}
        </p>
        <div className="actions">
          {id && (
            <button className="secondary" onClick={() => open('accounts')}>
              关联游戏库
            </button>
          )}
          {id && (
            <button className="primary" onClick={() => nav('game/' + id)}>
              查看游戏
            </button>
          )}
          {(!id || (row && !linked.length)) && (
            <button className="secondary" onClick={() => showDemo(true)}>
              查看模拟战绩
            </button>
          )}
        </div>
      </div>
    )
  const pinned =
    pref.recordBadge === null
      ? null
      : allBadges.find((b) => b.key === pref.recordBadge && b.done) || allBadges[0]
  const rows = row ? [row] : historyRows.filter((r) => platform === '全部' || r.platform === platform)
  return (
    <div className="page rc-page">
      <Heading label="游戏数据" extra={<span className="rc-demo">模拟数据</span>}>
        {row ? (
          <button className="secondary" onClick={() => nav('records')}>
            <ArrowLeft size={16} />
            全部游戏
          </button>
        ) : linked.length ? (
          <button className="secondary" onClick={() => showDemo(false)}>
            返回导入记录
          </button>
        ) : (
          <button className="secondary" onClick={() => open('accounts')}>
            <Link2 size={16} />
            关联游戏库
          </button>
        )}
      </Heading>
      {(!id || hasStats19(id)) && <QuickStats19 game={id} />}
      {row ? (
        <Banner row={row} />
      ) : (
        <Identity16>
          {pinned && (
            <button
              className="featured16"
              aria-label={'展示成就 ' + pinned.title}
              onClick={() => show(pinned)}
            >
              <Medal badge={pinned} />
              {pinned.title}
              <ChevronRight size={13} />
            </button>
          )}
        </Identity16>
      )}
      <ReportEntry13 game={row?.id} />
      {!row && (
        <div className="rc-routing">
          <Tabs
            label="筛选平台"
            value={platform}
            set={select}
            items={['全部', 'Steam', 'WeGame', '概念演示']}
          />
          <LibraryMila20 {...{ rows, days, platform }} />
        </div>
      )}
      <div className="rc-columns">
        {row ? <Logs row={row} days={days} /> : <GameList rows={rows} days={days} />}
        <div className="rc-side" key={platform}>
          <Activity rows={rows} days={days} setDays={setDays} />
          <Achievements list={rows.flatMap((r) => r.badges)} show={show} pinned={pinned} />
        </div>
      </div>
      <p className="rc-foot">
        战绩、时长和成就均为本机模拟，独立于关联的游戏库。成就由菜单提供示例，不代表官方奖杯或真实账号进度。
      </p>
      {badge && <BadgeDialog badge={badge} close={() => show(null)} pinned={pinned?.key === badge.key} />}
    </div>
  )
}
