import React, { useState, useEffect } from 'react'
import { ChevronRight, Clock3, Monitor, UserRound, Check, Users } from 'lucide-react'
import { useApp, Modal, Avatar } from './base'
import { Ranks12 } from './GameHub12'
import { boards12, clientBoards12 } from './guides12'
import {
  rankProfile13,
  rankSeats13,
  rankRows13,
  formatTime13,
  mockPlayers13,
  mine13,
  mineRow13,
} from './rankData13'
import './ranks13.css'

const metrics = { fps: '平均帧率', low1: '1% Low' }
const label = (row, key) =>
  key === 'week' || key === 'month'
    ? formatTime13(row[key])
    : row[key] + ' ' + (key === 'days' ? '天' : key === 'books' ? '篇' : '次')
const read = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key)) || {}
  } catch {
    return {}
  }
}
function PlayerLine({ p, score }) {
  return (
    <span className={'r13-line' + (p.mine ? ' r13-me' : '')}>
      <em>{p.rank}</em>
      {p.avatar == null ? <UserRound size={23} /> : <Avatar player={p} size={27} />}
      <span>
        {p.name}
        {p.mine ? '（我）' : ''}
      </span>
      <strong>{score}</strong>
    </span>
  )
}
function SeatLine({ r, metric, detail = false }) {
  return (
    <span className="r13-line r13-machine">
      <em>{r.rank}</em>
      <span>
        <b>{r.seat} 号机</b>{' '}
        <small>
          {r.gpu}
          {detail ? ' · ' + r.count + ' 份' : ''}
        </small>
      </span>
      {detail && <small className={r.free ? 'free' : ''}>{r.free ? '空闲' : '使用中'}</small>}
      <strong>
        {r[metric]} <small>FPS</small>
      </strong>
    </span>
  )
}
function Tabs({ items, value, change, label }) {
  return (
    <div role="group" aria-label={label} className="r13-switch">
      {Object.entries(items).map(([key, name]) => (
        <button key={key} aria-pressed={value === key} onClick={() => change(key)}>
          {name}
        </button>
      ))}
    </div>
  )
}
function CompareSeats({ rows, seat, choose }) {
  const left = rows.find((x) => x.seat === seat) || rows[0]
  const others = rows.filter((x) => x !== left)
  const [other, pick] = useState('')
  const right = others.find((x) => x.seat === other) || others[0]
  if (!right) return null
  return (
    <div className="r13-compare">
      <div>
        <b>机位对比</b>
        {[left, right].map((r, i) => (
          <select
            key={i}
            aria-label={'对比机位' + (i + 1)}
            value={r.seat}
            onChange={(e) => (i ? pick(e.target.value) : choose(e.target.value))}
          >
            {(i ? others : rows).map((x) => (
              <option key={x.seat} value={x.seat}>
                {x.seat} 号机
              </option>
            ))}
          </select>
        ))}
      </div>
      {Object.entries({
        area: '区域',
        gpu: '显卡',
        cpu: '处理器',
        hz: '刷新率',
        fps: '平均 FPS',
        low1: '1% Low',
        count: '样本量',
      }).map(([k, title]) => (
        <div key={k}>
          <small>{title}</small>
          {[left, right].map((x) => (
            <span key={x.seat}>
              {x[k]}
              {k === 'hz' ? ' Hz' : k === 'count' ? ' 份' : ''}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
function Machines({ profile }) {
  const [idx, group] = useState('0'),
    [metric, sort] = useState(profile.metric),
    [seat, choose] = useState('')
  const data = profile.groups[idx]
  const rows = rankSeats13(data, metric)
  return (
    <>
      <div className="r13-options">
        <select
          aria-label="测试条件"
          value={idx}
          onChange={(e) => {
            group(e.target.value)
            choose('')
          }}
        >
          {profile.groups.map((x, i) => (
            <option key={x.key} value={i}>
              {x.resolution} · {x.quality}画质 · 版本{x.version}
            </option>
          ))}
        </select>
        <Tabs label="比较指标" value={metric} change={sort} items={metrics} />
      </div>
      <p>
        门店演示 · {profile.scene} · 原生渲染 · 合计 {rows.reduce((s, x) => s + x.count, 0)} 份样例
      </p>
      {rows.map((r) => (
        <button
          className="r13-pick"
          key={r.seat}
          aria-pressed={(seat || rows[0].seat) === r.seat}
          onClick={() => choose(r.seat)}
        >
          <SeatLine r={r} metric={metric} detail />
          <Check size={14} />
        </button>
      ))}
      <CompareSeats key={idx} rows={rows} seat={seat} choose={choose} />
      <p>
        仅比较同版本、同画质、同分辨率和同场景的记录，每台至少 3 份，按所选指标的中位数排名。1% Low
        越高，慢帧表现越好。机位、状态与帧数均为虚拟示例。
      </p>
    </>
  )
}
function Fun({ profile, people }) {
  const [kind, set] = useState(profile ? 'theme' : 'days')
  const key = kind !== 'theme' ? kind : profile.unit === '篇' ? 'books' : 'team'
  return (
    <>
      <Tabs
        label="趣味榜"
        value={kind}
        change={set}
        items={{
          ...(profile ? { theme: profile.title } : {}),
          ...(profile?.unit === '篇' ? {} : { books: '攻略达人' }),
          days: '本周常客',
        }}
      />
      <p>
        门店演示 ·{' '}
        {kind === 'theme'
          ? profile.detail
          : kind === 'books'
            ? '近 7 天读完的不同攻略篇数'
            : '近 7 天有游玩记录的天数'}
      </p>
      {rankRows13(people, key).map((p) => (
        <PlayerLine
          key={p.name}
          p={p}
          score={kind === 'theme' ? p[key] + ' ' + profile.unit : label(p, key)}
        />
      ))}
    </>
  )
}
function Time({ players, totals, visibility, share }) {
  const [period, set] = useState('week')
  const rows = rankRows13(
    players.filter((x) => x[period] > 0),
    period,
  )
  return (
    <>
      <Tabs label="时长范围" value={period} change={set} items={{ week: '近 7 天', month: '近 30 天' }} />
      <p>门店演示 · 仅计这款游戏。个人时长取模拟上机实际经过的时间，导入文件不参与。</p>
      {rows.map((p) => (
        <PlayerLine key={p.mine ? 'me' : p.name} p={p} score={label(p, period)} />
      ))}
      <div className="r13-control">
        <b>我的时长 · {formatTime13(totals[period])}</b>
        <Tabs
          label="我的上榜方式"
          value={visibility}
          change={share}
          items={{
            off: visibility === 'off' ? '不上榜' : '撤下时长',
            anonymous: '匿名上榜',
            nickname: '昵称上榜',
          }}
        />
      </div>
      <p>
        {visibility === 'off'
          ? '默认不参加。'
          : '已选择' + (visibility === 'anonymous' ? '匿名' : '昵称') + '。'}
        {totals[period] < 1 ? '有本游戏的模拟退游记录后可显示名次。' : ''}
        仅在当前浏览器会话预览，不上传到门店。
      </p>
    </>
  )
}

function RankPanel({ g, sessions }) {
  const { data, token, covered, toast } = useApp()
  const key = 'migu.ranks13.' + token
  const [visibility, setVisibility] = useState(() => read(key)[g.id] || 'off')
  const [tab, change] = useState('')
  const profile = rankProfile13(g.id)
  const people = mockPlayers13(g.id)
  const totals = mine13(g.id, sessions)
  const self = mineRow13(visibility, totals, data.me)
  const players = self ? [...people, self] : people
  const official = !!(boards12[g.id] || clientBoards12[g.id])
  const tabs = {
    time: '时长榜',
    ...(profile ? { seats: '性能榜' } : {}),
    fun: '趣味榜',
    ...(official ? { official: g.id === 'dota' ? '官方天梯' : g.id === 'delta' ? '赛事榜' : '游戏榜' } : {}),
    challenge: '反应挑战',
  }
  function share(next) {
    setVisibility(next)
    try {
      sessionStorage.setItem(key, JSON.stringify({ ...read(key), [g.id]: next }))
    } catch {
      toast('浏览器存储不可用，本次选择仅在此页生效')
    }
  }
  useEffect(() => {
    // The nested reaction dialog resets body scrolling when it closes.
    if (tab && !covered) document.body.style.overflow = 'hidden'
  }, [tab, covered])
  const period = profile?.groups[0]
  return (
    <section className="r13" id="ranks12">
      <div className="head12">
        <h2>排行榜</h2>
        <button onClick={() => change('time')}>
          全部榜单 <ChevronRight size={15} />
        </button>
      </div>
      <div className="r13-pair">
        <button className="r13-card" onClick={() => change('time')}>
          <span className="r13-title">
            <Clock3 size={16} />
            <b>游玩时长榜</b>
            <small>近 7 天 · 演示</small>
            <ChevronRight size={15} />
          </span>
          {rankRows13(players, 'week')
            .slice(0, 3)
            .map((p) => (
              <PlayerLine key={p.mine ? 'me' : p.name} p={p} score={label(p, 'week')} />
            ))}
        </button>
        {profile ? (
          <button className="r13-card" onClick={() => change('seats')}>
            <span className="r13-title">
              <Monitor size={16} />
              <b>机位性能榜</b>
              <small>
                {period.resolution} · {metrics[profile.metric]} · 演示
              </small>
              <ChevronRight size={15} />
            </span>
            {rankSeats13(period, profile.metric)
              .slice(0, 3)
              .map((r) => (
                <SeatLine key={r.seat} r={r} metric={profile.metric} />
              ))}
          </button>
        ) : (
          <button className="r13-card" onClick={() => change('fun')}>
            <span className="r13-title">
              <Users size={16} />
              <b>本周常客</b>
              <small>活跃天数 · 演示</small>
              <ChevronRight size={15} />
            </span>
            {rankRows13(people, 'days')
              .slice(0, 3)
              .map((p) => (
                <PlayerLine key={p.name} p={p} score={label(p, 'days')} />
              ))}
          </button>
        )}
      </div>
      {tab && (
        <Modal title={g.name + ' · 排行榜'} wide="r13-dialog" onClose={() => change('')}>
          <Tabs label="全部榜单" items={tabs} value={tab} change={change} />
          <div className="r13-detail">
            {tab === 'time' && (
              <Time players={players} totals={totals} visibility={visibility} share={share} />
            )}
            {tab === 'seats' && <Machines profile={profile} />}
            {tab === 'fun' && <Fun profile={profile} people={people} />}
            {(tab === 'official' || tab === 'challenge') && <Ranks12 key={tab} g={g} mode={tab} />}
          </div>
        </Modal>
      )}
    </section>
  )
}
export function Ranks13({ g, sessions = [] }) {
  return <RankPanel key={g.id} g={g} sessions={sessions} />
}
