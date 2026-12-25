import { Utility9 } from './Utilities9'
import {
  Activity,
  Wrench,
  SlidersHorizontal,
  Video,
  Calculator,
  Music,
  ChartNoAxesColumn,
  Wifi,
  FileChartColumn,
} from 'lucide-react'
import React, { useState } from 'react'
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Download,
  ChevronRight,
  Gamepad2,
  Globe,
  Headphones,
  Minus,
  Monitor,
  Mouse,
  Plus,
  Timer,
  Volume2,
  Zap,
} from 'lucide-react'
import { Modal, useApp } from './base'
import './desk9.css'
import './desk15.css'
import { Client15, CheckConnection15 } from './Clients15'

export const groups = [
  {
    title: '游戏工具',
    items: [
      { id: 'mouse', name: '键鼠检测', glyph: Mouse, color: '#82c7ff', action: ['hardware', '键鼠'] },
      { id: 'warm', name: '反应训练', glyph: Timer, color: '#ffa86c', action: ['warm'] },
      { id: 'boost', name: '游戏加速', glyph: Zap, color: '#6ddbb9', action: ['shop', { kind: 'boost' }] },
      {
        id: 'install',
        name: '自助安装',
        glyph: Download,
        color: '#91aaff',
        action: ['navigate', 'space/install'],
      },
      {
        id: 'monitor',
        name: '本机监控',
        aliases: ['硬件监控', '温度监控', '性能监控'],
        glyph: ChartNoAxesColumn,
        color: '#69d7ba',
        action: ['navigate', 'monitor'],
      },
      { id: 'network', name: '网络检测', aliases: ['网络测试', '检查网络'], glyph: Wifi, color: '#5eb6f0' },
      {
        id: 'reports',
        name: '游戏报告',
        aliases: ['退游报告', '本局报告', '性能报告'],
        glyph: FileChartColumn,
        color: '#86baff',
        action: ['navigate', 'reports'],
      },
      { id: 'audio', name: '声道测试', glyph: Headphones, color: '#c4a6fc', action: ['hardware', '耳机'] },
      { id: 'frames', name: '帧率测试', glyph: Activity, color: '#74d9b9' },
      { id: 'convert', name: '灵敏度换算', glyph: Calculator, color: '#b6bcf7' },
      { id: 'clip', name: '游戏录制', glyph: Video, color: '#f696a5' },
      { id: 'repair', name: '启动排查', glyph: Wrench, color: '#e2ca8a' },
      { id: 'pad', name: '手柄检测', glyph: Gamepad2, color: '#8adab9', action: ['hardware', '手柄'] },
    ],
  },
  {
    title: '本地应用',
    items: [
      {
        id: 'steam',
        name: 'Steam',
        client: true,
        protocol: 'steam://open/main',
        image: 'steam.ico',
        url: 'https://store.steampowered.com/',
      },
      {
        id: 'wegame',
        name: 'WeGame',
        client: true,
        aliases: ['腾讯游戏平台', 'we game'],
        image: 'wegame.ico',
        url: 'https://www.wegame.com.cn/',
      },
      {
        id: 'epic',
        name: 'Epic',
        client: true,
        aliases: ['epicgames', 'epic游戏商城', 'epicgameslauncher'],
        protocol: 'com.epicgames.launcher://store',
        image: '/art/desk15/epicgames.svg',
        url: 'https://store.epicgames.com/zh-CN/download',
      },
      {
        id: 'ea',
        name: 'Origin / EA app',
        client: true,
        aliases: ['origin', 'orign', 'ea', 'eaapp', '橘子', '橘子平台'],
        image: '/art/desk15/ea.ico',
        url: 'https://www.ea.com/ea-app',
      },
      {
        id: 'battle',
        name: '暴雪战网',
        client: true,
        aliases: ['暴雪', '战网', 'battle.net', 'battlenet', 'blizzard'],
        image: '/art/desk15/bnet.png',
        url: 'https://download.battlenet.com.cn/zh-cn/desktop',
      },
      { id: 'qq', name: 'QQ', image: 'qq.png', url: 'https://im.qq.com/index' },
      { id: 'wechat', name: '微信', image: 'wechat.png', url: 'https://pc.weixin.qq.com/' },
      { id: 'music', name: '网易云音乐', glyph: Music, color: '#f58b8b', url: 'https://music.163.com/' },
      { id: 'browser', name: '浏览器', glyph: Globe, color: '#79cdff' },
      { id: 'display', name: '显示设置', glyph: Monitor, color: '#abbeff', uri: 'ms-settings:display' },
      { id: 'sound', name: '系统声音', glyph: Volume2, color: '#a7d3fd', uri: 'ms-settings:sound' },
    ],
  },
]
const defaults = (group) => group.items.slice(0, group === groups[1] ? 5 : 4).map(({ id }) => id)
const byId = Object.fromEntries(groups.flatMap((group) => group.items).map((item) => [item.id, item]))

