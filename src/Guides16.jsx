import React, { useRef, useState } from 'react'
import { ArrowUpRight, Check, ChevronRight, Copy, Mouse, Route, ScanLine, Wrench } from 'lucide-react'
import { Modal, useApp } from './base'
import { Utility9 } from './Utilities9'
import './guides16.css'

// Historical sample profiles. The SVG previews illustrate their resting shape only.
export const sights = [
  {
    name: 'TenZ',
    color: '#00ffff',
    length: 4,
    gap: 2,
    thickness: 2,
    desc: '青色空心十字',
    code: '0;P;c;5;h;0;0l;4;0o;2;0a;1;1b;0',
  },
  {
    name: 'ZmjjKK',
    color: '#ff3333',
    length: 3,
    gap: 2,
    thickness: 2,
    desc: '红色短十字',
    code: '0;s;1;P;c;7;u;000000FF;h;0;0l;3;0v;3;0g;1;0o;2;0a;1;0f;0;1b;0;S;c;0;s;1.2;o;1',
  },
  {
    name: 'runi',
    color: 'white',
    length: 4,
    gap: 0,
    thickness: 1,
    desc: '白色细十字',
    code: '0;s;1;P;h;0;f;0;0t;1;0l;4;0v;4;0o;0;0a;1;0f;0;1b;0;S;d;0',
  },
  {
    name: 'something',
    color: 'white',
    desc: '白点加深色描边',
    code: '0;P;o;0.619;d;1;f;0;s;0;0t;1;0l;0;0o;2;0a;1;0f;0;1b;0',
  },
]

const plans = [
  { name: 'K437', code: 'K437突击步枪-烽火地带-6LS956O0DVV2IQEKG70I3' },
  { name: 'AN94', code: 'AN94突击步枪-烽火地带-6LRQSV80DVV2IQEKG70I3' },
  { name: 'PKM', code: 'PKM通用机枪-烽火地带-6LRR0C00DVV2IQEKG70I3' },
]

function Sources({ children }) {
  return <div className="g16-sources">{children}</div>
}
function Source({ href, children }) {
  return (
    <a target="_blank" rel="noreferrer" href={href}>
      {children}
      <ArrowUpRight size={13} />
    </a>
  )
}
function CopyCode({ code, label }) {
  const [status, show] = useState('idle')
  const field = useRef()
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      show('done')
    } catch {
      field.current.focus()
      field.current.select()
      show('manual')
    }
  }
  return (
    <div className="g16-copy">
      <textarea
        ref={field}
        aria-label={label}
        rows={Math.ceil(code.length / 38)}
        value={code}
        spellCheck={false}
        readOnly
        onFocus={(e) => e.currentTarget.select()}
      />
      <button onClick={copy}>
        {status === 'done' ? <Check size={16} /> : <Copy size={16} />}
        <span aria-live="polite">{status === 'done' ? '已复制' + label : '复制' + label}</span>
      </button>
      {status === 'manual' && <small role="status">请选中完整代码，按 Ctrl + C 或长按复制。</small>}
    </div>
  )
}

export function Sight({ data, size = 28 }) {
  const { color, length, gap, thickness } = data
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="-8 -8 16 16" fill={color}>
      {length ? (
        [0, 90, 180, 270].map((deg) => (
          <rect
            key={deg}
            transform={'rotate(' + deg + ')'}
            x={gap}
            y={-thickness / 2}
            height={thickness}
            width={length}
          />
        ))
      ) : (
        <>
          <rect x="-2" y="-2" width="4" height="4" fill="black" opacity=".619" />
          <rect x="-1" y="-1" width="2" height="2" />
        </>
      )}
    </svg>
  )
}

