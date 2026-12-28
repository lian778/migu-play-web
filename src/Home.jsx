import { findShortcuts, useShortcuts } from './Special14'
import { isExtra } from './Pool'
import { Mark } from './Desk9'
import { passGames, perksFor, showReturnGift } from './Perks'
import { listings } from './providerData'
import { historyRows } from './recordSeed'
import React, { useState } from 'react'

import { useApp, Tag, Icon, Modal, SearchBox } from './base.jsx'
import { catalog, games, voiceOf, matchGame, scoreGame, parse, fits, norm } from './data.js'
import { ArrowRight, ArrowUp, ChevronRight, Search as Lens, Bell, SlidersHorizontal } from 'lucide-react'

export function AskBar({ initial = '', onAsk, inModal = false }) {
  const { open } = useApp()
  const [q, set] = useState(initial)
  return (
    <form
      className={'askbar ' + (inModal ? 'miniask' : '')}
      onSubmit={(e) => {
        e.preventDefault()
        inModal ? onAsk(q.trim()) : open('ask', q.trim())
      }}
    >
      <Lens size={19} />
      <input
        maxLength={120}
        value={q}
        autoFocus={inModal}
        aria-label="告诉快捷搜索你的需求"
        placeholder={inModal ? '搜索游戏、玩法或服务' : '试试「帮我找个不开麦的瓦队」'}
        onChange={(e) => set(e.target.value)}
      />
      {!inModal && !q && (
        <div className="shortqs">
          <button type="button" onClick={() => open('ask', '两个人想开黑')}>
            双人开黑
          </button>
          <button type="button" onClick={() => open('navigate', 'records')}>
            看成就
          </button>
        </div>
      )}
      <button className="sq sendask" aria-label="交给快捷搜索">
        <ArrowUp />
      </button>
    </form>
  )
}
function searchPerks(text, commerce) {
  const query = norm(text).replace(/^(?:帮我|请)?(?:看一下|看看|打开|查看)/, '').replace('免费皮肤', '皮肤')
  if (!query) return []
  return passGames.flatMap((id) => {
    const p = perksFor(commerce, id)
    if (!p.available) return []
    const game = games[id]
    const benefits =
      id === 'lol'
        ? p.tier + '档 · ' + (p.skins ? '全英雄与轮换皮肤' : p.details[0])
        : p.details.slice(0, 2).join(' · ')
    const label = game.name + ' · ' + benefits
    const keywords = [label, '网吧特权', ...p.details]
    if (id !== 'naraka') keywords.push('腾讯游戏人生')
    const prefix = [game.name, game.en, id, ...game.alias].map(norm).find((name) => query.startsWith(name))
    const term = prefix ? query.slice(prefix.length).replace(/^的/, '') : query
    const match = keywords.some((word) => norm(word).includes(query) || norm(word).includes(term))
    return match ? [[label, 'pass17', id]] : []
  })
}
function guideIntent16(text, game, open) {
  const hit = (label, game, index) => [label, () => open('guide16', { game, index })]
  if ((!game || game.id === 'val') && /准星|瞄准线|tenz|zmjjkk/i.test(text))
    return hit('无畏契约 · 试用 4 款准星', 'val', 0)
  if (!game || game.id === 'delta') {
    if (/改枪|配枪|金枪客/.test(text)) return hit('三角洲行动 · 3 套改枪码', 'delta', 0)
    if (/哈[夫佛]币|零号大坝|攒一个亿/.test(text)) return hit('三角洲行动 · 攒够 1 亿哈夫币', 'delta', 1)
  }
}
const pageIntent = (text) =>
  ({
    账号价值: 'records',
    账号估值: 'records',
    本店排名: 'records',
    同城排名: 'records',
    游戏工具: 'services/tools',
    我的游戏报告: 'reports',
    我的报告: 'reports',
    游戏报告: 'reports',
    开黑大厅: 'lobby',
    游戏库: 'library',
    我的空间: 'space',
    我的: 'space',
    我的资产: 'space',
    个人信息: 'space/account',
    游戏设置: 'space/games',
    游戏配置: 'space/games',
    网吧活动: 'space/rewards',
    本店活动: 'space/rewards',
    活动网费: 'space/rewards',
    我的订单: 'mall/orders',
    我的奖励: 'space/rewards',
    战绩: 'services/stats',
    战绩查询: 'services/stats',
    查战绩: 'services/stats',
    服务中心: 'services',
    游戏数据: 'records',
    我的游戏数据: 'records',
    本机监控: 'monitor',
    游戏下载: 'space/install',
    下载管理: 'space/install',
    服务商城: 'services',
    游戏服务: 'services',
  })[text.replace(/^(?:帮我|请)?(?:看一下|打开|去|查看|进入)/, '')]
