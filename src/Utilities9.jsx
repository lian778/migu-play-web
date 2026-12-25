import React, { useState, useRef, useEffect } from 'react'
import { Modal } from './base'

function Conversion() {
  const [values, setValues] = useState(['800', '1.5', '1600'])
  const [source, sensitivity, goal] = values.map(Number)
  const result = (source * sensitivity) / goal
  return (
    <div className="extra9">
      <p>更换鼠标后，换算同一款游戏里的灵敏度。保持其他设置不变。</p>
      {['原鼠标 DPI', '原游戏灵敏度', '新鼠标 DPI'].map((label, i) => (
        <label key={label}>
          {label}
          <input
            type="number"
            min="0"
            step="any"
            value={values[i]}
            onChange={(e) => setValues(values.map((v, j) => (i === j ? e.target.value : v)))}
          />
        </label>
      ))}
      <output>
        {values.every((x) => Number(x) > 0) && result >= 0.0001 && Number.isFinite(result)
          ? '新灵敏度  ' + Number(result.toFixed(4))
          : '请填写有效的正数'}
      </output>
      <small>原 DPI × 原灵敏度 ÷ 新 DPI，需在游戏内手动调整。</small>
    </div>
  )
}

function FrameSample() {
  const [run, repeat] = useState(0)
  const [samples, report] = useState([])
  useEffect(() => {
    let start,
      frames = 0,
      request,
      values = []
    report([])
    function draw(t) {
      if (!start) start = t
      else frames++
      if (t - start > 1000) {
        values = []
        start = t
        frames = 0
        report([])
      }
      if (t - start >= 250) {
        values = [...values, Math.round((1000 * frames) / (t - start))]
        report(values)
        start = t
        frames = 0
      }
      if (values.length < 16) request = requestAnimationFrame(draw)
    }
    request = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(request)
  }, [run])
  return (
    <div className="extra9">
      <p>保持窗口在前台，连续采样约 4 秒。这里测量网页刷新帧率，游戏帧率需在客户端查看。</p>
      <output>
        {samples.length ? Math.round(samples.reduce((n, v) => v + n, 0) / samples.length) + ' FPS' : '采样中'}
      </output>
      <div className="chart8">
        {samples.map((n, i) => (
          <i key={i} style={{ width: '6%', height: (n / Math.max(...samples, 60)) * 100 + '%' }} />
        ))}
      </div>
      <small>
        {samples.length < 16
          ? '检测中 · ' + Math.round((100 * samples.length) / 16) + '%'
          : '采样完成 · 最低 ' + Math.min(...samples) + ' FPS · 最高 ' + Math.max(...samples) + ' FPS'}
      </small>
      <button className="d9-primary" onClick={() => repeat(run + 1)}>
        重新采样
      </button>
    </div>
  )
}

function Clip() {
  const [mode, change] = useState('idle'),
    [url, setUrl] = useState('')
  const alive = useRef(true),
    recorder = useRef(null),
    file = useRef(''),
    limit = useRef()
  function stop() {
    clearTimeout(limit.current)
    const rec = recorder.current
    if (rec && rec.state !== 'inactive') rec.stop()
    rec?.stream.getTracks().forEach((t) => t.stop())
  }
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      stop()
      if (file.current) URL.revokeObjectURL(file.current)
    }
  }, [])
  const available =
    navigator.mediaDevices?.getDisplayMedia && window.MediaRecorder?.isTypeSupported('video/webm')
  async function start() {
    change('choose')
    let stream
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30 } },
        audio: false,
      })
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const rec = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 4000000 })
      recorder.current = rec
      const parts = []
      stream.getVideoTracks()[0].onended = stop
      rec.ondataavailable = (evt) => {
        if (evt.data.size) parts.push(evt.data)
      }
      rec.onerror = () => {
        stop()
        if (alive.current) change('failed')
      }
      rec.onstop = () => {
        clearTimeout(limit.current)
        stream.getTracks().forEach((t) => t.stop())
        if (!alive.current) return
        if (!parts.length) return change('failed')
        file.current = URL.createObjectURL(new Blob(parts, { type: 'video/webm' }))
        setUrl(file.current)
        change('done')
      }
      rec.start(1000)
      change('active')
      limit.current = setTimeout(stop, 180000)
    } catch {
      stream?.getTracks().forEach((t) => t.stop())
      if (alive.current) change('failed')
    }
  }
  return (
    <div className="extra9">
      <p>
        请只选游戏窗口，避开聊天和账号信息。最长录制 3
        分钟，无音频。视频仅在本机暂存，关掉弹窗会停止录制并丢弃未下载的片段。
      </p>
      {!available ? (
        <small>当前浏览器不支持窗口录制。可使用桌面版 Chrome 或 Edge。</small>
      ) : url ? (
        <>
          <video controls playsInline src={url} />
          <a className="d9-primary" href={url} download="游戏片段.webm">
            保存 WebM 视频
          </a>
        </>
      ) : mode === 'active' ? (
        <button className="d9-primary" onClick={stop}>
          正在录制 · 停止并预览
        </button>
      ) : (
        <>
          {mode === 'failed' && <small>未录到画面。请确认浏览器有录屏权限并选择窗口。</small>}
          <button className="d9-primary" disabled={mode === 'choose'} onClick={start}>
            {mode === 'choose' ? '请选择窗口' : '选择窗口并开始录制'}
          </button>
        </>
      )}
    </div>
  )
}

export function Utility9({ item, close }) {
  const Tool = { frames: FrameSample, convert: Conversion, clip: Clip }[item?.id]
  return Tool ? (
    <Modal title={item.name} wide="d9-panel" onClose={close}>
      <Tool />
    </Modal>
  ) : null
}
