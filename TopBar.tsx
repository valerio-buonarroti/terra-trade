import React, { useState } from 'react'
import { useGame } from './store'
import { fmtMoney } from './format'
import { Sparkline, Chip } from './ui'

export default function TopBar() {
  const g = useGame()
  const [speedOpen, setSpeedOpen] = useState(false)
  const c = g.company
  const w = g.world
  const flow = g.dash?.net_cashflow_day ?? 0
  const spark = g.dash?.sparkline || []
  const cell = 'flex flex-col justify-center px-3 border-r border-line/70 min-w-0'
  const lbl = 'text-[9px] uppercase tracking-wider text-slate-500 leading-none mb-0.5'

  return (
    <div className="absolute top-0 left-0 right-0 z-30 h-12 bg-panel/95 backdrop-blur border-b border-line flex items-stretch safe-t" style={{ height: 'calc(48px + env(safe-area-inset-top))' }}>
      <div className="w-16 shrink-0 flex items-center justify-center text-lg border-r border-line/70">🌍</div>
      <div className={cell}>
        <span className={lbl}>Cassa</span>
        <span className={`num text-sm font-semibold ${c?.cash < 0 ? 'text-down' : 'text-white'}`}>{fmtMoney(c?.cash)}</span>
      </div>
      <div className={`${cell} flex-row items-center gap-2`}>
        <div>
          <span className={lbl}>Flusso netto / giorno</span>
          <span className={`num text-sm font-semibold ${flow < 0 ? 'text-down' : 'text-up'}`}>{flow >= 0 ? '+' : ''}{fmtMoney(flow)}</span>
        </div>
        <Sparkline values={spark} />
      </div>
      <div className={cell}>
        <span className={lbl}>Debito / fido residuo</span>
        <span className="num text-sm"><span className={c?.debt > 0 ? 'text-warn' : 'text-slate-300'}>{fmtMoney(c?.debt)}</span><span className="text-slate-600"> / </span><span className="text-slate-300">{fmtMoney(c?.credit_left)}</span></span>
      </div>
      <button className={`${cell} items-start`} onClick={() => g.setUi((u: any) => ({ ...u, drawer: !u.drawer }))}>
        <span className={lbl}>Anomalie</span>
        <span className="text-sm flex items-center gap-1.5">
          <span>🔔</span>
          <span className={`num font-semibold ${g.dash?.anomalies > 0 ? 'text-warn' : 'text-slate-400'}`}>{g.dash?.anomalies ?? 0}</span>
        </span>
      </button>
      <div className="relative flex-1 flex justify-end">
        <button className="px-4 flex flex-col justify-center items-end" onClick={() => setSpeedOpen(!speedOpen)}>
          <span className={lbl}>Giorno {w?.game_day ?? '—'}</span>
          <span className="text-sm flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${w?.paused ? 'bg-down' : 'bg-up pulse'}`} />
            <span className="num text-slate-200">{w?.game_date ?? ''}</span>
            <span className="num text-slate-500">{w?.paused ? 'pausa' : `×${w?.speed ?? 1}`}</span>
          </span>
        </button>
        {speedOpen && (
          <div className="absolute right-2 top-full mt-1 bg-panel border border-line rounded-2xl p-3 shadow-xl flex gap-2 flex-wrap w-64" onClick={(e) => e.stopPropagation()}>
            <Chip small active={w?.paused} onClick={() => g.call('set_game_speed', { p_paused: true })}>⏸ Pausa</Chip>
            {[1, 2, 5, 10].map((s) => (
              <Chip small key={s} active={!w?.paused && Number(w?.speed) === s} onClick={() => g.call('set_game_speed', { p_speed: s, p_paused: false })}>×{s}</Chip>
            ))}
            <p className="text-[11px] text-slate-500 w-full">×1 = un giorno di gioco ogni ~{Math.round(g.ticksPerDay)} minuti reali.</p>
          </div>
        )}
      </div>
    </div>
  )
}