function Crosshairs() {
  const [sight, choose] = useState(sights[0])
  const [light, setLight] = useState(false)
  const [zoom, setZoom] = useState(true)
  return (
    <>
      <div className="g16-preview">
        <img src={light ? '/art/core/val-2.jpg' : '/art/core/val-1.jpg'} alt="无畏契约游戏场景" />
        <Sight data={sight} size={zoom ? 64 : 16} />
        <div>
          <button onClick={() => setLight(!light)}>换到{light ? '暗处' : '亮处'}</button>
          <button onClick={() => setZoom(!zoom)}>{zoom ? '还原大小' : '放大 4 倍'}</button>
        </div>
      </div>
      <div className="g16-options g16-sights">
        {sights.map((s) => (
          <button key={s.name} aria-pressed={s === sight} onClick={() => choose(s)}>
            <Sight data={s} />
            {s.name}
          </button>
        ))}
      </div>
      <div className="g16-note">
        {sight.desc} · 静态示意 {zoom ? '4×' : '1×'}
      </div>
      <CopyCode key={sight.name} code={sight.code} label="准星代码" />
      <p>
        打开游戏设置里的「十字准星」，点配置旁的向下箭头。粘贴代码，确认预览后导入，再去训练场试试亮墙和阴影。
      </p>
      <small>选手历史配置，未在当前国服客户端实测。</small>
      <Sources>
        <Source href="https://prosettings.net/blog/best-valorant-crosshair-codes/">
          ProSettings · 2026.03
        </Source>
        <Source href="https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-4-05/">
          Riot 导入说明
        </Source>
      </Sources>
    </>
  )
}

function Loadouts() {
  const [plan, choose] = useState(plans[0])
  return (
    <>
      <div className="g16-cover">
        <img src="/art/core/delta-1.jpg" alt="" />
        <div>
          <small>国服社区分享 · 烽火地带</small>
          <b>S12 金枪客任务</b>
        </div>
      </div>
      <div className="g16-options">
        {plans.map((p) => (
          <button key={p.name} aria-pressed={p === plan} onClick={() => choose(p)}>
            {p.name}
          </button>
        ))}
      </div>
      <p>想省哈夫币做任务？先用这套低配方案看报价，已有的配件从仓库拿，再决定要不要补齐。</p>
      <CopyCode key={plan.name} code={plan.code} label="改枪码" />
      <p>
        在烽火地带选中 {plan.name}，进入改枪界面，打开方案导入，粘贴完整代码。核对任务要求和配件总价后再应用。
      </p>
      <small>未在当前 PC 客户端实测。跨区服、跨模式或赛季变更都可能导致导入失败，请以游戏内预览为准。</small>
      <Sources>
        <Source href="https://www.taptap.cn/moment/874387723299850626?group_id=531928">
          TapTap · 八宝粥特勤处
        </Source>
        <Source href="https://delta-code.cn/guide">方案导入指南</Source>
      </Sources>
    </>
  )
}

