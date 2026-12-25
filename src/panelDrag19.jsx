import { useEffect, useRef, useState } from 'react'

// Store the usable travel fraction, not screen pixels. Resizing the scene, browser zoom and
// rotating a touch display then preserve the anchor without a stale ResizeObserver callback.
const home = { x: 1, y: 0.5 }
const clamp = (n) => Math.max(0, Math.min(1, n))
const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
function frame(bar) {
  const panel = bar.parentElement,
    scene = panel.parentElement
  const pad = parseFloat(getComputedStyle(panel).getPropertyValue('--dockPad'))
  return {
    w: scene.clientWidth - panel.offsetWidth - 2 * pad,
    h: scene.clientHeight - panel.offsetHeight - 2 * pad,
  }
}
function shift(start, delta, range) {
  return range <= 0 ? start : clamp(start + delta / range)
}
function snap(x, range) {
  if (range <= 0) return x
  const near = Math.min(36, range * 0.24)
  return x * range <= near ? 0 : (1 - x) * range <= near ? 1 : x
}
export function usePanelPosition19(open) {
  const [position, move] = useState(home)
  const [moving, setMoving] = useState(false)
  const drag = useRef(null)
  const reset = () => move(home)
  function cancel() {
    drag.current = null
    setMoving(false)
  }
  useEffect(() => {
    if (!open) cancel()
  }, [open])
  function down(e) {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button') || drag.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: position, ...frame(e.currentTarget) }
  }
  function slide(e, released = false) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y
    if (!d.started && Math.hypot(dx, dy) < 4) return
    d.started = true
    if (!released) setMoving(true)
    const x = shift(d.start.x, dx, d.w),
      y = shift(d.start.y, dy, d.h)
    move(released ? { x: snap(x, d.w), y: snap(y, d.h) } : { x, y })
  }
  function release(e) {
    if (drag.current?.id !== e.pointerId) return
    slide(e, true)
    cancel()
  }
  function keys(e) {
    if (e.target !== e.currentTarget || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === 'Home') {
      e.preventDefault()
      reset()
      return
    }
    if (!Object.hasOwn(arrows, e.key)) return
    e.preventDefault()
    const [dx, dy] = arrows[e.key]
    const { w, h } = frame(e.currentTarget)
    const step = e.shiftKey ? Math.max(w, h) : 24
    move((p) => ({ x: shift(p.x, dx * step, w), y: shift(p.y, dy * step, h) }))
  }
  return {
    style: { '--dockX': position.x, '--dockY': position.y },
    moved: position.x !== home.x || position.y !== home.y,
    moving,
    reset,
    handle: {
      tabIndex: 0,
      onPointerDown: down,
      onPointerMove: (e) => slide(e),
      onPointerUp: release,
      onLostPointerCapture: cancel,
      onPointerCancel: cancel,
      onKeyDown: keys,
      onDoubleClick: (e) => {
        if (!e.target.closest('button')) reset()
      },
      role: 'group',
      'aria-label': '拖动局内助手，可用方向键移动，按 Home 复位',
      title: '拖动标题栏，靠近边缘自动吸附，双击复位',
    },
  }
}