export function Mark({ item }) {
  const Glyph = item.glyph
  return item.image ? (
    <img
      className={'d9-mark desk15-icon-' + item.id}
      alt=""
      src={item.image.startsWith('/') ? item.image : '/art/desk9/' + item.image}
    />
  ) : (
    <span className="d9-mark" style={{ color: item.color }}>
      <Glyph size={17} strokeWidth={2} />
    </span>
  )
}

function AddressBar({ close }) {
  const [error, setError] = useState(false)
  function visit(e) {
    e.preventDefault()
    const value = e.target.elements.address.value.trim()
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value)
      if (!/^https?:$/.test(url.protocol) || url.username || url.password || !url.hostname.includes('.'))
        throw Error()
      window.open(url.href, '_blank', 'noopener,noreferrer')
      close()
    } catch {
      setError(true)
    }
  }
  return (
    <Modal title="浏览器" wide="d9-panel" onClose={close}>
      <form onSubmit={visit}>
        <label className="d9-note" htmlFor="d9-address">
          输入网址，在浏览器新标签页中打开。
        </label>
        <div className="d9-address">
          <input
            id="d9-address"
            type="search"
            inputMode="url"
            autoComplete="off"
            name="address"
            required
            placeholder="www.wegame.com.cn"
            onChange={() => setError(false)}
          />
          <button className="d9-primary">
            打开
            <ArrowUpRight size={15} />
          </button>
        </div>
        {error && <div role="alert">请输入有效的 HTTP 或 HTTPS 网址。</div>}
      </form>
    </Modal>
  )
}

export function useDesk(onClose) {
  const { open, toast, slide } = useApp()
  const [panel, setPanel] = useState(null)
  const close = onClose || (() => setPanel(null))
  function launch(item) {
    if (item.id === 'repair') {
      close()
      open('images', slide)
      return
    }
    if (item.action) {
      close()
      open(...item.action)
    } else if (item.uri) {
      if (!/Windows/.test(navigator.userAgent)) return toast('请在 Windows 电脑上打开系统设置')
      toast('请允许浏览器打开 Windows 设置')
      location.href = item.uri
    } else setPanel(item)
  }
  return { panel, setPanel, launch, close }
}

export function Desk15() {
  return <Desk9 home />
}