function squadIntent15(text) {
  const count = text.match(/(?:^|[^\d十])([2-5二两三四五])\s*(?:个?人|位)/)?.[1]
  if (!count || !/(?:剩|分钟|时间|一起玩|组局)/.test(text)) return
  const size = Number(count) || { 二: 2, 两: 2, 三: 3, 四: 4, 五: 5 }[count]
  const n = text.match(/(\d+|[一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])\s*分钟/)?.[1]
  const num = '〇一二三四五六七八九'
  if (!n) return { size }
  const [tens, ones] = n.split('十')
  const minutes = /^\d+$/.test(n)
    ? Number(n)
    : ones === undefined
      ? num.indexOf(n)
      : (num.indexOf(tens) || 1) * 10 + num.indexOf(ones)
  return minutes > 0 ? { size, minutes } : { size }
}
function jumpToInstall(g, nav) {
  if (!g) return nav('space/install')
  if (!isExtra(g.id)) return nav('game/' + g.id)
  nav('space/install')
  const focusItem = () => {
    const row = document.querySelector('[data-pool-id="' + g.id + '"]')
    if (!row) return false
    row.scrollIntoView({ block: 'center' })
    row.querySelector('button')?.focus({ preventScroll: true })
    row.animate([{ outline: '2px solid #77bfff' }, { outline: '2px solid transparent' }], { duration: 2200 })
    return true
  }
  const observer = new MutationObserver(() => {
    if (location.hash !== '#space/install' || focusItem()) observer.disconnect()
  })
  observer.observe(document.body, { childList: true, subtree: true })
  setTimeout(() => observer.disconnect(), 3000)
}
export function Assistant({ initial }) {
  const { pref, open, nav, mine, rooms, toast, setWatch, close, update, commerce } = useApp()
  const [q, set] = useState(initial || ''),
    s = parse(q, pref.voice),
    g = games[s.name],
    matches = rooms.filter((r) => fits(r, s))
  const action = (text, fn) => (
    <button className="primary" onClick={fn}>
      {text}
      <ArrowRight size={16} />
    </button>
  )
  const starters = [
    '找个不开麦的瓦队',
    '两个人一起开黑',
    '看看我的游戏成就',
    '记住我不开麦',
    '帮我发起三角洲招募',
    '热身三轮',
    '打开英雄联盟',
    '我想记下瓦的皮肤',
  ]
  const { select, dialog } = useShortcuts(close)
  if (dialog) return dialog
  const shortcut = findShortcuts(q).find((s) => s.exact)
  const page = pageIntent(q)
  const squad = squadIntent15(q)
  const guide = guideIntent16(q, g, open)
  let result
  if (guide) result = action(...guide)
  else if (shortcut) result = action(shortcut.item?.name || shortcut.title, () => select(shortcut))
  else if (typeof page === 'string') result = action('查看' + q, () => nav(page))
  else if (s.act === 'install')
    result = action('查看安装' + (g ? ' · ' + g.name : ''), () => jumpToInstall(g, nav))
  else if (squad && !g && ['rooms', 'clarify'].includes(s.act))
    result = action('查看同店组局', () => {
      update({ squad15: squad })
      nav('lobby')
    })
  else if (/免费皮肤|轮换皮肤|特权|全英雄|游戏人生/.test(q)) {
    const offers = searchPerks(q, commerce)
    result = offers.length ? (
      <>
        <h3>本店网吧特权</h3>
        {offers.map(([label, kind, id]) => (
          <button className="result" key={id} onClick={() => open(kind, id)}>
            <Icon id={id} />
            {label}
            <ChevronRight className="push" />
          </button>
        ))}
      </>
    ) : (
      <p className="desc">
        {commerce.pass17?.offline || commerce.pass17?.revision == null
          ? '暂时无法核实本店特权'
          : '本店暂无匹配的特权'}
      </p>
    )
  } else if (/存档|上次玩|玩到哪|进度/.test(q)) {
    const item = historyRows.find((x) => x.id === g?.id)
    result = (
      <>
        <h3>{g?.name || '我的游戏存档'}</h3>
        <p className="desc">
          {g?.id === 'gta6'
            ? pref.playSave.place + ' · 当前 ' + pref.playSave.progress + '% · 示例存档'
            : item
              ? '模拟记录 · ' + item.rank + ' · ' + item.logs[0][4]
              : '可查看已保存的进度和云存档支持情况。'}
        </p>
        {action(item && g.id !== 'gta6' ? '查看游戏记录' : '管理存档', () =>
          nav(item && g.id !== 'gta6' ? 'records/' + g.id : 'space/saves'),
        )}
      </>
    )
  } else if (/成就|战绩|游戏数据|游戏时长/.test(q)) {
    result = (
      <>
        <h3>我的游戏数据</h3>
        <p className="desc">查看模拟战绩、成就与游玩时长。</p>
        {action('查看数据', () => nav('records' + (g ? '/' + g.id : '')))}
      </>
    )
  } else if (/陪玩|租号|陪练/.test(q)) {
    const rent = q.includes('租号')
    const kind = rent ? 'rent' : 'play'
    const budget = q.match(/(\d+)\s*(?:元|块|以内|以下)/)?.[1]
    const candidates = listings[kind]
      .filter((i) => (!g || i.game === g.id) && (!budget || i.price <= Number(budget)))
      .sort((a, b) => a.price - b.price)
    const available = !pref.pausedServices?.[kind]
    result = (
      <>
        <h3>服务中心</h3>
        <p className="desc">本机模拟订单，不提供真实账号或支付。</p>
        {available && candidates.length ? (
          candidates.slice(0, 3).map((i) => (
            <button
              key={i.id}
              className="result"
              onClick={() => nav('mall/' + i.kind + '/' + i.game + '/' + i.id)}
            >
              <Icon id={i.game} />
              <span>
                {i.name} · {games[i.game].name}
              </span>
              <b className="push">¥{i.price}/小时</b>
              <ChevronRight size={14} />
            </button>
          ))
        ) : (
          <p className="hint">{available ? '暂无符合当前条件的服务。' : '本次演练已暂停接单。'}</p>
        )}
        {action(rent ? '浏览租号' : '浏览陪玩', () => nav('mall/' + kind + (g ? '/' + g.id : '')))}
      </>
    )
  } else if (/记住|以后|今后|下次都/.test(q) && /开麦|语音|闭麦/.test(q)) {
    result = (
      <>
        <h3>找队时默认「{s.voice}」</h3>
        <p className="desc">在「我的」里可查看和修改。</p>
        {action('保存偏好', () => {
          update({ voice: s.voice })
          close()
          toast('已更新找队偏好')
        })}
      </>
    )
  } else if (/启动流程|按.*流程|启动方案|我的流程|跟上次一样/.test(q)) {
    const p = pref.plan
    result = (
      <>
        <h3>{p ? p.name : '还没有保存启动流程'}</h3>
        <p className="desc">
          {p
            ? [p.warm && '热身', p.boost && '加速', p.record && '录屏', games[p.game].name]
                .filter(Boolean)
                .join(' → ')
            : '设置游戏、热身、加速和录屏。'}
        </p>
        {p
          ? action('运行流程', () => open('flow16', p))
          : action('设置流程', () => open('plan', pref.recent[0] || 'val'))}
      </>
    )
  } else if (!q || s.act === 'clarify')
    result = (
      <>
        <h3>{q ? '换个说法试试' : '今晚怎么安排？'}</h3>
        <div className="chips">
          {starters.map((text) => (
            <button key={text} className="chip" onClick={() => set(text)}>
              {text}
            </button>
          ))}
        </div>
      </>
    )
  else if (g?.cap === 1 && ['rooms', 'create'].includes(s.act))
    result = (
      <>
        <h3>{g.name}</h3>
        <p className="desc">这款游戏只开放单人入口。</p>
        {action('查看游戏', () => open('game', g.id))}
      </>
    )
  else if (s.act === 'rooms') {
    result = (
      <>
        <div className="tags">
          {g && <Tag>{g.name}</Tag>}
          <Tag>至少 {s.count} 个空位</Tag>
          <Tag>{s.voice === '不限' ? '语音不限' : s.voice}</Tag>
          {s.style && <Tag>{s.style}</Tag>}
          {s.single && <Tag>短局</Tag>}
        </div>
        <h3>{matches.length ? '有 ' + matches.length + ' 支合适的队伍' : '还没有合适的队伍'}</h3>
        {!matches.length && (
          <p className="desc">
            {s.count > 1 ? '保留同行人数，不拆开你们。' : ''}
            可以先玩别的，有符合要求的新招募时在菜单里提醒你。
          </p>
        )}
        {s.count > 1 && matches.length > 0 && (
          <small>按当前空位筛选，同行朋友需要各自申请，空位不会被锁定。</small>
        )}
        {matches.map((r) => (
          <button key={r.id} className="result" onClick={() => open('room', r.id)}>
            <Icon id={r.game} />
            <div>
              <b>{r.title}</b>
              <small>
                {games[r.game].name} · {voiceOf(r)} · {r.cap - r.members.length} 个空位
                {r.demo ? ' · 示例' : ''}
              </small>
            </div>
            <ChevronRight className="push" />
          </button>
        ))}
        <div className="actions">
          {!mine && (
            <button className="secondary" onClick={() => open('create', s)}>
              自己发起
            </button>
          )}
          {!matches.length && (
            <button
              className="primary"
              onClick={() => {
                setWatch(s)
                close()
                toast('本次打开期间，在菜单里提醒你')
              }}
            >
              <Bell />
              有队提醒我
            </button>
          )}
        </div>
      </>
    )
  } else if (s.act === 'warm')
    result = (
      <>
        <h3>先来三轮反应挑战</h3>
        {action('开始热身', () => open('warm'))}
      </>
    )
  else if (s.act === 'team' || (s.act === 'create' && mine))
    result = (
      <>
        <h3>{mine ? mine.title : '暂时还没入队'}</h3>
        {action(mine ? '查看队友状态' : '去找队伍', () => nav(mine ? 'team' : 'lobby'))}
      </>
    )
  else if (s.act === 'create')
    result = (
      <>
        <h3>{g ? g.name + ' · ' : ''}准备一条招募</h3>
        <p className="desc">确认标题、人数和开麦偏好后再发布。</p>
        {action('编辑招募', () => open('create', s))}
      </>
    )
  else if (g)
    result = (
      <>
        <div className="row">
          <Icon id={g.id} size={42} />
          <h3>{g.name}</h3>
        </div>
        <p className="desc">
          {g.id === 'gta6'
            ? 'PC 移植概念演示，可查看主机版官方预告与模拟存档。'
            : s.act === 'personal'
              ? '可以记下喜欢的外观。实际装扮请在游戏内选择。'
              : '先确认游戏入口和登录要求。'}
        </p>
        {action(s.act === 'launch' ? '确认启动' : g.id === 'gta6' ? '查看概念版' : '查看游戏入口', () =>
          open(s.act === 'launch' ? 'run' : 'game', g.id),
        )}
      </>
    )
  else
    result = (
      <>
        {action(s.act === 'personal' ? '去设置个人空间' : '选择游戏', () =>
          nav(s.act === 'personal' ? 'space' : 'library'),
        )}
      </>
    )
  return (
    <Modal title="快捷搜索" wide="askmodal">
      <AskBar key={q} initial={q} onAsk={set} inModal />
      <div className="askresults">{result}</div>
      <p className="hint">本地规则匹配 · 依据当前招募、空位和个人偏好。不会自动向队长发出申请。</p>
    </Modal>
  )
}

