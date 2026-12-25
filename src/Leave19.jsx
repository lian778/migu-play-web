import React, { useEffect, useState } from 'react'
import { Modal } from './base'

// Navigation within the demo used to unmount the session before its normal settlement.
export function Leave19({ end }) {
  const [asking, ask] = useState(false)
  useEffect(() => {
    const url = location.href,
      state = history.state
    function protect(event) {
      if (location.href === url) return
      event.stopImmediatePropagation()
      history.pushState(state, '', url)
      ask(true)
    }
    window.addEventListener('migu-leave19', protect)
    return () => window.removeEventListener('migu-leave19', protect)
  }, [])
  if (!asking) return null
  const stay = () => ask(false)
  return (
    <Modal wide="leave19" title="结束本局？" onClose={stay}>
      <p>结束后将生成本局报告，你也可以继续游戏。</p>
      <div className="row">
        <button className="glass" onClick={stay}>
          继续对局
        </button>
        <button className="whiteCta" onClick={() => end()}>
          结束并复盘
        </button>
      </div>
    </Modal>
  )
}
