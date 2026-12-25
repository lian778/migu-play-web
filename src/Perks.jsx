import React, { useState } from 'react'
import { ArrowUpRight, Crown, ChevronRight, Users, Check, Headphones } from 'lucide-react'
import { useApp, Heading, Modal } from './base'
import { subscriptionGames17, highlights, linePlans } from './offers'
import { games } from './data'
import { mallGames } from './providerData'

export const showReturnGift = (_pref, c) => !!(c.pilot?.canJoin || c.pilot?.order)

export const passGames = subscriptionGames17
const champions = [
  '艾克',
  '锤石',
  '崔斯特',
  '菲奥娜',
  '凯特琳',
  '卢锡安',
  '潘森',
  '慎',
  '劫',
  '蔚',
  '维克托',
  '派克',
]
const collection = (i) => (i < 7 ? '未来战士' : '灵能特工')
const portrait = (i) => '/art/perks/' + i + '.jpg'
const sources = {
  lol: 'https://h5.igame.qq.com/pmd-mobile.netbar.xiaoka.lol-privilege/index',
  val: 'https://cafe.qq.com/tpl/valorant/index.html',
  delta: 'https://df.qq.com/cp/wbtq/deltaforce/index.html',
  naraka: 'https://www.yjwujian.cn/news/update/20260701/33456_1306359.html',
}
const sample = {
  val: ['英雄试玩', '精选枪械皮肤', '通行证经验加成'],
  delta: ['黑鹰网吧特权', '20 款轮换枪械外观'],
  naraka: ['Steam 网吧特权', '特权币专属奖励'],
}
const tierPerks = {
  黄金: ['全英雄体验', '经验加成 10%'],
  钻石: ['全英雄体验', '轮换皮肤', '经验加成 30%'],
  超凡: ['全英雄体验', '轮换皮肤', '经验加成 30%', '超凡通行证'],
}
export function perksFor(c, id = 'lol') {
  const subscription = c?.pass17
  const available = !!(passGames.includes(id) && !subscription?.offline && subscription?.games?.includes(id))
  const tier = subscription?.tier || '超凡'
  return {
    available,
    tier,
    skins: available && id === 'lol' && tier !== '黄金',
    details: id === 'lol' ? tierPerks[tier] || [] : sample[id] || [],
  }
}
export function PrivilegeLabel({ id }) {
  const { commerce: c } = useApp()
  if (!passGames.includes(id)) return null
  const p = perksFor(c, id)
  return p.available ? (
    <span className="pk-flag">
      <Crown size={13} />
      网吧特权
    </span>
  ) : null
}
function Portraits({ all = false }) {
  const { open } = useApp()
  const [focus, set] = useState(0)
  return (
    <div className="pk-gallery">
      {all && (
        <div className="segments">
          {['全部', '未来战士', '灵能特工'].map((s, i) => (
            <button key={s} aria-pressed={focus === i} onClick={() => set(i)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <div className={'pk-portraits' + (all ? ' all' : '')}>
        {(all ? champions.map((_, i) => i) : [0, 4, 8, 9, 10, 5])
          .filter((i) => !focus || (focus === 1 ? i < 7 : i >= 7))
          .map((i) => (
            <button className="pk-portrait" key={i} onClick={() => open('skins', i)}>
              <img src={portrait(i)} loading="lazy" alt="" />
              <span>
                <small>{collection(i)}</small>
                {champions[i]}
              </span>
            </button>
          ))}
      </div>
    </div>
  )
}
export function Skins({ initial }) {
  const { open, commerce: c } = useApp()
  const [current, choose] = useState(initial)
  const valid = perksFor(c).skins
  if (!valid)
    return (
      <Modal title="英雄联盟 · 轮换皮肤">
        <p className="desc">
          {c.pass17?.offline
            ? '当前无法读取本店包月清单。'
            : c.pass17?.revision == null
              ? '正在同步门店包月清单…'
              : '本店当前未提供轮换皮肤。'}
        </p>
        <button className="secondary" onClick={() => open('pass17', 'lol')}>
          查看门店包月
        </button>
      </Modal>
    )
  return (
    <Modal title="英雄联盟 · 轮换皮肤" wide="pk-album">
      <p className="desc">本店包月 · 轮换外观示例。用自己的游戏账号登录后，可在选人界面查看当期清单。</p>
      {current == null ? (
        <Portraits all />
      ) : (
        <div className="pk-closeup">
          <img src={portrait(current)} alt={collection(current) + ' ' + champions[current]} />
          <div>
            <small>{collection(current)}</small>
            <h3>{champions[current]}</h3>
            <p className="desc">在本店登录自己的游戏账号，选人时即可使用当期外观。</p>
            <button className="text green" onClick={() => choose(null)}>
              返回轮换选录
            </button>
            <div className="pk-step">
              <button className="secondary" onClick={() => choose((current + 11) % 12)}>
                上一款
              </button>
              <button className="secondary" onClick={() => choose((current + 1) % 12)}>
                下一款
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="pk-foot">
        <button className="primary" onClick={() => open('pass17', 'lol')}>
          查看本店特权
        </button>
        <a href={sources.lol} className="text green" target="_blank" rel="noreferrer">
          官方说明
          <ArrowUpRight size={15} />
        </a>
      </div>
    </Modal>
  )
}
export function PassIntro({ game }) {
  const { commerce: c, open } = useApp()
  const p = perksFor(c, game)
  return (
    <>
      <div
        className="pk-credential"
        style={{ '--cover': 'url(' + (game === 'val' ? '/art/val-squad.jpg' : games[game].hero) + ')' }}
      >
        <div className="pk-mark">
          <Crown size={16} />
          本店已包月 · {game === 'lol' ? p.tier + '档' : '全店机位'}
        </div>
        <h3>{games[game].name}</h3>
        <div className="pk-offerlist">
          {p.details.map((s) => (
            <b key={s}>
              <Check size={14} />
              {s}
            </b>
          ))}
        </div>
      </div>
      {p.skins && (
        <button className="pk-album-link" onClick={() => open('skins')}>
          <span>
            {[0, 4, 8, 9].map((i) => (
              <img key={i} src={portrait(i)} alt="" />
            ))}
          </span>
          查看轮换皮肤
          <ChevronRight size={16} />
        </button>
      )}

      <div className="mk-facts">
        <div>
          <span>{game === 'naraka' ? '游戏官方' : '腾讯游戏人生 · QQ 网吧'}</span>
          <a className="text green" href={sources[game]} target="_blank" rel="noreferrer">
            官方说明
            <ArrowUpRight size={15} />
          </a>
        </div>
        <div>
          <span>使用范围</span>
          本店所有机位 · {game === 'naraka' ? 'Steam 版' : game === 'lol' ? 'WeGame 国服' : '国服'}
        </div>
      </div>
      <p className="hint">
        使用本人游戏账号登录后自动享受，无需领取或额外付费。下机后结束，外观不会永久入库。权益为演示，实际内容以客户端为准。
      </p>
    </>
  )
}
export function GamePerk({ id, compact = false }) {
  const { commerce: c, open } = useApp()
  const p = perksFor(c, id)
  if (!p.available) return null
  return (
    <div className={'pk-detail' + (compact ? ' slim' : '')}>
      <button onClick={() => open('pass17', id)}>
        <Crown />
        <span>
          <b>{p.details.join(' · ')}</b>
          <small>网吧特权 · 登录游戏自动享受 · 演示</small>
        </span>
        <ChevronRight className="push" size={18} />
      </button>
      {!compact && p.skins && (
        <button className="text" onClick={() => open('skins')}>
          轮换皮肤
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  )
}

export function Perks() {
  const { open, commerce: c, nav } = useApp()
  const p = perksFor(c)
  const list = passGames.filter((id) => perksFor(c, id).available)
  return (
    <div className="page servicePage pk-page">
      <Heading label="网吧特权">
        {!!list.length && <span className="subTotal17">{list.length} 款游戏 · 全店机位</span>}
      </Heading>
      {!!list.length && (
        <p className="pk-note">本店统一包月，登录游戏后自动享受。权益为演示，实际内容以游戏内展示为准。</p>
      )}
      {!list.length && (
        <div className="subDisabled17">
          <Crown size={28} />
          {c.pass17?.offline ? (
            <>
              <b>暂时无法读取门店包月清单</b>
              <button className="secondary" onClick={() => c.pass17.refresh()}>
                重新读取
              </button>
            </>
          ) : c.pass17?.revision == null ? (
            '正在同步门店包月清单…'
          ) : (
            <>
              <b>本店暂未开通包月特权</b>
              <button className="secondary" onClick={() => nav('library')}>
                查看游戏库
              </button>
            </>
          )}
        </div>
      )}
      <div className="pk-grid">
        {list.map((id) => {
          const offer = perksFor(c, id)
          return (
            <button
              className="pk-game"
              key={id}
              onClick={() => open('pass17', id)}
              style={{ '--cover': 'url(' + (id === 'val' ? '/art/val-squad.jpg' : games[id].hero) + ')' }}
            >
              <span className="pk-mark">
                <Crown size={16} />
                {id === 'lol' ? offer.tier + '档' : '本店已包月'}
              </span>
              <strong>{games[id].name}</strong>
              <span>{offer.details.join(' · ')}</span>
              <ChevronRight size={19} />
            </button>
          )
        })}
      </div>

      {p.skins && (
        <>
          <div className="sectionTitle">
            <h2>英雄联盟 · 轮换皮肤</h2>
            <button className="text green" onClick={() => open('skins')}>
              全部 12 款
            </button>
          </div>
          <Portraits />
        </>
      )}
    </div>
  )
}

export function Together({ gameId = 'lol' }) {
  const { open, nav, rooms, mine, pref } = useApp()
  const game = games[gameId]
  const playerRoom = rooms.find((r) => r.game === gameId && !r.demo && r.members.length < r.cap)
  const canBook = mallGames.includes(gameId) && !pref.pausedServices?.play
  return (
    <Modal title="找人一起玩">
      <p className="desc">{game.name} · 优先匹配同店玩家</p>
      <div className="pk-choices">
        <button
          onClick={() =>
            mine ? nav('team') : playerRoom ? open('room', playerRoom.id) : open('create', { name: gameId })
          }
        >
          <Users />
          <span>
            <b>{mine ? '回到我的小队' : playerRoom ? '同店组队' : '发起同店招募'}</b>
            <small>
              {mine
                ? mine.title
                : playerRoom
                  ? '免费 · ' +
                    playerRoom.mode +
                    ' 缺 ' +
                    (playerRoom.cap - playerRoom.members.length) +
                    ' 人'
                  : '免费 · 选择玩法和人数'}
            </small>
          </span>
          <ChevronRight />
        </button>
        {canBook && (
          <button onClick={() => nav('mall/play/' + gameId)}>
            <Headphones />
            <span>
              <b>开黑陪玩</b>
              <small>{game.name} · 选时段和交流偏好 · 演练</small>
            </span>
            <ChevronRight />
          </button>
        )}
      </div>
      <div className="pk-foot">
        <button className="text green" onClick={() => nav('lobby')}>
          查看同店全部队伍
          <ChevronRight size={16} />
        </button>
      </div>
    </Modal>
  )
}
export function StoreControls() {
  const { commerce: c } = useApp()
  const configure = (field) => (e) => c.act({ type: 'configure', field, value: e.target.value })
  return (
    <section className="pk-controls">
      <div>
        <h3>加速与推荐</h3>
        <p>游戏加速和发现排序分别设置，不影响网吧包月和活动。</p>
      </div>
      <div className="pk-fields">
        {[
          [linePlans, 'plan', '加速服务采购'],
          [highlights.filter((v) => v !== '同店开黑'), 'highlight', '发现优先展示'],
        ].map(([options, key, title]) => (
          <label key={key}>
            {title}
            <select value={c[key] || ''} disabled={!c.now || c.busy} onChange={configure(key)}>
              {options.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </section>
  )
}