export function Search() {
  const { rooms, open, nav, pref, commerce, close, update } = useApp(),
    [q, set] = useState('')
  const { select, dialog } = useShortcuts(close)
  if (dialog) return dialog
  const text = q.trim()
  const direct = findShortcuts(text).find((s) => s.exact)
  const intent = parse(text, pref.voice)
  const game = games[intent.name]
  const squad = squadIntent15(text)
  const page = pageIntent(text)
  const specific =
    guideIntent16(text, game, open) ||
    (intent.act === 'install' && game
      ? ['查看安装 · ' + game.name, () => jumpToInstall(game, nav)]
      : game && /战绩|成就|游戏数据|游戏时长/.test(text)
        ? ['查看数据 · ' + game.name, () => nav('records/' + game.id)]
        : squad && !game && ['rooms', 'clarify'].includes(intent.act)
          ? [
              '同店组局 · ' + squad.size + ' 人' + (squad.minutes ? ' · ' + squad.minutes + ' 分钟' : ''),
              () => {
                update({ squad15: squad })
                nav('lobby')
              },
            ]
          : !direct && typeof page === 'string'
            ? [text, () => nav(page)]
            : null)
  const gs = text
    ? catalog.filter((g) => matchGame(g, text)).sort((a, b) => scoreGame(b, text) - scoreGame(a, text))
    : [...new Set([...pref.recent, ...pref.fav])].slice(0, 5).map((id) => games[id])
  const rs = text
    ? rooms.filter(
        (r) => matchGame(games[r.game], text) || [r.title, r.style, r.mode].join(' ').includes(text),
      )
    : []
  const services = [
    ['关联 Steam 游戏库', 'accounts', 'steam'],
    ['关联 WeGame 游戏库', 'accounts', 'wegame'],
    ['峡谷回归礼 · 老玩家活动', 'shop', { kind: 'revive' }],
    ['游戏活动 · GTA VI 存档体验', 'shop', { kind: 'event' }],
    ['游戏加速器', 'shop', { kind: 'boost' }],
    ['开黑陪玩与陪练', 'navigate', 'mall/play'],
    ['游戏租号商城', 'navigate', 'mall/rent'],
    ['我的订单 · 商城与门店服务', 'navigate', 'mall/orders'],
    ['下载管理与自助安装', 'navigate', 'space/install'],
    ['战绩查询 · 对局分析', 'navigate', 'services/stats'],
    ['服务中心', 'navigate', 'services'],
    ['游戏工具', 'navigate', 'services/tools'],
    ['识别键盘鼠标', 'hardware', '键鼠'],
    ['耳机检测', 'hardware', '耳机'],
    ['手柄检测', 'hardware', '手柄'],
    ['键鼠检测', 'hardware', '键鼠'],
    ['休息提醒', 'timer'],
    ['我的游戏数据、战绩与成就', 'navigate', 'records'],
    ['反应挑战', 'warm'],
  ].filter(
    ([v]) =>
      text &&
      (!v.includes('回归礼') || showReturnGift(pref, commerce)) &&
      v.toLowerCase().includes(text.toLowerCase()),
  ).concat(searchPerks(text, commerce))
  const shortcuts = findShortcuts(text).filter(
    ({ item }) =>
      !services.some(
        ([label, kind]) =>
          (item?.action && label.includes(item.name)) || (item?.id === 'warm' && kind === 'warm'),
      ),
  )
  const hasResults = specific || gs.length + rs.length + services.length + shortcuts.length > 0
  function submit(e) {
    e.preventDefault()
    if (specific) return specific[1]()
    if (direct) return select(direct)
    if (gs.length) return open('game', gs[0].id)
    if (services.length) return open(...services[0].slice(1))
    if (shortcuts.length) return select(shortcuts[0])
    if (rs.length) return open('room', rs[0].id)
    if (text) open('ask', text)
  }
  return (
    <Modal title="搜索" wide="askmodal searchPanel">
      <form onSubmit={submit}>
        <SearchBox value={q} set={set} autoFocus placeholder="游戏、服务或想玩的内容" />
      </form>
      {(!text || !hasResults) && (
        <div className="searchExamples">
          {(text ? [text] : ['找个不开麦的瓦队', '找个 30 元以内的英雄联盟陪玩', '看看我的游戏成就']).map(
            (s) => (
              <button key={s} className="result" onClick={() => open('ask', s)}>
                <Lens size={17} />
                <span>{s}</span>
                <ArrowRight className="push" size={17} />
              </button>
            ),
          )}
        </div>
      )}
      {specific && (
        <button className="result" onClick={specific[1]}>
          <Lens size={17} />
          <b>{specific[0]}</b>
          <ChevronRight className="push" />
        </button>
      )}
      {shortcuts
        .filter((s) => s.exact)
        .map(({ title, item }) => (
          <button
            key={item?.id || title}
            className="result"
            aria-label={item?.name || title}
            onClick={() => select({ title, item })}
          >
            {item ? <Mark item={item} /> : <SlidersHorizontal size={17} />}
            <b>{item?.name || title}</b>
            <small>{item?.client ? '本地应用' : item ? title : '首页分类'}</small>
            <ChevronRight className="push" />
          </button>
        ))}
      {services
        .filter(([v]) => v !== specific?.[0])
        .map(([v, k, a]) => (
          <button key={v} className="result" onClick={() => open(k, a)}>
            <SlidersHorizontal size={17} />
            {v}
            <ChevronRight className="push" />
          </button>
        ))}
      {shortcuts
        .filter((s) => !s.exact)
        .map(({ title, item }) => (
          <button
            key={item?.id || title}
            className="result"
            aria-label={item?.name || title}
            onClick={() => select({ title, item })}
          >
            {item ? <Mark item={item} /> : <SlidersHorizontal size={17} />}
            <b>{item?.name || title}</b>
            <small>{item ? title : '首页分类'}</small>
            <ChevronRight className="push" />
          </button>
        ))}
      {gs.length > 0 && <h4>{text ? '游戏' : pref.recent.length ? '最近启动请求与收藏' : '我的收藏'}</h4>}
      {gs.map((g) => (
        <div className="v7-search-result" key={g.id}>
          <button className="result" onClick={() => open('game', g.id)}>
            <Icon id={g.id} />
            <b>{g.name}</b>
            <small>{g.tag}</small>
            <ChevronRight className="push" />
          </button>
          <button className="secondary" aria-label={'快捷启动' + g.name} onClick={() => open('run', g.id)}>
            {g.id === 'gta6' ? '模拟' : '开玩'}
          </button>
        </div>
      ))}
      {rs.length > 0 && <h4>小队</h4>}
      {rs.map((r) => (
        <button key={r.id} className="result" onClick={() => open('room', r.id)}>
          <Icon id={r.game} />
          <b>{r.title}</b>
          <small>
            {r.demo ? '示例 · ' : ''}
            {r.members.length}/{r.cap}
          </small>
          <ChevronRight className="push" />
        </button>
      ))}
      {text && hasResults && (
        <button className="result" onClick={() => open('ask', text)}>
          <Lens size={17} />
          <span>按「{text}」找服务</span>
          <ArrowRight className="push" />
        </button>
      )}
      {!text && (
        <button className="text green" onClick={() => nav('services')}>
          服务中心
          <ChevronRight size={15} />
        </button>
      )}
    </Modal>
  )
}
