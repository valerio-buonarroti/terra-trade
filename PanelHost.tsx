import React, { useRef } from 'react'
import { useGame } from './store'
import FacilitiesPanel from './FacilitiesPanel'
import MarketPanel from './MarketPanel'
import LogisticsPanel from './LogisticsPanel'
import FinancePanel from './FinancePanel'
import RDPanel from './RDPanel'
import WorldPanel from './WorldPanel'

const TITLES: Record<string, string> = {
  facilities: 'Impianti', market: 'Mercato & Contratti', logistics: 'Logistica & Magazzini',
  finance: 'Finanza & M&A', rd: 'Ricerca & Sviluppo', world: 'Mondo & News',
}

// Pannello slide-over: copre al massimo ~42% dello schermo, si chiude con uno swipe verso sinistra
export default function PanelHost() {
  const g = useGame()
  const open = !!g.ui.panel
  const start = useRef<{ x: number; y: number } | null>(null)
  const onStart = (e: React.TouchEvent) => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }
  const onEnd = (e: React.TouchEvent) => {
    if (!start.current) return
    const dx = e.changedTouches[0].clientX - start.current.x
    const dy = e.changedTouches[0].clientY - start.current.y
    start.current = null
    if (dx < -70 && Math.abs(dx) > Math.abs(dy) * 1.5) g.closePanel()
  }
  const p = g.ui.panel
  return (
    <div className="absolute z-20 bg-panel border-r border-line shadow-2xl flex flex-col transition-transform duration-200"
      style={{ left: 64, top: 'calc(48px + env(safe-area-inset-top))', bottom: 0, width: 'clamp(420px, 42vw, 560px)',
               transform: open ? 'translateX(0)' : 'translateX(-110%)', pointerEvents: open ? 'auto' : 'none' }}
      onTouchStart={onStart} onTouchEnd={onEnd}>
      <div className="h-12 shrink-0 px-4 flex items-center justify-between border-b border-line">
        <h2 className="font-semibold text-white">{p ? TITLES[p] : ''}</h2>
        <button className="w-11 h-11 -mr-3 text-slate-400 text-xl" onClick={g.closePanel} aria-label="Chiudi">✕</button>
      </div>
      <div className="flex-1 scroll-y p-3 safe-b">
        {p === 'facilities' && <FacilitiesPanel />}
        {p === 'market' && <MarketPanel />}
        {p === 'logistics' && <LogisticsPanel />}
        {p === 'finance' && <FinancePanel />}
        {p === 'rd' && <RDPanel />}
        {p === 'world' && <WorldPanel />}
      </div>
    </div>
  )
}
