import React from 'react'
import { useGame } from './store'

const ICONS: Record<string, React.ReactNode> = {
  facilities: <path d="M3 21V9l6 4V9l6 4V5h6v16H3Z" />,
  market: <path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-6" />,
  logistics: <path d="M2 7h11v9H2zM13 10h5l3 3v3h-8M6 19a1.5 1.5 0 1 0 0-.01M17 19a1.5 1.5 0 1 0 0-.01" />,
  finance: <path d="M12 3v18M16.5 7.5C15.5 6 13.5 5.5 12 5.5c-2 0-3.5 1-3.5 2.5s1.5 2.2 3.5 2.8 3.5 1.3 3.5 2.8-1.5 2.5-3.5 2.5c-1.7 0-3.7-.6-4.7-2.1" />,
  rd: <path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 15h9" />,
  world: <path d="M12 3a9 9 0 1 0 .01 0M3 12h18M12 3c-3.5 3.5-3.5 14.5 0 18M12 3c3.5 3.5 3.5 14.5 0 18" />,
}
const ITEMS: [string, string][] = [
  ['facilities', 'Impianti'], ['market', 'Mercato'], ['logistics', 'Logistica'],
  ['finance', 'Finanza'], ['rd', 'R&D'], ['world', 'Mondo'],
]

export default function Dock() {
  const g = useGame()
  return (
    <div className="absolute left-0 z-30 w-16 bg-panel/95 backdrop-blur border-r border-line flex flex-col items-center py-2 gap-1"
      style={{ top: 'calc(48px + env(safe-area-inset-top))', bottom: 0 }}>
      {ITEMS.map(([id, label]) => {
        const on = g.ui.panel === id
        return (
          <button key={id} onClick={() => g.openPanel(id)} aria-label={label}
            className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center gap-0.5 ${on ? 'bg-accent/15 text-accent' : 'text-slate-400 active:bg-line'}`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[id]}</svg>
            <span className="text-[9px] leading-none">{label}</span>
          </button>
        )
      })}
      <div className="flex-1" />
      <button onClick={g.signOut} className="w-14 h-11 text-[9px] text-slate-600">Esci</button>
    </div>
  )
}
