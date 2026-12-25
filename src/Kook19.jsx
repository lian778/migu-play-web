import React, { useState } from 'react'
import { AudioLines, Headphones, HeadphoneOff, Mic, MicOff, PhoneOff, Volume2, VolumeX } from 'lucide-react'
import { Avatar, useApp } from './base'

// Visual demo only. Room membership, speaking and mute indicators stay inside one game session.
const room19 = {
  lol: { title: '峡谷五排', roles: ['下路', '打野', '辅助'] },
  val: { title: '战术五排', roles: ['决斗', '先锋', '控场'] },
}
const team19 = [
  { name: '月见', avatar: 6 },
  { name: '阿树', avatar: 9 },
  { name: '白桃', avatar: 3 },
]
const initial = { joined: false, muted: true, deaf: false, blocked: [] }
export function useKook19() {
  const [room, update] = useState(initial)
  const change = (patch) => update((prev) => ({ ...prev, ...patch }))
  return { room, change, toggleMic: () => change({ muted: !room.muted }), leave: () => update(initial) }
}
function Waves19() {
  return (
    <span className="signal19" aria-label="正在发言">
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}
export function KookCompact19({ session, open }) {
  const { room, toggleMic } = session
  return (
    <div className="miniVoice19">
      <button onClick={open} aria-label="返回 KOOK 语音房">
        <Headphones size={15} />
        KOOK · {team19.length + 1} 人{room.deaf && <HeadphoneOff size={14} />}
      </button>
      <button
        className={room.muted ? 'muted' : ''}
        aria-label={room.muted ? '模拟开麦' : '模拟闭麦'}
        title={room.muted ? '模拟开麦' : '模拟闭麦'}
        onClick={toggleMic}
      >
        {room.muted ? <MicOff size={16} /> : <Mic size={16} />}
      </button>
    </div>
  )
}
export function Kook19({ id, session }) {
  const { data } = useApp()
  const { room, change, toggleMic, leave } = session
  const { joined, muted, deaf, blocked } = room
  const { title, roles } = room19[id]
  const togglePlayer = (i) =>
    change({ blocked: blocked.includes(i) ? blocked.filter((j) => j !== i) : [...blocked, i] })
  return (
    <section className="kook19" aria-label="KOOK 语音演示">
      <div className="kookCover19">
        <svg viewBox="0 0 198 110" aria-hidden="true">
          {Array.from({ length: 17 }, (_, i) => (
            <path
              d={
                'M-4 ' +
                (40 + i * 5) +
                ' C72 ' +
                (120 - i * 3) +
                ' 75 ' +
                (-60 + i * 8) +
                ' 144 ' +
                (49 + i * 2) +
                ' S237 ' +
                (24 - 2 * i) +
                ' 260 37'
              }
              key={i}
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              opacity={0.95 - i * 0.038}
            />
          ))}
        </svg>
        <div className="kookWord19">
          <Headphones size={17} strokeWidth={2.7} />
          <b>KOOK</b>
          <span>语音演示</span>
        </div>
        <strong>
          {title} <small>· 本店</small>
        </strong>
        <div className="kookStatus19" role="status">
          {joined ? '已加入' : '语音房'} <span /> {team19.length + Number(joined)} / 5 人
        </div>
      </div>
      <div className="kookParty19">
        {joined && (
          <div className="kookGuest19 self19">
            <Avatar player={data.me} size={34} />
            <b>{data.me.name}</b>
            <small>我</small>
            <span className="kookState19">{muted ? '已闭麦' : '已开麦'}</span>
          </div>
        )}
        {team19.map((guest, i) => {
          const quiet = blocked.includes(i)
          const speaking = i === 0 && !quiet && !deaf
          const label = quiet ? '取消静音' : '静音'
          return (
            <div key={guest.name} className={'kookGuest19 ' + (speaking ? 'speaker19' : '')}>
              <Avatar player={guest} size={34} />
              <b>{guest.name}</b>
              <small>{roles[i]}</small>
              {speaking && <Waves19 />}
              {joined ? (
                <button
                  type="button"
                  title={label + ' ' + guest.name}
                  aria-label={label + ' ' + guest.name}
                  disabled={deaf}
                  onClick={() => togglePlayer(i)}
                >
                  {quiet || deaf ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
              ) : (
                i !== 0 && <MicOff size={15} />
              )}
            </div>
          )
        })}
      </div>
      {joined ? (
        <div className="kookActions19">
          <button onClick={toggleMic}>
            {muted ? <MicOff size={16} /> : <Mic size={16} />}
            {muted ? '开麦' : '闭麦'}
          </button>
          <button onClick={() => change({ deaf: !deaf })}>
            {deaf ? <HeadphoneOff size={16} /> : <Headphones size={16} />}
            {deaf ? '恢复声音' : '全员静音'}
          </button>
          <button className="leaveRoom19" aria-label="退出语音房" onClick={leave}>
            <PhoneOff size={16} />
            退出
          </button>
        </div>
      ) : (
        <button className="enterRoom19" onClick={() => change({ joined: true })}>
          <AudioLines size={18} />
          静音加入
        </button>
      )}
      <p className="notePlay18">仅演示语音操作，不连接真实房间或使用麦克风。</p>
    </section>
  )
}
