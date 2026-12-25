import React, { useId, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  ShieldCheck,
  Target,
  Timer,
  Trophy,
  Users,
} from 'lucide-react'
import { Avatar, Modal, useApp } from './base'
import { rank18, previewRank18 } from './rank18.js'
import './rank18.css'

function Shift({ n }) {
  if (!n)
    return (
      <span className="r18-flat" aria-label="较昨日持平">
        —
      </span>
    )
  const Arrow = n > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={n > 0 ? 'r18-up' : 'r18-down'}
      aria-label={'较昨日' + (n > 0 ? '上升' : '下降') + Math.abs(n) + '名'}
    >
      <Arrow size={15} strokeWidth={2.6} />
      {Math.abs(n)}
    </span>
  )
}

function Crest({ rank }) {
  return (
    <span className="r18-crest" aria-hidden="true">
      <svg viewBox="0 0 88 74" fill="currentColor">
        <path d="M44 3 68 13 65 44 44 65 23 44 20 13Z" fill="currentColor" opacity=".12" />
        <path
          d="M44 4 68 14 65 44 44 65 23 44 20 14Z"
          stroke="currentColor"
          strokeOpacity=".45"
          fill="none"
        />
        <path d="m23 44 21 17 21-17-4 10-17 13-17-13zm15-35 6-4 6 4-6 3Z" />
        <path
          d="M21 28 5 18l4 11 13 8zm1 13L10 33l5 10 10 6zM67 28l16-10-4 11-13 8zm-1 13 12-8-5 10-10 6z"
          opacity=".75"
        />
      </svg>
      <strong>{rank}</strong>
    </span>
  )
}

function Chase18({ id, b }) {
  const inputId = useId()
  const [value, set] = useState(b.nextScore)
  const preview = previewRank18(id, value)
  const delta = b.rank - preview.rank
  return (
    <div className="r18-chase">
      <div className="r18-line">
        <label htmlFor={inputId}>
          下局{id === 'val' ? ' ACS' : '参团率'}{' '}
          <strong>
            {value}
            {b.unit}
          </strong>
        </label>
        <span>
          预估第 <b>{preview.rank}</b> 名 · {preview.score.toFixed(1)}
          {b.unit}
        </span>
      </div>
      <input
        id={inputId}
        type="range"
        value={value}
        max={id === 'lol' ? 100 : 450}
        min={0}
        step={id === 'val' ? 1 : 0.1}
        onChange={(e) => set(+e.target.value)}
        style={{ '--p': (100 * value) / (id === 'lol' ? 100 : 450) + '%' }}
        aria-valuetext={value + b.unit + '，预估第' + preview.rank + '名'}
      />
      <div className="r18-line">
        <small>拖动试算，其他人分数保持不变</small>
        {value === b.nextScore ? (
          <span className="r18-delta">{delta > 0 ? '可升 ' + delta + ' 名' : '名次不变'}</span>
        ) : (
          <button type="button" onClick={() => set(b.nextScore)}>
            重置目标
          </button>
        )}
      </div>
    </div>
  )
}

function Rules18({ b }) {
  return (
    <div className="r18-rules">
      {[
        [Target, '比什么', b.metricNote + ' 均值保留一位小数，同分并列。'],
        [
          Timer,
          '哪些局计分',
          '近 7 个自然日，在本店完成至少 5 场有效排位才能上榜。每天按结束时间只计前 3 局，多打不加分。',
        ],
        [
          ShieldCheck,
          '怎样防刷',
          '每个计费会员只占一行，同一局重复回执只计一次。未核验对局不计分。本店网费活动单独排行。',
        ],
        [
          Users,
          '数据从哪来',
          '此处为本店单项榜演示，使用虚构的对局与昵称。未连接游戏战绩服务，不影响实际段位或奖励。',
        ],
      ].map(([Icon, label, body]) => (
        <div key={label}>
          <Icon size={18} />
          <div>
            <b>{label}</b>
            <p>{body}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export function RankView18({ id }) {
  const b = rank18(id)
  const { data } = useApp()
  const [view, set] = useState(0)
  if (!b) return null
  const rows = view === 0 ? b.rows.slice(b.rank - 3, b.rank + 2) : b.rows
  return (
    <div className={'r18 r18-view r18-' + id}>
      <div className="r18-overview">
        <Crest rank={b.rank} />
        <div>
          <b>
            <span className="r18-smallrank">第 {b.rank} 名 · </span>
            {b.title}
          </b>{' '}
          <Shift n={b.change} />
          <small>近 7 天 · {b.games} 局 · 演示</small>
        </div>
        <div className="r18-number">
          <strong>
            {b.score.toFixed(1)}
            {b.unit}
          </strong>
          <small>{b.metric}</small>
        </div>
      </div>
      <div className="r18-tabs" aria-label="竞技榜内容">
        {['我的附近', '全店 ' + b.total + ' 人', '计分规则'].map((label, i) => (
          <button type="button" key={label} aria-pressed={view === i} onClick={() => set(i)}>
            {label}
          </button>
        ))}
      </div>
      {view === 2 ? (
        <Rules18 b={b} />
      ) : (
        <>
          {view === 0 && <Chase18 id={id} b={b} key={id} />}
          <div className="r18-rows">
            <div className="r18-cols r18-labels">
              <span>名次</span>
              <span>玩家</span>
              <span>较昨日</span>
              <span>{id === 'val' ? 'ACS' : '参团率'}</span>
            </div>
            {rows.map((r) => (
              <div key={r.member} className={'r18-cols r18-player' + (r.me ? ' r18-self' : '')}>
                <b>{r.rank}</b>
                <span>
                  <Avatar player={r.me ? data.me : r} size={24} />
                  <span>{r.me ? data.me.name : r.name}</span>
                  {r.me && <em>我</em>}
                </span>
                <Shift n={r.change} />
                <strong>
                  {r.score.toFixed(1)}
                  {b.unit}
                </strong>
              </div>
            ))}
          </div>
          <p className="r18-note">
            领先第 {b.follower.rank} 名 {b.lead.toFixed(1)} {b.gapUnit}，今日还可计入 {3 - b.daily} 局。
          </p>
        </>
      )}
    </div>
  )
}

export function Rank18({ id }) {
  const b = rank18(id)
  const [active, toggle] = useState(false)
  if (!b) return null
  return (
    <section className={'r18 r18-card r18-' + id}>
      <button
        className="r18-open"
        type="button"
        aria-haspopup="dialog"
        onClick={() => toggle(true)}
        aria-label={'本店竞技榜 · 第 ' + b.rank + ' 名，查看附近名次与计分规则'}
      >
        <Crest rank={b.rank} />
        <span className="r18-id">
          <span className="r18-heading">
            <Trophy size={15} />
            本店竞技榜<small>近 7 天 · 演示</small>
          </span>
          <span className="r18-title">
            {b.title}
            <small>较昨日</small>
            <Shift n={b.change} />
          </span>
        </span>
        <span className="r18-score">
          <strong>
            {b.score.toFixed(1)}
            {b.unit}
          </strong>
          <small>{b.metric}</small>
        </span>
        <span className="r18-goal">
          <small>冲第 {b.target.rank} 名</small>
          <b>
            下局 {b.nextScore}
            {b.unit}
          </b>
        </span>
        <ChevronRight className="r18-detail" size={18} />
      </button>
      {active && (
        <Modal title="本店竞技榜" wide="r18-dialog" onClose={() => toggle(false)}>
          <RankView18 id={id} />
        </Modal>
      )}
    </section>
  )
}
