import React, { useState } from 'react'

export const Num = ({ children, className = '' }: any) => <span className={`num ${className}`}>{children}</span>

export const Chip = ({ active, onClick, children, small }: any) => (
  <button onClick={onClick}
    className={`${small ? 'min-h-[36px] px-3 text-xs' : 'min-h-[44px] px-4 text-sm'} rounded-full border whitespace-nowrap transition-colors ${
      active ? 'bg-accent text-black border-accent font-semibold' : 'bg-panel2 border-line text-slate-300 active:bg-line'}`}>
    {children}
  </button>
)

export const Btn = ({ onClick, children, kind = 'default', disabled, full, small }: any) => {
  const colors: Record<string, string> = {
    default: 'bg-panel2 border-line text-slate-100 active:bg-line',
    primary: 'bg-accent border-accent text-black font-semibold active:opacity-80',
    danger: 'bg-down/15 border-down/50 text-down active:bg-down/30',
    good: 'bg-up/15 border-up/50 text-up active:bg-up/30',
  }
  return (
    <button disabled={disabled} onClick={onClick}
      className={`${small ? 'min-h-[40px] px-3 text-sm' : 'min-h-[44px] px-4'} rounded-xl border ${colors[kind]} ${full ? 'w-full' : ''} ${disabled ? 'opacity-40' : ''}`}>
      {children}
    </button>
  )
}

export const Dot = ({ s }: { s: 'ok' | 'warn' | 'bad' | 'off' }) => {
  const c = s === 'ok' ? 'bg-up' : s === 'warn' ? 'bg-warn' : s === 'bad' ? 'bg-down' : 'bg-slate-600'
  return <span className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${c}`} />
}

export const Bar = ({ v, color = '#4cc9f0', h = 6 }: { v: number; color?: string; h?: number }) => (
  <div className="w-full rounded-full bg-line overflow-hidden" style={{ height: h }}>
    <div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(1, v || 0)) * 100}%`, background: color }} />
  </div>
)

export const Section = ({ title, right, children }: any) => (
  <div className="mb-4">
    <div className="flex items-center justify-between px-1 mb-2">
      <h3 className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">{title}</h3>
      {right}
    </div>
    {children}
  </div>
)

export const Empty = ({ children }: any) => <div className="text-center text-slate-500 text-sm py-8 px-4">{children}</div>

export const Field = ({ label, children }: any) => (
  <label className="block mb-3">
    <span className="block text-[11px] uppercase tracking-wider text-slate-500 mb-1 px-1">{label}</span>
    {children}
  </label>
)

export const ChipRow = ({ children }: any) => <div className="flex gap-2 overflow-x-auto scroll-y pb-1" style={{ overflowY: 'hidden' }}>{children}</div>

// Riga ad alta densita' espandibile al tocco (Progressive Disclosure)
export function Row({ head, children, defaultOpen = false }: any) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border border-line rounded-xl bg-panel2/60 mb-2 overflow-hidden">
      <button className="w-full min-h-[52px] text-left px-3 py-2 flex items-center gap-2" onClick={() => setOpen(!open)}>
        <div className="flex-1 min-w-0">{head}</div>
        <span className={`text-slate-500 text-xs transition-transform ${open ? 'rotate-90' : ''}`}>▶</span>
      </button>
      {open && <div className="px-3 pb-3 pt-1 border-t border-line/60">{children}</div>}
    </div>
  )
}

export function Tabs({ tabs, value, onChange }: { tabs: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-1 p-1 bg-bg rounded-xl mb-3">
      {tabs.map(([id, label]) => (
        <button key={id} onClick={() => onChange(id)}
          className={`flex-1 min-h-[40px] rounded-lg text-sm ${value === id ? 'bg-panel2 text-white font-semibold' : 'text-slate-400'}`}>{label}</button>
      ))}
    </div>
  )
}

// Slider con preset rapidi (es. -5%, Mercato, +5%, Copri Fabbisogno, Max)
export function SmartSlider({ min, max, step, value, onChange, presets, format }: any) {
  return (
    <div>
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] text-slate-500 num">{format ? format(min) : min}</span>
        <span className="text-base text-white num font-semibold">{format ? format(value) : value}</span>
        <span className="text-[11px] text-slate-500 num">{format ? format(max) : max}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <div className="flex gap-2 flex-wrap">
        {(presets || []).map((p: any) => (
          <Chip key={p.label} small active={Math.abs(value - p.value) < (step || 1) / 2} onClick={() => onChange(p.value)}>{p.label}</Chip>
        ))}
      </div>
    </div>
  )
}

export function Sparkline({ values, w = 64, h = 20, up }: { values: number[]; w?: number; h?: number; up?: boolean }) {
  const v = (values || []).filter((x) => Number.isFinite(x))
  if (v.length < 2) return <svg width={w} height={h} />
  const mn = Math.min(...v), mx = Math.max(...v)
  const rng = mx - mn || 1
  const pts = v.map((y, i) => `${((i / (v.length - 1)) * (w - 2) + 1).toFixed(1)},${(h - 2 - ((y - mn) / rng) * (h - 4)).toFixed(1)}`).join(' ')
  const rising = up === undefined ? v[v.length - 1] >= v[0] : up
  return (
    <svg width={w} height={h} className="shrink-0">
      <polyline points={pts} fill="none" stroke={rising ? '#2ec4b6' : '#ef476f'} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export function Select({ value, onChange, children }: any) {
  return <select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>{children}</select>
}
