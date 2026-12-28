import React, { useState } from 'react'
import {
  Check,
  Cookie,
  CupSoda,
  Wrench,
  ChevronRight,
  Crosshair,
  Crown,
  Frame,
  Gamepad2,
  Gift,
  Headphones,
  Newspaper,
  Scissors,
  Shirt,
} from 'lucide-react'
import { skinSets } from './skinSets10'
import './feedOffers19.css'

// Preview art only. Store coverage comes from perksFor in Feed10, never rental availability.
const weapons = [
  [skinSets.r1, 1, '#98659b', '#492953'],
  [skinSets.r14, 0, '#519fb2', '#1b405a'],
  [skinSets.r21, 3, '#8f9b5b', '#2a4237'],
  [skinSets.r6, 1, '#a57ce0', '#352d58'],
].map(([set, index, light, tint]) => ({ src: set.art[index], title: set.names[index], light, tint }))

export function SkinPreview19({ item, details }) {
  const [choice, set] = useState(0)
  const current = weapons[choice]
  return (
    <div className="main-tile10 arsenal19" style={{ '--halo': current.light, '--base': current.tint }}>
      <button className="poster10 weapon19" {...details}>
        <span className="type10">
          <Crown size={14} />
          网吧特权
        </span>
        <span className="gun19" key={current.src}>
          <img src={current.src} alt={current.title} loading="lazy" />
        </span>
        <span className="description19">
          <small>无畏契约 · 皮肤示例</small>
          <b aria-live="polite">{current.title}</b>
        </span>
      </button>
      <div className="swatches19" role="group" aria-label="切换枪械皮肤">
        {weapons.map((gun, i) => (
          <button
            key={gun.src}
            type="button"
            aria-label={'预览' + gun.title}
            title={gun.title}
            aria-pressed={choice === i}
            onClick={() => set(i)}
          >
            <img src={gun.src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      <button className="use19" onClick={details.onClick}>
        <span>{item.sub}</span>
        <ChevronRight size={14} />
      </button>
    </div>
  )
}

export const gifts19 = [
  {
    id: 'supply',
    game: 'pubg',
    title: '绝地求生 · 空投补给包',
    items: [[Shirt, '7 天外观体验卡', 2]],
    rule: '本次上机限领一份。兑换后，外观体验时长从启用时开始计算。',
    partner: '游戏厂商礼包',
    ad: true,
  },
  {
    id: 'fps',
    game: 'cs2',
    title: 'CS2 · 赛前训练包',
    items: [
      [Crosshair, '瞄准训练课', 1],
      [Newspaper, '赛后复盘券', 1],
    ],
    rule: '在本机领取，兑换后可在瞄准训练服务内使用，单次体验 30 分钟。',
    partner: '训练服务商',
    ad: true,
  },
  {
    id: 'gear',
    game: 'steam2001120',
    title: '双影奇境 · 双人手柄礼包',
    items: [[Gamepad2, '手柄体验券', 2]],
    rule: '凭券到前台免费借用 2 只手柄。仅限本店、当次上机使用，以当日可用库存为准。',
    partner: '本店外设体验',
  },
  {
    id: 'battle',
    game: 'steam2767030',
    title: '漫威争锋 · 组队补给',
    items: [
      [Headphones, '语音主题', 1],
      [Frame, '头像框', 1],
    ],
    rule: '本机领取后可兑换至语音服务。演示不会绑定或修改游戏账号。',
    partner: '语音服务商',
    ad: true,
  },
  {
    id: 'apex',
    game: 'apex',
    title: 'Apex 英雄 · 高光回放包',
    items: [[Scissors, '自动剪辑体验券', 3]],
    rule: '每次可选择一场对局生成精彩片段，本次仅体验领取流程，不读取本地文件。',
    partner: '录屏服务商',
    ad: true,
    shot: 1,
  },
  {
    id: 'duo-snack',
    game: 'lol',
    title: '英雄联盟 · 双排小食包',
    items: [
      [CupSoda, '冰饮券', 2],
      [Cookie, '小食券', 1],
    ],
    rule: '与搭档分享两杯冰饮和一份小食。本次上机期间到店内吧台出示礼包，整包一次兑换。',
    partner: '本店水吧',
  },
  {
    id: 'warmup',
    game: 'val',
    title: '无畏契约 · 热身训练包',
    items: [[Crosshair, '急停训练券', 1]],
    rule: '开局前用 10 分钟练习急停和首发命中。每张券可体验一次热身训练，限当次上机使用。',
    partner: '训练服务商',
  },
  {
    id: 'loadout',
    game: 'delta',
    title: '三角洲行动 · 改枪指导包',
    items: [[Wrench, '配装指导券', 1]],
    rule: '兑换后可根据哈夫币预算，体验一次 15 分钟的配装指导。不读取账号，也不会修改游戏设置。',
    partner: '战术指导服务',
  },
]

export function Contents19({ item }) {
  return (
    <span className="inventory19">
      {item.items.map(([Icon, name, n]) => (
        <span key={name}>
          <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
          {name} <b>× {n}</b>
        </span>
      ))}
    </span>
  )
}

export function GiftPreview19({ item, stage, details, personal, claim }) {
  const label = stage === 'used' ? '已兑换' : stage === 'ready' ? (personal ? '去兑换' : '已领取') : '领取'
  return (
    <div className="main-tile10 package19" data-stage={stage || 'available'}>
      <button className="poster10 giftArt19" {...details} aria-label={'查看' + item.title + '内容和规则'}>
        <img src={item.art} loading="lazy" alt="" />
        <span className="type10">
          <Gift size={13} />
          服务礼包
        </span>
        {item.ad && !personal && <small className="ad10">广告</small>}
        <strong>{item.title}</strong>
      </button>
      <div className="claimRow19">
        {personal ? (
          <div className="rule203">
            <Contents19 item={item} />
            <p>{item.rule}</p>
          </div>
        ) : (
          <Contents19 item={item} />
        )}
        <button className="redeem19" onClick={stage ? details.onClick : () => claim(item)}>
          {stage === 'ready' && !personal && <Check size={14} />}
          {label}
          {!!stage && <ChevronRight size={13} />}
        </button>
      </div>
    </div>
  )
}
