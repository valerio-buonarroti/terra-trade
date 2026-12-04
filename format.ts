export function fmtMoney(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—'
  const v = Number(n)
  const a = Math.abs(v)
  const s = v < 0 ? '-' : ''
  if (a >= 1e12) return `${s}$${(a / 1e12).toFixed(digits)}T`
  if (a >= 1e9) return `${s}$${(a / 1e9).toFixed(digits)}B`
  if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(digits)}M`
  if (a >= 1e4) return `${s}$${(a / 1e3).toFixed(digits)}k`
  if (a >= 100) return `${s}$${a.toFixed(0)}`
  if (a >= 1) return `${s}$${a.toFixed(2)}`
  return `${s}$${a.toFixed(4)}`
}

export function fmtNum(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—'
  const v = Number(n)
  const a = Math.abs(v)
  if (a >= 1e9) return `${(v / 1e9).toFixed(digits)}B`
  if (a >= 1e6) return `${(v / 1e6).toFixed(digits)}M`
  if (a >= 1e4) return `${(v / 1e3).toFixed(digits)}k`
  if (a >= 100) return v.toFixed(0)
  if (a >= 1) return v.toFixed(Math.min(digits, 2))
  if (a === 0) return '0'
  return v.toFixed(3)
}

export function fmtPct(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—'
  return `${(Number(n) * 100).toFixed(digits)}%`
}

export function fmtDelta(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—'
  const v = Number(n) * 100
  return `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`
}

export const FAMILIES: { id: string; label: string }[] = [
  { id: 'energy', label: 'Energia' },
  { id: 'minerals', label: 'Minerali' },
  { id: 'agri_chem', label: 'Agri & Chimica' },
  { id: 'semi', label: 'Semilavorati' },
  { id: 'components', label: 'Componenti' },
  { id: 'consumer', label: 'Consumo' },
  { id: 'services', label: 'Servizi' },
]

export const STATUS_LABEL: Record<string, string> = {
  active: 'Attivo',
  paused: 'In pausa',
  no_input: 'Mancano input',
  no_power: 'Senza energia',
  no_workers: 'Senza personale',
  maintenance: 'In manutenzione',
  decommissioned: 'Dismesso',
}

export const MODE_LABEL: Record<string, string> = { sea: 'Mare', rail: 'Treno', road: 'Gomma', air: 'Aereo' }
export const MODE_COLOR: Record<string, string> = { sea: '#4cc9f0', rail: '#ffd166', road: '#a78bfa', air: '#ef476f' }
