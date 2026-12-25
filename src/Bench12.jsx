import React, { useState, useRef, useEffect } from 'react'
import {
  ChevronRight,
  ChevronsLeftRight,
  ArrowUpRight,
  Maximize2,
  FileUp,
  Monitor,
  Settings2,
  Trash2,
  Info,
  Plus,
} from 'lucide-react'
import { useApp, Modal } from './base'

import { reference12, qualityImage } from './reference12'
import { parseTimeline13 } from './timeline13'
const pm = 'https://github.com/GameTechDev/PresentMon/blob/main/README-ConsoleApplication.md#csv-columns'
const pp = 'https://gamepp.com/features.html'

export function useSource12(path, version = 0) {
  const { token } = useApp()
  const [data, set] = useState(null)
  useEffect(() => {
    if (!path) return
    const ctl = new AbortController()
    set(null)
    const delay = setTimeout(
      () => {
        fetch('/api/' + path, { headers: { 'X-Player': token }, signal: ctl.signal })
          .then((r) => {
            if (!r.ok) throw new Error()
            return r.json()
          })
          .then((value) => {
            if (!ctl.signal.aborted) set({ path, value })
          })
          .catch(() => {
            if (!ctl.signal.aborted) set({ path, value: { unavailable: true } })
          })
      },
      path.startsWith('public-game') ? 300 : 0,
    )
    return () => {
      clearTimeout(delay)
      ctl.abort()
    }
  }, [path, token, version])
  return data?.path === path ? data.value : null
}
function Compare({ id, bench, pair, change, zoom }) {
  const [percent, set] = useState(48)
  const [target, focus] = useState(1)
  const swap = (i) => {
    const next = [...pair]
    if (next[1 - target] === i) next.reverse()
    else next[target] = i
    change(next)
  }
  const [l, r] = pair
  return (
    <>
      <div className="split12">
        <img src={qualityImage(id, r)} alt={bench.values[r][0] + '画质'} />
        <img
          src={qualityImage(id, l)}
          style={{ clipPath: 'inset(0 ' + (100 - percent) + '% 0 0)' }}
          alt={bench.values[l][0] + '画质'}
        />
        <div className="divider12" style={{ left: percent + '%' }}>
          <i>
            <ChevronsLeftRight size={19} />
          </i>
        </div>
        <input
          aria-label="拖动画质对比线"
          type="range"
          min="0"
          max="100"
          value={percent}
          onChange={(e) => set(+e.target.value)}
        />
        {pair.map((i, side) => (
          <button
            key={side}
            type="button"
            className={'edge12 edge' + side}
            aria-pressed={side === target}
            onClick={() => focus(side)}
          >
            {bench.values[i][0]} <span>{bench.values[i][1]} FPS</span>
          </button>
        ))}
        {zoom && (
          <button className="big12" aria-label="放大画质对比" onClick={zoom}>
            <Maximize2 size={16} />
          </button>
        )}
      </div>
      <div className="grade12" aria-label="选择对比画质">
        {bench.values.map(([q, fps], i) => (
          <button
            key={q}
            type="button"
            aria-label={q + '画质 ' + fps + ' FPS'}
            aria-pressed={pair.includes(i)}
            className={i === pair[target] ? 'target12' : ''}
            onClick={() => swap(i)}
          >
            <small>{q}</small>
            <b>{fps}</b>
          </button>
        ))}
      </div>
      <div className="compareHint12">
        <span>点选画质切换{target ? '右' : '左'}图</span>
        <a href={bench.url} target="_blank" rel="noreferrer">
          {bench.source}原文 <ArrowUpRight size={13} />
        </a>
      </div>
    </>
  )
}
const presetNames = ['低', '中', '高', '超高', '极高', '极致']
export function Import12({ g, save, close }) {
  const [file, show] = useState(null),
    [error, fail] = useState(''),
    [confirmed, confirm] = useState(false)
  const ticket = useRef(0)
  const [resolution, res] = useState('1080p'),
    [quality, preset] = useState(''),
    [scene, where] = useState('')
  async function take(f) {
    const current = ++ticket.current
    show(null)
    fail('')
    confirm(false)
    if (!f) return
    try {
      if (f.size > 32 * 1024 * 1024) throw new Error('单份 CSV 请控制在 32 MB 以内。')
      const raw = await f.text()
      if (current !== ticket.current) return
      const stats = parseTimeline13(raw)
      if (
        !stats.process ||
        /^(?:dwm|chrome|msedge|firefox|explorer|presentmon|presentbench|steamwebhelper)\.exe$/i.test(
          stats.process,
        )
      )
        throw new Error('这份记录来自 ' + stats.process + '，请选择实际游戏进程的逐帧文件。')
      show({ ...stats, recordedAt: f.lastModified })
    } catch (e) {
      fail(e.message)
    }
  }
  return (
    <Modal title={'导入帧率记录 · ' + g.name} wide="bring12" onClose={close}>
      <p>
        在 Windows 端用{' '}
        <a href={pm} target="_blank" rel="noreferrer">
          Intel PresentMon ↗
        </a>{' '}
        选择游戏进程，在同一场景分别录制各档画质。每份逐帧 CSV 至少 100 帧。
      </p>
      <label className="choose12">
        <FileUp size={21} />
        {file ? '重新选择文件' : '选择 PresentMon CSV'}
        <input type="file" accept=".csv" onChange={(e) => take(e.target.files[0])} />
      </label>
      {error && <p role="alert">{error}</p>}
      {file && (
        <>
          <h3>{file.process}</h3>
          <p>
            {file.frames} 帧 · {file.seconds.toFixed(1)} 秒 · 平均 {file.fps} FPS · 1% Low {file.low1} FPS
          </p>
          <div className="inputs12">
            <label>
              分辨率
              <select value={resolution} onChange={(e) => res(e.target.value)}>
                {['720p', '1080p', '1440p', '2160p'].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              游戏内画质
              <input
                value={quality}
                onChange={(e) => preset(e.target.value)}
                list="qualities12"
                placeholder="选择或输入"
                maxLength={12}
              />
            </label>
            <datalist id="qualities12">
              {(reference12[g.id]?.values.map((v) => v[0]) || presetNames).map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
            <label>
              测试场景
              <input
                value={scene}
                placeholder="地图或模式"
                onChange={(e) => where(e.target.value)}
                maxLength={30}
              />
            </label>
          </div>
          <label className="checkbox12">
            <input type="checkbox" checked={confirmed} onChange={(e) => confirm(e.target.checked)} />
            已核对游戏进程、分辨率、画质和测试场景
          </label>
        </>
      )}
      <p>文件在本地解析。汇总与曲线只保存在当前标签页，不参与机位排名。</p>
      <button
        disabled={!file || !confirmed || !quality.trim() || !scene.trim()}
        className="primary"
        onClick={() =>
          save({
            ...file,
            game: g.id,
            resolution,
            quality: quality.trim(),
            scene: scene.trim(),
            uid: crypto.randomUUID(),
          })
        }
      >
        保存到个人记录
      </button>
    </Modal>
  )
}
function RunTable({ items, remove }) {
  const { nav } = useApp()
  const [mode, filter] = useState('')
  const groups = [...new Set(items.map((x) => x.resolution))]
  const chosen = groups.includes(mode) ? mode : groups[0]
  const rows = items.filter((x) => x.resolution === chosen)
  return (
    <div className="runs12">
      <div className="runFilter12">
        {groups.map((x) => (
          <button aria-pressed={chosen === x} onClick={() => filter(x)} key={x}>
            {x}
          </button>
        ))}
      </div>
      <div className="frames12">
        <span>画质 / 场景</span>
        <span>平均 FPS</span>
        <span>1% Low</span>
        <span>时长</span>
      </div>
      {rows.map((x, i) => (
        <details key={x.uid || i}>
          <summary className="frames12">
            <span>
              {x.quality} · {x.scene}
            </span>
            <b>{x.fps}</b>
            <span>{x.low1}</span>
            <span>{Number(x.seconds.toFixed(1))} s</span>
          </summary>
          <div>
            {x.process} · {x.metric} · {x.frames} 帧 · 跳过 {x.skipped} 行 · 文件时间{' '}
            {new Date(x.recordedAt).toLocaleDateString('zh-CN')}
            {x.points?.length > 0 && <button onClick={() => nav('reports/' + x.uid)}>查看曲线</button>}
            {remove && (
              <button onClick={() => remove(x.uid)}>
                <Trash2 size={13} />
                移除
              </button>
            )}
          </div>
        </details>
      ))}
      <p>
        {remove ? '个人文件，未经机位核验。' : '机房导入，已匹配本机配置。'}PresentMon 逐帧采样。1% Low 按最慢
        1% 帧的平均间隔换算。请在相同场景和渲染设置下比较。
      </p>
    </div>
  )
}
function ReferenceLine({ b }) {
  return (
    <div className="refLine12">
      <span>
        公开实测 <time>{b.period}</time>
      </span>
      <b>{b.gpu} · 1080p</b> <span>{b.slug ? '场景帧率' : '平均帧率'} · FPS</span>
    </div>
  )
}
export function Bench12({ g }) {
  const id = g.id,
    bench = reference12[id]
  const { journal, open } = useApp()
  const personal = journal.all.filter((x) => !x.demo && x.game === id)
  const [view, show] = useState(''),
    [layout, dialog] = useState(''),
    [pair, change] = useState([0, (bench?.values.length || 1) - 1])
  const [refresh, reload] = useState(0)
  const [lastImport, selectImport] = useState('')
  const seat = useSource12('seat-config?game=' + id, refresh),
    pc = seat?.machine
  const config = pc
    ? [
        pc.cpu || '处理器未识别',
        pc.gpu !== pc.cpu && (pc.gpu || '显卡未识别'),
        pc.memoryGB && pc.memoryGB + ' GB',
        pc.platform,
      ]
        .filter(Boolean)
        .join('  ·  ')
    : seat
      ? '配置读取失败'
      : '正在读取配置'
  const local = seat?.records || []
  const tab =
    view || (local.length ? '机位实测' : personal.length ? '个人导入' : bench ? '公开对比' : '游戏画面')
  const close = () => dialog('')
  const scene = g.shots.length > 0 ? g.shots : [g.hero]
  const [current, choose] = useState(0)
  const comparison = { id, bench, pair, change }
  const tabs = [
    ...(local.length ? ['机位实测'] : []),
    ...(personal.length ? ['个人导入'] : []),
    bench ? '公开对比' : '游戏画面',
  ]
  return (
    <section id="metrics8" className="bench12">
      <div className="head12">
        <h2>画质与帧率</h2>
        <button onClick={() => dialog('spec')}>
          测试说明 <Info size={14} />
        </button>
      </div>
      <div className="machine12">
        <div className="device12">
          <Monitor size={16} />
          <button className="config12" title={config} onClick={() => dialog('spec')}>
            本机 · {config}
          </button>
          <ChevronRight size={14} />
        </div>
        <div className="seatLine12">
          {tabs.length > 1 ? (
            <div>
              {tabs.map((k) => (
                <button key={k} aria-pressed={tab === k} onClick={() => show(k)}>
                  {k}
                </button>
              ))}
            </div>
          ) : (
            <span>
              {!seat
                ? '正在匹配机位记录'
                : seat.unavailable
                  ? '无法读取机位记录'
                  : id === 'gta6'
                    ? '概念展示 · 暂无 PC 实测'
                    : '暂无本机实测'}
            </span>
          )}
          {id !== 'gta6' && (
            <button onClick={() => dialog('import')}>
              <Plus size={14} />
              导入实测
            </button>
          )}
        </div>
      </div>
      {tab === '公开对比' && bench && (
        <>
          <ReferenceLine b={bench} />
          <Compare {...comparison} zoom={() => dialog('compare')} />
        </>
      )}
      {tab === '游戏画面' && (
        <div className="realShot12">
          <button onClick={() => open('gallery', { id, slideSet: scene, index: current })}>
            <img src={scene[current]} alt={g.name + '游戏画面'} />
            <Maximize2 size={16} />
          </button>
          <div>
            {scene.map((url, i) => (
              <button
                aria-label={'实景图 ' + (i + 1)}
                key={url}
                onClick={() => choose(i)}
                aria-pressed={current === i}
              >
                <img alt="" src={url} />
              </button>
            ))}
          </div>
          <small>{id === 'gta6' ? '主机版宣传图' : '游戏截图 · 拍摄画质未标注'}</small>
        </div>
      )}
      {tab === '机位实测' && <RunTable items={local} />}
      {tab === '个人导入' && (
        <RunTable
          key={lastImport}
          items={personal}
          remove={(uid) => {
            const next = personal.filter((x) => x.uid !== uid)
            if (journal.drop(uid) && !next.length) show('')
          }}
        />
      )}
      {layout === 'import' && (
        <Import12
          g={g}
          close={close}
          save={(item) => {
            if (journal.add(item)) {
              selectImport(item.uid)
              close()
              show('个人导入')
            }
          }}
        />
      )}

      {layout === 'compare' && (
        <Modal title={g.name + ' · 画质对比'} wide="zoom12" onClose={close}>
          <ReferenceLine b={bench} />
          <Compare {...comparison} />
        </Modal>
      )}
      {layout === 'spec' && (
        <Modal title="机位与测试说明" wide="bring12" onClose={close}>
          <h3>本机配置</h3>
          <p>{config}</p>
          <p>
            {local.length
              ? '本机有 ' + local.length + ' 条由机房导入、配置匹配的采样。'
              : '暂无本机采样。机房可用 Windows 版 PresentMon 采集本机各档画质，再通过配套工具批量导入。'}
          </p>
          <div className="links12">
            <button
              onClick={() => {
                reload((x) => x + 1)
                show('')
                close()
              }}
            >
              重新检测
            </button>
            <button
              onClick={() => {
                close()
                open('plan', id)
              }}
            >
              <Settings2 size={15} />
              游戏设置
            </button>
            <button
              onClick={() => {
                close()
                open('hardware')
              }}
            >
              检测外设
            </button>
          </div>
          {bench && (
            <>
              <h3>公开画质对比</h3>
              <p>
                {bench.source} · {bench.period} · {bench.cpu} · {bench.gpu} · 1080p{' '}
                {bench.extra && ' · ' + bench.extra}
              </p>
              <p>
                {bench.slug
                  ? '帧数为原文标注的场景读数，不代表整局平均值。'
                  : '采用报道中的平均帧率和相应档位的配图。'}{' '}
                测试版本、硬件与本机可能不同，不能据此预测本机表现。
              </p>
              <div className="links12">
                <a href={bench.url} target="_blank" rel="noreferrer">
                  画质测试 ↗
                </a>
                {bench.specUrl && (
                  <a href={bench.specUrl} target="_blank" rel="noreferrer">
                    测试平台 ↗
                  </a>
                )}
              </div>
            </>
          )}
          <h3>采集与预测工具</h3>
          <p>本菜单支持 PresentMon 逐帧文件。游戏加加的预测需在其产品内查看。</p>
          <div className="links12">
            <a href={pm} target="_blank" rel="noreferrer">
              Intel PresentMon ↗
            </a>
            <a href={pp} target="_blank" rel="noreferrer">
              游戏加加 ↗
            </a>
          </div>
        </Modal>
      )}
    </section>
  )
}
