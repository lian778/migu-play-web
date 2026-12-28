import { RoastButton20, useMilaMatch20 } from './Mila20'
import React, { useEffect, useState, useRef, useId } from 'react'
import {
  ChartNoAxesCombined,
  Search,
  ArrowUpRight,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
  Check,
  Target,
  ExternalLink,
} from 'lucide-react'
import { Icon, Avatar, useApp } from './base'
import { ServiceNav17 } from './ServiceNav17'
import { games } from './data'
import { tools19 } from './statsTools19'
import {
  games19,
  records19,
  previousMatches19,
  summary19,
  supported19,
  comparison19,
  digits19,
  hasStats19,
} from './records19.js'

const titleOf = (id) => games[id].name
const primary = ['lol', 'val', 'delta', 'cs2', 'naraka', 'pubg', 'dota', 'apex']
const metricName = (x) => x.score.replace('场均', '')
function lineup19(me) {
  return [
    { ...me, code: '1024' },
    { name: '白茶', avatar: 10, code: '2086' },
    { name: '落日', avatar: 1, code: '3125' },
  ]
}
function Sources19({ id }) {
  return (
    <div className="st-links19">
      {tools19[id].map(([name, note, url]) => (
        <a href={url} title={note} target="_blank" rel="noopener noreferrer" key={name}>
          <strong>{name}</strong> <span>{note}</span>
          <ArrowUpRight size={14} />
        </a>
      ))}
    </div>
  )
}
export function QuickStats19({ game }) {
  const { nav } = useApp()
  const ids = hasStats19(game) ? [game] : primary
  const go = (id) => nav('services/stats/' + id)
  return (
    <section className="st-quick19" aria-label="战绩查询快捷入口">
      <button className="st-open19" onClick={() => go(ids[0])}>
        <ChartNoAxesCombined size={18} />
        战绩查询
        <ChevronRight size={14} />
      </button>
      <div>
        {ids.map((id) => (
          <button
            key={id}
            title={titleOf(id)}
            aria-label={'查' + titleOf(id) + '战绩'}
            onClick={() => go(id)}
          >
            <Icon id={id} size={29} />
            <span>{titleOf(id)}</span>
          </button>
        ))}
      </div>
      <button className="st-all19" onClick={() => go(ids[0])}>
        {ids.length === 1 ? '查看分析' : '全部'}
        <ChevronRight size={14} />
      </button>
    </section>
  )
}
export function StatsService19({ initial }) {
  const { nav, pref } = useApp()
  const id = initial || pref.recent.find(hasStats19) || 'lol'
  const [query, search] = useState('')
  const strip = useRef(null)
  useEffect(() => {
    const rail = strip.current,
      current = rail?.querySelector('[aria-pressed=true]')
    if (!current) return
    const bounds = rail.getBoundingClientRect(),
      box = current.getBoundingClientRect()
    if (box.top < bounds.top || box.bottom > bounds.bottom)
      rail.scrollTop += box.top - bounds.top - (bounds.height - box.height) / 2
    if (box.left < bounds.left || box.right > bounds.right)
      rail.scrollLeft += box.left - bounds.left - (bounds.width - box.width) / 2
  }, [id, query])
  const q = query.trim().toLowerCase()
  const ids = supported19.filter((k) =>
    [games[k].name, games[k].en, k, games[k].alias, ...tools19[k].map((x) => x[0])]
      .join(' ')
      .toLowerCase()
      .includes(q),
  )
  return (
    <div className="page st-page19">
      <ServiceNav17 active="stats" game={primary.slice(0, 6).includes(id) ? id : ''} />
      <div className="st-service19">
        <div className="st-library19">
          <label className="st-field19">
            <Search size={16} />
            <input
              aria-label="搜索游戏或战绩工具"
              placeholder="搜游戏或工具"
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing && ids.length)
                  nav('services/stats/' + ids[0])
              }}
            />
            {query && (
              <button aria-label="清除游戏搜索" onClick={() => search('')}>
                <X size={14} />
              </button>
            )}
          </label>
          <div className="st-titles19" ref={strip}>
            {ids.map((k) => (
              <button key={k} onClick={() => nav('services/stats/' + k)} aria-pressed={k === id}>
                <Icon id={k} size={31} />
                <b>{titleOf(k)}</b>
              </button>
            ))}
            {!ids.length && <small>没有匹配的游戏或工具</small>}
          </div>
        </div>
        <div className="st-main19">
          <div className="st-caption19">
            <h2>{titleOf(id)}</h2>
            <button onClick={() => nav('game/' + id)}>
              游戏详情
              <ChevronRight size={14} />
            </button>
          </div>
          <StatsBoard19 key={id} id={id} service />
        </div>
      </div>
    </div>
  )
}
function Public19({ ready }) {
  const { token } = useApp()
  const [text, edit] = useState(''),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const abort = useRef(null)
  useEffect(() => () => abort.current?.abort(), [])
  async function submit(ev) {
    ev.preventDefault()
    const accountId = text.trim()
    if (!/^[1-9]\d{0,9}$/.test(accountId) || Number(accountId) >= 4294967295)
      return fail('请填写数字好友 ID，非 Steam 长 ID')
    if (busy) return
    wait(true)
    fail('')
    const ctrl = new AbortController()
    abort.current = ctrl
    try {
      const res = await fetch('/api/dota19', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Player': token },
        body: JSON.stringify({ accountId }),
        signal: ctrl.signal,
      })
      const data = await res.json()
      if (ctrl.signal.aborted) return
      if (!res.ok || !data.rows?.length) return fail(data.error || '暂无公开对局')
      ready({ ...data, accountId })
    } catch {
      if (!ctrl.signal.aborted) fail('查询失败，请稍后重试')
    } finally {
      wait(false)
    }
  }
  return (
    <form className="st-public19" onSubmit={submit}>
      <div className="st-field19">
        <input
          aria-label="DOTA 2 好友 ID"
          autoComplete="off"
          maxLength={12}
          inputMode="numeric"
          placeholder="输入 DOTA 2 好友 ID"
          value={text}
          disabled={busy}
          onChange={(e) => {
            edit(e.target.value)
            fail('')
          }}
        />
        <button disabled={busy}>{busy ? '查询中…' : '查公开战绩'}</button>
      </div>
      <p>仅向 OpenDota 提交此数字 ID，查询最近公开比赛。查询结果不写入个人报告。</p>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
function PlayerPicker19({ id, players, who, choose, setLive, compact }) {
  const [text, edit] = useState('')
  const q = text.trim().replace(/^#/, '').toLowerCase()
  const found = players
    .map((p, i) => ({ ...p, i }))
    .filter((p) => p.name.toLowerCase().includes(q) || p.code.includes(q))
  return (
    <div className="st-picker19">
      {id === 'dota' && !compact && <Public19 ready={setLive} />}
      <label className="st-field19">
        <Search size={15} />
        <input
          type="search"
          placeholder="搜索示例昵称或编号"
          aria-label="搜索示例玩家"
          value={text}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && found.length === 1) choose(found[0].i)
          }}
        />
      </label>
      <div className="st-players19">
        {found.map((p) => (
          <button key={p.code} onClick={() => choose(p.i)} aria-pressed={who === p.i}>
            <Avatar player={p} size={25} />
            {p.name}
            <small>#{p.code}</small>
            {p.i === who && <Check size={14} />}
          </button>
        ))}
      </div>
      {!found.length && <p role="status">未找到示例玩家{compact ? '' : '，可使用下方工具查询其他账号'}。</p>}
      {!compact && (
        <>
          <Sources19 id={id} />
          <p>外部工具可能需要登录，支持范围以对应游戏和区服为准。</p>
        </>
      )}
    </div>
  )
}
function Trend19({ rows, label, unit, select, current }) {
  const gradient = 'st-grad' + useId().replaceAll(':', '')
  const points = [...rows].reverse()
  const min = Math.min(...points.map((r) => r.score))
  const max = Math.max(...points.map((r) => r.score))
  const coords = points.map((r, i) => [
    points.length === 1 ? 50 : (i * 100) / (points.length - 1),
    max === min ? 50 : 84 - ((r.score - min) * 68) / (max - min),
  ])
  const path = coords.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ')
  return (
    <div className="st-trend19">
      <div>
        <small>{label}走势</small>
        <b>
          {digits19(current.score)}
          {unit}
        </b>
      </div>
      <div className="st-plot19">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={gradient} x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".28" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {points.length > 1 && (
            <>
              <path d={path + ' L100 100 L0 100Z'} fill={'url(#' + gradient + ')'} />
              <path
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
              />
            </>
          )}
        </svg>
        {points.map((r, i) => (
          <button
            key={r.key}
            type="button"
            aria-label={'选择第' + (rows.length - i) + '场，' + label + r.score}
            title={r.role + ' · ' + r.score + unit}
            aria-pressed={r.key === current.key}
            onClick={() => select(r.key)}
            style={{ left: coords[i][0] + '%', top: coords[i][1] + '%' }}
          />
        ))}
      </div>
    </div>
  )
}
function MatchBody19({ id, row, compare, live = false }) {
  const def = games19[id],
    n = comparison19(row, compare)
  const same = compare.filter((x) => x.role === row.role && x.key !== row.key)
  const sameRole = same.length ? comparison19(row, same) : null
  const secondary = def.extra + ' ' + digits19(row.extra) + def.extraUnit
  const unit = def.unit === '%' ? ' 个百分点' : def.unit
  const delta =
    n && (n.delta === 0 ? '持平' : (n.delta > 0 ? '高 ' : '低 ') + digits19(Math.abs(n.delta)) + unit)
  return (
    <div className="st-insight19">
      <div>
        <b>
          {row.role} · {row.mode}
        </b>
        {row.penta && <strong>五杀</strong>}
        {live && (
          <a target="_blank" href={'https://www.opendota.com/matches/' + row.key} rel="noreferrer">
            比赛 {row.key} <ExternalLink size={13} />
          </a>
        )}
      </div>
      {n && (
        <p>
          {metricName(def)} {row.score}
          {def.unit}，{n.delta === 0 ? '与' : '比'}另外 {n.count} 场均值{delta}。
        </p>
      )}
      <p>
        {id === 'delta' ? '本局投入 ' + digits19(row.extra - row.score) + ' 万，' + secondary : secondary}
        {sameRole
          ? ' · 另有 ' +
            sameRole.count +
            ' 场' +
            row.role +
            '，' +
            metricName(def) +
            '均值 ' +
            digits19(sameRole.avg) +
            def.unit
          : ''}
      </p>
      <p>{def.tip}</p>
    </div>
  )
}
function MatchTable19({ id, list, select, selected, live }) {
  const def = games19[id]
  return (
    <div className="st-matchlist19">
      <div className="st-grid19 st-th19">
        <span>结果</span>
        <span>{def.group}</span>
        <span>{def.ball ? '进球 / 助攻' : '击杀 / 死亡 / 助攻'}</span>
        <span>{metricName(def)}</span>
        <span>{def.extra}</span>
        <span>{live ? '日期' : '开局时间'}</span>
        <i />
      </div>
      {list.map((row) => (
        <React.Fragment key={row.key}>
          <button
            className="st-grid19 st-match19"
            aria-expanded={selected === row.key}
            onClick={() => select(selected === row.key ? null : row.key)}
          >
            <b className={row.won ? 'st-good19' : 'st-lost19'}>{row.result}</b>
            <strong>
              {row.role}
              {row.session && <i>本次</i>}
            </strong>
            <span>
              {row.kills} <i>/</i>{' '}
              {!def.ball && (
                <>
                  {row.deaths} <i>/</i>{' '}
                </>
              )}
              {row.assists}
            </span>
            <span>
              {digits19(row.score)}
              {def.unit === '%' || id === 'delta' ? def.unit : ''}
            </span>
            <span>
              {digits19(row.extra)}
              {def.extraUnit}
            </span>
            <small>{row.stamp}</small>
            {row.key === selected ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {row.key === selected && <MatchBody19 id={id} row={row} compare={list} live={live} />}
        </React.Fragment>
      ))}
    </div>
  )
}
export function StatsBoard19({ id, compact = false, service = false }) {
  const { data, journal, nav } = useApp()
  const [who, change] = useState(0),
    [picker, setPicker] = useState(false),
    [live, setLive] = useState(null)
  const [size, setSize] = useState(5),
    [requested, filter] = useState(''),
    [selected, select] = useState(null)
  const definition = games19[id]
  const players = lineup19(data.me)
  const all = live ? live.rows : records19(id, journal.plays, who)
  const recent = all.slice(0, size)
  const role = recent.some((r) => r.role === requested) ? requested : ''
  const sameRole = (r) => !role || r.role === role
  const rows = recent.filter(sameRole)
  const queryRows = all.filter(sameRole)
  const active = rows.find((row) => row.key === selected) || rows[0]
  const values = summary19(id, rows)
  const changePlayer = (i, fresh = null) => {
    change(i)
    setLive(fresh)
    filter('')
    select(null)
    setPicker(false)
  }
  const choose = select
  const title = live ? 'OpenDota · ' + live.accountId : players[who].name
  const otherPlayer = !!(live || who)
  // The picker temporarily hides the button, not the selected player's context.
  const match =
    !compact && active ? { id, active, rows, queryRows, title, other: otherPlayer, live: !!live } : null
  useMilaMatch20(match)
  return (
    <section className={'st-board19' + (compact ? ' st-small19' : '')} aria-label={titleOf(id) + '战绩分析'}>
      <div className="st-head19">
        <button
          className="st-name19"
          onClick={() => setPicker(!picker)}
          aria-expanded={picker}
          aria-label="查询玩家"
        >
          {live ? <Icon id={id} size={31} /> : <Avatar player={players[who]} size={31} />}
          <strong>{title}</strong>
          <small>{live ? '公开战绩' : who ? '示例玩家' : '我的战绩 · 演示'}</small>
          {!picker && (
            <span className="st-search19">
              <Search size={14} />
              查玩家
            </span>
          )}
        </button>
        {picker ? (
          <button className="st-cancel19" onClick={() => setPicker(false)}>
            取消
          </button>
        ) : (
          <div className="st-actions19">
            {match && <RoastButton20 context={match} />}
            {otherPlayer && <button onClick={() => changePlayer(0)}>返回我的</button>}
            {id === 'dota' && !compact && !live && (
              <button className="st-api19" onClick={() => setPicker(true)}>
                OpenDota 查询
              </button>
            )}
            <label>
              {role || '全部' + definition.group}
              <ChevronDown size={13} />
              <select
                aria-label={'按' + definition.group + '筛选'}
                value={role}
                onChange={(e) => {
                  filter(e.target.value)
                  select(null)
                }}
              >
                <option value="">全部{definition.group}</option>
                {[...new Set(recent.map((r) => r.role))].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <div className="st-scope19">
              {[5, 10].map((n) => (
                <button
                  key={n}
                  aria-pressed={size === n}
                  onClick={() => {
                    setSize(n)
                    filter('')
                    select(null)
                  }}
                >
                  近{n}场
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {picker && (
        <PlayerPicker19
          id={id}
          players={players}
          who={live ? -1 : who}
          choose={changePlayer}
          compact={compact}
          setLive={(x) => changePlayer(0, x)}
        />
      )}
      {!picker && live && (
        <p className="st-time19">
          OpenDota 公开数据 · 本次返回 {all.length} 场 · {new Date(live.at).toLocaleTimeString('zh-CN')} 查询
        </p>
      )}
      {!picker && values && (
        <>
          <div className="st-summary19">
            <div className="st-values19">
              {values.map(([label, value, unit]) => (
                <div key={label}>
                  <small>{label}</small>
                  <strong>
                    {value}
                    <em>{unit}</em>
                  </strong>
                </div>
              ))}
            </div>
            <Trend19
              rows={rows}
              label={metricName(definition)}
              unit={definition.unit}
              current={active}
              select={choose}
            />
          </div>
          <div className="st-title19">
            <b>
              {role || '近期对局'} <small>{rows.length} 场</small>
            </b>
            {compact ? (
              <span>
                {metricName(definition)} · {active.score}
                {definition.unit}
              </span>
            ) : (
              <Sources19 id={id} />
            )}
          </div>
          <MatchTable19 id={id} list={rows} select={choose} selected={selected} live={!!live} />
        </>
      )}

      {!service && !compact && (
        <button className="st-route19" onClick={() => nav('services/stats/' + id)}>
          查询其他游戏
          <ChevronRight size={13} />
        </button>
      )}
    </section>
  )
}
export function CompactStats19({ id, match }) {
  return (
    <div className="st-inplay19">
      <div>
        <Target size={16} />
        本局模拟　{match.kills} 击杀 · {match.deaths} 死亡{match.penta ? ' · 五杀' : ''}
      </div>
      <StatsBoard19 id={id} compact />
    </div>
  )
}
export function PostStats19({ r }) {
  const { journal } = useApp()
  const [open, toggle] = useState(false),
    [selected, select] = useState(null)
  if (!r.demo || !hasStats19(r.game) || !r.match19) return null
  const id = r.game,
    def = games19[id],
    row = r.match19
  const before = previousMatches19(r, journal.plays)
  const comp = comparison19(row, before)
  return (
    <div className="st-post19">
      <button className="st-recap19" aria-expanded={open} onClick={() => toggle(!open)}>
        <span>
          <b>本局战绩 · {row.result}</b>
          <small>{row.role} · 模拟</small>
        </span>
        <span>
          <b>
            {row.kills}
            {!def.ball ? ' / ' + row.deaths : ''} / {row.assists}
          </b>
          <small>{def.ball ? '进球 / 助攻' : '击杀 / 死亡 / 助攻'}</small>
        </span>
        <span>
          <b>
            {row.score}
            {def.unit}
          </b>
          <small>{metricName(def)}</small>
        </span>
        <span className="st-expand19">
          {open ? '收起' : '战绩复盘'}
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </span>
      </button>
      {open && (
        <>
          <MatchBody19 id={id} row={row} compare={before} />
          <div className="st-before19">
            此前 5 场均值 {comp.avg}
            {def.unit}
          </div>
          <MatchTable19 id={id} list={before} selected={selected} select={select} />
          <Sources19 id={id} />
        </>
      )}
    </div>
  )
}