export function Desk9({ home = false }) {
  const { pref, update } = useApp()
  const { panel, setPanel, launch, close } = useDesk()
  const [query, search] = useState('')
  const saved = Array.isArray(pref.desk9)
    ? [...new Set(pref.desk9.filter((id) => Object.hasOwn(byId, id)))]
    : groups.flatMap(defaults)
  const visible = (group) => saved.filter((id) => group.items.includes(byId[id]))
  function save(group, next) {
    update({ desk9: groups.flatMap((g) => (g === group ? next : visible(g))) })
  }
  const group = panel?.items ? panel : null
  const chosen = group ? visible(group) : []
  const matches = (id) =>
    [byId[id].name, ...(byId[id].aliases || [])].some((n) =>
      n.toLowerCase().includes(query.trim().toLowerCase()),
    )
  function move(index, by) {
    const next = [...chosen]
    next.splice(index + by, 0, ...next.splice(index, 1))
    save(group, next)
  }
  return (
    <>
      <div className={home ? 'desk15' : 'd9 desk15-services'} aria-label="常用工具和本地应用" role="group">
        {(home ? [groups[1]] : groups).map((g) => {
          const ids = visible(g)
          return (
            <section
              className={'d9-group' + (home ? ' desk15-group' : '')}
              key={g.title}
              aria-label={g.title}
            >
              <strong>{g.title}</strong>
              <div className={'d9-links' + (ids.length > 4 ? ' d9-dense' : '')}>
                {ids.map((id) => (
                  <button
                    key={id}
                    className="d9-link"
                    aria-label={byId[id].name}
                    title={byId[id].name}
                    data-shortcut={id}
                    onClick={() => launch(byId[id])}
                  >
                    <Mark item={byId[id]} />
                    {id === 'ea' ? (
                      <span>
                        <span className="ea-legacy15">Origin / </span>EA app
                      </span>
                    ) : (
                      byId[id].name
                    )}
                  </button>
                ))}
                {!ids.length && (
                  <button
                    className="d9-add"
                    onClick={() => {
                      search('')
                      setPanel(g)
                    }}
                  >
                    <Plus size={16} />
                    添加快捷方式
                  </button>
                )}
              </div>
              <button
                className="d9-more"
                aria-label={'全部' + g.title}
                title={'全部' + g.title + '与排列'}
                onClick={() => {
                  search('')
                  setPanel(g)
                }}
              >
                全部 <ChevronRight size={13} />
              </button>
            </section>
          )
        })}
        {home && (
          <button
            className="tools16"
            aria-label="全部游戏工具"
            onClick={() => {
              search('')
              setPanel(groups[0])
            }}
          >
            <SlidersHorizontal size={16} />
            游戏工具
            <ChevronRight size={14} />
          </button>
        )}
      </div>
      {group && (
        <Modal title={group.title} wide="d9-panel" onClose={close}>
          <div className="d9-hint">
            <span>{group === groups[0] ? '固定在服务中心' : '同步到首页的本地应用'}</span>
            <button onClick={() => save(group, defaults(group))}>恢复默认</button>
          </div>
          <input
            className="desk15-query"
            type="search"
            value={query}
            placeholder={'搜索' + group.title}
            aria-label={'搜索' + group.title}
            onChange={(e) => search(e.target.value)}
          />
          {!group.items.some((i) => matches(i.id)) && (
            <p role="status" className="desk15-status">
              没有符合的项目
            </p>
          )}
          {[chosen, group.items.map((item) => item.id).filter((id) => !chosen.includes(id))].map(
            (list, i) =>
              list.some(matches) && (
                <section key={i} className="d9-list">
                  <h3>{i ? '更多' + group.title : '快捷栏显示'}</h3>
                  {list.map((id, index) => {
                    const item = byId[id]
                    if (!matches(id)) return null
                    return (
                      <div className="d9-row" key={id}>
                        <button className="d9-link" onClick={() => launch(item)}>
                          <Mark item={item} />
                          {item.name}
                        </button>
                        {!i && (
                          <>
                            <button
                              disabled={!index}
                              aria-label={'上移' + item.name}
                              onClick={() => move(index, -1)}
                            >
                              <ChevronUp size={17} />
                            </button>
                            <button
                              disabled={index === list.length - 1}
                              aria-label={'下移' + item.name}
                              onClick={() => move(index, 1)}
                            >
                              <ChevronDown size={17} />
                            </button>
                          </>
                        )}
                        <button
                          className={i ? 'd9-show' : 'd9-hide'}
                          aria-label={(i ? '显示' : '隐藏') + item.name}
                          onClick={() => save(group, i ? [...chosen, id] : chosen.filter((k) => k !== id))}
                        >
                          {i ? <Plus size={16} /> : <Minus size={16} />} {i ? '添加' : '隐藏'}
                        </button>
                      </div>
                    )
                  })}
                </section>
              ),
          )}
        </Modal>
      )}
      <DeskPanel panel={panel} close={close} />
    </>
  )
}

export function DeskPanel({ panel, close }) {
  return (
    <>
      <Utility9 item={panel} close={close} />
      {panel?.id === 'browser' && <AddressBar close={close} />}
      {panel?.id === 'network' && <CheckConnection15 close={close} />}
      {panel?.url && <Client15 key={panel.id} item={panel} close={close} mark={<Mark item={panel} />} />}
    </>
  )
}