const paths = [
  [
    '水泥厂先搜主楼的电脑和物资箱。背包有空、时间够，再绕到军营。',
    '先看水泥厂南侧的随机撤离点。没开就提前往东侧固定点走，军营北侧的维修隧道需要丢包。',
  ],
  [
    '靠南就近搜游客中心，靠北从主变电站开始。先选一个点，别为了跑全图错过撤离。',
    '查游客中心南侧随机撤离点。没开就预留横穿到西侧的时间，走中部付费点记得留哈夫币。',
  ],
]
const fieldNames = ['现有余额（万）', '每 10 局成功撤离几局', '成功带出均值（万）', '每局平均成本（万）']
function Savings() {
  const [side, choose] = useState(0)
  const [inputs, change] = useState(['2400', '6', '90', '18'])
  const [balance, count, income, cost] = inputs.map(Number)
  const valid =
    inputs.every((v, i) => v !== '' && Number(v) >= 0 && Number(v) <= (i === 1 ? 10 : 1e7)) &&
    Number.isInteger(count)
  const net = Number(((count * income) / 10 - cost).toFixed(2))
  const remaining = Math.max(0, 10000 - balance)
  const runs = net > 0 ? Math.ceil(remaining / net) : null
  return (
    <>
      <div className="g16-projection" aria-live="polite">
        <small>目标 1 亿哈夫币 · 按下方输入估算</small>
        <b>
          {!valid
            ? '请检查输入'
            : !remaining
              ? '已经攒够 1 亿！'
              : !runs
                ? '暂时攒不下钱'
                : '还要约 ' + runs.toLocaleString('zh-CN') + ' 局'}
        </b>
        {valid && (
          <>
            <progress value={Math.min(balance, 10000)} max="10000" aria-label="达成进度" />
            <span>
              还差 {+remaining.toFixed(2)} 万 · 每局净收益 {net} 万
            </span>
          </>
        )}
      </div>
      <div className="g16-inputs">
        {fieldNames.map((name, i) => (
          <label key={name}>
            {name}
            <input
              type="number"
              min={0}
              max={i === 1 ? 10 : 1e7}
              step={i === 1 ? 1 : 0.01}
              value={inputs[i]}
              onChange={(e) => change(inputs.map((v, j) => (i === j ? e.target.value : v)))}
            />
          </label>
        ))}
      </div>
      <small>
        默认值是算例。用近 10 局记录替换，失败按带出 0 计，成本含装备损失、补给和手续费。实际收益会波动。
      </small>
      <h3>零号大坝，搜到哪儿就该撤？</h3>
      <div className="g16-options">
        {['西侧出生', '东侧出生'].map((name, i) => (
          <button key={name} aria-pressed={side === i} onClick={() => choose(i)}>
            {name}
          </button>
        ))}
      </div>
      <ol>
        {paths[side].map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <small>撤离条件和开放位置以当局地图为准。</small>
      <Sources>
        <Source href="https://www.taptap.cn/moment/573915867717305413">三角洲行动 · 零号大坝攻略</Source>
      </Sources>
    </>
  )
}

const cards = {
  val: [
    {
      name: '职业选手准星',
      title: 'TenZ 和 ZmjjKK，你更顺手哪套？',
      action: '试用 4 款准星',
      image: '/art/core/val-2.jpg',
      icon: ScanLine,
      View: Crosshairs,
    },
    {
      name: '灵敏度换算',
      title: '换台电脑，怎么找回原来的手感？',
      action: '换算鼠标 DPI 与灵敏度',
      image: '/art/val-squad.jpg',
      icon: Mouse,
    },
  ],
  delta: [
    {
      name: '金枪客改枪码',
      title: '做金枪客任务，别急着买满配',
      action: '复制 3 套低配方案',
      image: '/art/core/delta-1.jpg',
      icon: Wrench,
      View: Loadouts,
    },
    {
      name: '零号大坝攒钱路线',
      title: '离 1 亿哈夫币还差多少局？',
      action: '选路线，算净收益',
      image: '/art/core/delta-2.jpg',
      icon: Route,
      View: Savings,
    },
  ],
}

export function GuideDialog16({ target }) {
  const { close } = useApp()
  const card = cards[target.game][target.index]
  if (!card.View) return <Utility9 item={{ id: 'convert', name: card.name }} close={close} />
  return (
    <Modal title={card.name} wide="g16-modal" onClose={close}>
      <div className="g16-body">
        <card.View />
      </div>
    </Modal>
  )
}

export function GuideShortcut16({ game }) {
  const { open } = useApp()
  const Glyph = cards[game][0].icon
  return (
    <button className="glass guideShortcut16" onClick={() => open('guide16', { game, index: 0 })}>
      <Glyph size={16} />
      {game === 'val' ? '试准星' : '改枪码'}
    </button>
  )
}

export function GuideShelf16({ game }) {
  const { open } = useApp()
  return (
    <div className="g16-grid">
      {cards[game].map((card, index) => (
        <button key={card.name} className="g16-card" onClick={() => open('guide16', { game, index })}>
          <img src={card.image} loading="lazy" alt="" />
          <span>
            <card.icon size={15} />
            {card.name}
          </span>
          <strong>{card.title}</strong>
          <span>
            {card.action}
            <ChevronRight size={15} />
          </span>
        </button>
      ))}
    </div>
  )
}
