import { Desktop17 } from './MyPC'
import { MyHub17 } from './Mine17'
import React, { useState } from 'react'

import { avatars } from './data'
import { useApp, Modal, ActionRow, Toggle } from './base'
import { Check } from 'lucide-react'
const colors = {
  blue: ['海蓝', '#459dff'],
  lime: ['极光绿', '#c2fa61'],
  cyan: ['冰川蓝', '#56dafe'],
  pink: ['霓虹粉', '#ff80c4'],
  silver: ['月光银', '#d8e4f9'],
}
export function Space() {
  const { page } = useApp()
  if (page === 'space/desktop') return <Desktop17 />
  return (
    <MyHub17>
      <Preferences />
    </MyHub17>
  )
}
function Preferences() {
  const { pref, update, automatic } = useApp()
  return (
    <div className="pref16">
      <details className="panel panel16">
        <summary>菜单与个性化</summary>
        <div className="form">
          <ActionRow title="自动预览游戏视频" text="首页与游戏推荐默认静音播放">
            <Toggle label="自动预览游戏视频" value={automatic} set={(autoplay) => update({ autoplay })} />
          </ActionRow>
          <ActionRow title="显示示例队伍" text="关闭后只显示玩家创建的队伍">
            <Toggle label="显示示例队伍" value={pref.showDemo} set={(showDemo) => update({ showDemo })} />
          </ActionRow>
          <ActionRow title="首页只看图标" text="隐藏游戏轮播和发现内容">
            <Toggle
              label="只看游戏图标"
              value={!!pref.quickOnly}
              set={(quickOnly) => update({ quickOnly })}
            />
          </ActionRow>
          <label>
            找队时的语音偏好
            <select value={pref.voice} onChange={(e) => update({ voice: e.target.value })}>
              <option>不限</option>
              <option>不开麦</option>
              <option>要开麦</option>
            </select>
          </label>
          <label>
            进来先看
            <select value={pref.startup} onChange={(e) => update({ startup: e.target.value })}>
              <option value="home">首页</option>
              <option value="space">我的</option>
              <option value="library">游戏库</option>
              <option value="lobby">同店大厅</option>
            </select>
          </label>
          <div>
            <b>强调色</b>
            <div className="row theme">
              {Object.entries(colors).map(([k, [name, color]]) => (
                <button
                  key={k}
                  title={name}
                  aria-label={name}
                  style={{ background: color }}
                  onClick={() => update({ theme: k })}
                >
                  {pref.theme === k ? <Check size={17} /> : null}
                </button>
              ))}
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
export function Profile() {
  const { data, update, act, close, busy, toast } = useApp()
  const [name, set] = useState(data.me.name),
    [ava, a] = useState(data.me.avatar)
  return (
    <Modal title="玩家设置">
      <div className="form">
        <label>
          玩家昵称
          <input value={name} maxLength={12} onChange={(e) => set(e.target.value)} />
        </label>
        <div className="avatargrid">
          {avatars.map((v, i) => (
            <button
              key={i}
              aria-label={'头像 ' + (i + 1)}
              className={ava === i ? 'chosen' : ''}
              onClick={() => a(i)}
            >
              <img src={v} alt="" />
            </button>
          ))}
        </div>
        <div className="actions">
          <button
            disabled={busy || !name.trim()}
            className="primary"
            onClick={async () => {
              if (await act({ type: 'profile', name, avatar: ava })) {
                update({ profile: { name, avatar: ava } })
                close()
                toast('玩家资料已保存')
              }
            }}
          >
            保存资料
          </button>
        </div>
        <small>
          本机体验版 · 搜索在本机匹配。头像基于 Lisa Wischofsky 的{' '}
          <a href="https://www.dicebear.com/styles/adventurer/" target="_blank" rel="noreferrer">
            Adventurer
          </a>
          （CC BY 4.0），
          <a href="/art/credits.md" target="_blank" rel="noreferrer">
            游戏素材来源
          </a>
          。
        </small>
      </div>
    </Modal>
  )
}
