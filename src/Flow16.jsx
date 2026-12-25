import React, { useState } from 'react'
import {
  Timer,
  Video,
  Zap,
  ChevronRight,
  Play,
  NotebookPen,
  Clock3,
  Gamepad2,
  Mouse,
  Check,
  Wrench,
  Activity,
  Headphones,
  KeyRound,
} from 'lucide-react'
import { hasService18 } from './servicePicks18'
import { games, catalog } from './data'
import { Modal, Icon, Toggle, useApp } from './base'
import { isExtra } from './Pool'
import { offers, coveredByStore } from './offers'

import { canBoost17 as canBoost, shooter17 as isShooter } from './profile17'
import { BasicFields17, defaults17 } from './GameSettings17'
export function More16({ id }) {
  const { open, nav, journal, pref } = useApp()
  const g = games[id]
  const last = journal.all.find((r) => r.game === id)
  const rows = [
    ...(isShooter(g) ? [[Timer, '开局热身', () => open('warm', { next: id })]] : []),
    g.pad && !isShooter(g)
      ? [Gamepad2, '手柄检测', () => open('hardware', '手柄')]
      : [Mouse, '键鼠检测', () => open('hardware', '键鼠')],
    ...(hasService18(pref, id, 'play') ? [[Headphones, '游戏陪玩', () => nav('mall/play/' + id)]] : []),
    ...(hasService18(pref, id, 'rent') ? [[KeyRound, '游戏租号', () => nav('mall/rent/' + id)]] : []),
    [NotebookPen, '游戏备忘', () => open('memo', id)],
    [Clock3, '休息提醒', () => open('timer', id)],
    [Wrench, '启动排查', () => open('images', id)],
    [
      Activity,
      last ? '上次报告' : '游戏报告',
      () => nav(last ? 'reports/' + last.uid : id === 'gta6' ? 'reports' : 'reports/demo-' + id),
    ],
  ]
  return (
    <Modal title={g.name + ' · 更多服务'} wide="toolsModal16">
      <div className="extras16">
        {rows.map(([I, label, run]) => (
          <button key={label} onClick={run}>
            <I size={19} />
            {label}
            <ChevronRight size={14} />
          </button>
        ))}
      </div>
    </Modal>
  )
}
const options = [
  ['warm', Timer, '反应热身', '开局前练三轮，随时可以跳过'],
  ['boost', Zap, '游戏加速', '先查本店套餐与已有订单，不自动用券或付费'],
  ['record', Video, '自动录屏', '进入游戏后显示录制计时，退游时停止。仅演示'],
]
export function Plan16({ id }) {
  const { pref, open, update, toast, close } = useApp()
  const [game, setGame] = useState(games[id] ? id : 'val')
  const [flags, toggle] = useState(() => defaults17(pref, game))
  const [tab, view] = useState('基础设置')
  const invalidInput =
    isShooter(games[game]) &&
    ((flags.dpi != null && (!Number.isInteger(flags.dpi) || flags.dpi < 1 || flags.dpi > 64000)) ||
      (flags.sens != null && (flags.sens < 0.0001 || flags.sens > 100)))
  const concept = game === 'gta6'
  const fallback = ('启动 ' + games[game].name).slice(0, 16)
  function submit(run) {
    if (invalidInput) return
    const { display, ...profile } = flags
    const plan = {
      ...profile,
      game,
      name: fallback,
      warm: !!flags.warm,
      boost: !!flags.boost && canBoost(game),
      record: !!flags.record && !concept,
    }
    update({
      plan,
      games17: { ...pref.games17, [game]: plan },
      display8: { ...pref.display8, [game]: display },
    })
    if (run) open('flow16', plan)
    else {
      close()
      toast('游戏设置已保存')
    }
  }
  return (
    <Modal title="游戏设置" wide="plan16 edit17">
      <div className="form">
        <div className="editGame17">
          <Icon id={game} size={38} />
          <select
            aria-label="选择游戏"
            value={game}
            onChange={(e) => {
              const next = e.target.value
              setGame(next)
              toggle(defaults17(pref, next))
            }}
          >
            {catalog.map((g) => (
              <option value={g.id} key={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
        <div className="toggle17">
          {['基础设置', '启动流程'].map((k) => (
            <button key={k} aria-pressed={tab === k} onClick={() => view(k)}>
              {k}
            </button>
          ))}
        </div>
        {tab === '基础设置' ? (
          <>
            <BasicFields17 value={flags} set={toggle} />
            <small className="subtext17">计费账号同步 · 启动前显示配置，不改写游戏文件。</small>
          </>
        ) : (
          <div className="steps16">
            {options.map(([key, I, title, desc]) => (
              <div className="step16" key={key}>
                <I size={19} />
                <span>
                  <b>{title}</b>
                  <small>
                    {concept && key !== 'warm'
                      ? '概念游戏暂不支持'
                      : key === 'boost' && !canBoost(game)
                        ? '这款游戏暂无可用线路'
                        : key === 'boost' && !offers.boost.games.includes(game)
                          ? '体验演示线路，不修改网络或产生订单'
                          : desc}
                  </small>
                </span>
                {(!concept || key === 'warm') && (key !== 'boost' || canBoost(game)) && (
                  <Toggle label={title} value={!!flags[key]} set={(v) => toggle({ ...flags, [key]: v })} />
                )}
              </div>
            ))}
          </div>
        )}
        {invalidInput && (
          <small role="alert">DPI 请输入 1 到 64000 的整数，灵敏度应在 0.0001 到 100 之间。</small>
        )}
        <div className="actions">
          <button className="secondary" disabled={invalidInput} onClick={() => submit(false)}>
            保存设置
          </button>
          <button className="primary" disabled={invalidInput} onClick={() => submit(true)}>
            <Play size={15} />
            保存并运行
          </button>
        </div>
      </div>
    </Modal>
  )
}

function route16(game, c) {
  if (!canBoost(game)) return ['skip', '这款游戏暂无可用线路']
  const hasOrder = c.orders.some(
    (o) =>
      o.game === game &&
      ['boost', 'event'].includes(o.kind) &&
      ['done', 'settled'].includes(o.status) &&
      o.until > c.now,
  )
  if (c.offline || !c.now) return ['skip', '未取得线路状态，本次跳过']
  if (hasOrder) return ['on', '沿用本次上机已开通的线路']
  if (!c.enabled.boost) return ['skip', '加速服务暂不可用，仍可开玩']
  if (!offers.boost.games.includes(game)) return ['on', '体验演示线路，不修改网络或产生订单']
  if (coveredByStore(c.plan, game)) return ['on', '本店已包月，无需另付费']
  const voucher =
    offers.event.games.includes(game) &&
    c.orders.some((o) => o.kind === 'event' && o.status === 'earned' && o.until > c.now)
  return ['on', voucher ? '本次用演示线路，保留你的加速券' : '使用演示线路，不扣费或修改真实网络']
}

export function RunPlan16({ plan }) {
  const { open, pool, commerce } = useApp()
  const g = games[plan.game]
  const [skip, setSkip] = useState({})
  const unavailable =
    isExtra(g.id) && !pool.data?.items.some((item) => item.id === g.id && item.status === 'ready')
  const [boostState, reason] = route16(g.id, commerce)
  const current = {
    ...plan,
    ...Object.fromEntries(
      options.map(([k]) => [k, !!plan[k] && !skip[k] && (k !== 'boost' || boostState === 'on')]),
    ),
  }
  const run = () => open('planReady16', { ...current, boostState: current.boost ? 'on' : 'skip' })
  return (
    <Modal title={plan.name} wide="plan16">
      <div className="planGame16">
        <Icon id={g.id} size={48} />
        <div>
          <b>{g.name}</b>
          <small>启动前确认 · 仅限本次</small>
        </div>
      </div>
      {isExtra(g.id) && pool.error ? (
        <>
          <p role="alert">{pool.error}</p>
          <button className="secondary" onClick={() => pool.reload()}>
            重新读取
          </button>
        </>
      ) : isExtra(g.id) && !pool.data ? (
        <p role="status">正在读取本店共享盘…</p>
      ) : unavailable ? (
        <>
          <p className="desc">请先在本店共享盘安装或等待安装完成。</p>
          <button className="primary" onClick={() => open('game', g.id)}>
            查看安装
          </button>
        </>
      ) : (
        <>
          <div className="steps16">
            {options
              .filter(([k]) => plan[k])
              .map(([k, I, title, desc]) => (
                <div className="step16" key={k}>
                  <I size={19} />
                  <span>
                    <b>{title}</b>
                    <small>{k === 'boost' ? reason : desc}</small>
                  </span>
                  {k === 'boost' && boostState === 'skip' ? (
                    <small>已跳过</small>
                  ) : (
                    <Toggle label={title} value={current[k]} set={(v) => setSkip({ ...skip, [k]: !v })} />
                  )}
                </div>
              ))}
          </div>
          <div className="actions">
            <button className="secondary" onClick={() => open('plan', g.id)}>
              编辑流程
            </button>
            <button className="primary" onClick={run}>
              <Play size={15} />
              {current.warm ? '开始热身' : '继续启动'}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
export function PlanNotice16({ id }) {
  const { activePlan16: p } = useApp()
  if (!p || p.game !== id || (!p.record && p.boostState !== 'on')) return null
  return (
    <div className="notice16">
      <Check size={15} />
      {[p.boostState === 'on' && '加速已就绪', p.record && '进游戏后录屏', '演示']
        .filter(Boolean)
        .join(' · ')}
    </div>
  )
}
