import React, { useRef, useState } from 'react'
import { ChevronRight, Trophy, CheckCircle2, Medal, ArrowRight, RotateCw } from 'lucide-react'
import { useApp, Icon } from './base'
import { games } from './data'
import { Challenge18 } from './Events17'
import { PostStats19 } from './Stats19'
import { MilaRecap20 } from './Mila20'
import { result21, previous21, rankHint21, scoreLabel21 } from './afterMatch21.js'

function Board21({ result, show }) {
  const e = result.event
  if (!e.board) return null
  const rows = e.rows.slice(0, 3)
  const me = e.rows.find((row) => row.me)
  if (me && me.rank > 3) rows[2] = me
  return (
    <section className="board21">
      <button className="link21" onClick={show}>
        <Medal size={16} />
        本店活动榜
        <small>{e.count ? e.count + ' 人上榜' : '排名规则'}</small>
        <ChevronRight size={14} />
      </button>
      {rows.length ? (
        <ol>
          {rows.map((row) => (
            <li key={row.rank} className={row.me ? 'me21' : ''}>
              <b>{String(row.rank).padStart(2, '0')}</b>
              <span>{row.label}</span>
              <strong>{scoreLabel21(e, row.score)}</strong>
            </li>
          ))}
        </ol>
      ) : (
        <div className="empty21">
          <Trophy size={26} strokeWidth={1.4} />
          <span>{e.rule === 'penta' ? '等本店首个五杀' : '还没人上榜，来抢榜首'}</span>
        </div>
      )}
      <small>{rankHint21(result)}</small>
    </section>
  )
}

function Challenge21({ r, result }) {
  const { events17: s, nav } = useApp()
  const { start, event: e, p, action, award, note, submitted } = result
  const [mode, show] = useState(null)
  const sending = useRef(false)
  if (!start) return null
  if (!e)
    return (
      <div className="notice21" role="status">
        {award
          ? '本局 ¥' + award.cents / 100 + ' 模拟网费已到账'
          : s.loading
            ? '正在核对本店活动…'
            : s.offline
              ? '暂时无法核对活动，战绩保留在本次报告中。'
              : '活动已结束或规则已变更，保留本局战绩。'}
        {s.offline && (
          <button onClick={() => s.refresh()}>
            <RotateCw size={14} />
            重新核对
          </button>
        )}
      </div>
    )
  async function submit() {
    if (!action || s.busy || sending.current) return
    sending.current = true
    try {
      const response = await s.act({
        type: 'demoMatch',
        id: start.id,
        version: start.version,
        match: r.uid,
        kills: start.kills,
        deaths: start.deaths,
        penta: !!start.penta,
      })
      if (!response) await s.refresh()
    } finally {
      sending.current = false
    }
  }
  return (
    <div className={'challenge21' + (award ? ' paid21' : '')}>
      <section className="goal21">
        <button className="submit18" disabled={s.busy} onClick={() => show(action ? 'submit' : 'view')}>
          <span className="link21">
            <Trophy size={15} />
            本店活动<small>{p.name}</small>
            <ChevronRight size={14} />
          </span>
          <strong>
            {p.status}
            {p.met && <CheckCircle2 size={17} />}
          </strong>
          {e.rule !== 'penta' && (
            <span className="bar21">
              <i style={{ width: p.ratio * 100 + '%' }} />
            </span>
          )}
          <span className="note21" role="status">
            {note}
          </span>
        </button>
        {action ? (
          <button className="claim21" onClick={submit} disabled={s.busy}>
            {s.busy ? '核对中…' : action}
            <ArrowRight size={14} />
          </button>
        ) : award ? (
          <button className="receipt21" onClick={() => nav('space/rewards')}>
            查看网费明细
            <ChevronRight size={14} />
          </button>
        ) : submitted && p.met ? (
          <span className="receipt21">成绩已提交</span>
        ) : null}
      </section>
      <Board21 result={result} show={() => show('view')} />
      {mode && (
        <Challenge18
          id={e.id}
          close={() => show(null)}
          readOnly={mode === 'view' || !action}
          initialMatch={mode === 'submit' && action ? { ...start, match: r.uid } : null}
        />
      )}
    </div>
  )
}

export function MatchStory21({ r, autoplay = false }) {
  const { events17, journal, nav } = useApp()
  const result = result21(r, events17)
  const prev = previous21(r, journal.plays)
  const m = r.match19
  const val = r.game === 'val'
  return (
    <div className="story21">
      <header
        className={'hero21 ' + r.game}
        style={{ '--art21': 'url(' + (val ? '/art/val.jpg' : '/art/core/lol-hero.jpg') + ')' }}
      >
        <div className="title21">
          <Icon id={r.game} size={26} />
          {games[r.game].name}
          <small>赛后回顾 · 示例数据</small>
        </div>
        {prev && (
          <button
            className="compare21"
            aria-label="查看上局报告"
            title="查看上局报告"
            onClick={() => nav('reports/' + r.from21)}
          >
            上局 {prev.kills} 杀 <ArrowRight size={14} /> 本局 {m.kills} 杀{m.penta && <strong>五杀</strong>}
            <ChevronRight size={13} />
          </button>
        )}
        <PostStats19 r={r} />
      </header>
      <MilaRecap20 r={r} autoplay={autoplay} packet={result.packet} settled={!!result.submitted} />
      <Challenge21 r={r} result={result} />
    </div>
  )
}
