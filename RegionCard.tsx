import React from 'react'
import { useGame } from './store'
import { fmtMoney, fmtNum, fmtPct } from './format'
import { Btn } from './ui'

export default function RegionCard() {
  const g = useGame()
  const r = g.ui.region != null ? g.stat?.regionById?.[g.ui.region] : null
  if (!r) return null
  const deps = (g.stat.depositsByRegion[r.id] || []).filter((d: any) => !['LIMESTONE', 'INDUSTRIAL_SAND', 'INDUSTRIAL_WATER'].includes(d.resource_id))
  const mine = g.own.facilities.filter((f: any) => f.region_id === r.id).length
  const el = g.priceRow(r.id, 'ELECTRICITY')
  const kv = (k: string, v: any, warn?: boolean) => (
    <div className="flex justify-between py-1 border-b border-line/40 text-[13px]"><span className="text-slate-400">{k}</span><span className={`num ${warn ? 'text-warn' : 'text-slate-100'}`}>{v}</span></div>
  )
  return (
    <div className="absolute z-20 right-3 bg-panel/95 backdrop-blur border border-line rounded-2xl shadow-2xl p-4 w-[330px] scroll-y"
      style={{ bottom: 70, maxHeight: '62vh' }}>
      <div className="flex items-start justify-between mb-2">
        <div><h3 className="text-white font-semibold leading-tight">{r.name}</h3><p className="text-xs text-slate-500">{r.country} · {r.continent}</p></div>
        <button className="w-9 h-9 -mt-1 -mr-2 text-slate-400" onClick={() => g.selectRegion(null)}>✕</button>
      </div>
      {kv('Popolazione', fmtNum(r.population / 1e6) + ' M')}
      {kv('PIL pro capite', fmtMoney(r.gdp_per_capita, 0))}
      {kv('Imposta societa\' / IVA', `${fmtPct(r.corporate_tax, 0)} / ${fmtPct(r.vat, 0)}`)}
      {kv('Dazi extra-blocco', fmtPct(r.import_tariff, 1))}
      {kv('Tasso banca centrale', fmtPct(r.interest_rate, 2))}
      {kv('Stabilita\' politica', fmtPct(r.political_stability, 0), r.political_stability < 0.5)}
      {kv('Rete elettrica', fmtPct(r.grid_stability, 0), r.grid_stability < 0.7)}
      {kv('Elettricita\'', el ? `${fmtMoney(el.price)}/MWh` : '—')}
      {kv('Porto (t/g · congestione)', r.port_capacity_t_day > 0 ? `${fmtNum(r.port_capacity_t_day)} · ${fmtPct(r.port_congestion, 0)}` : 'nessuno', r.port_congestion >= 1)}
      {kv('E-commerce', r.ecommerce_ready ? 'disponibile' : 'non disponibile')}
      {kv('I tuoi impianti qui', mine)}
      {deps.length > 0 && (
        <div className="mt-2">
          <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">Giacimenti e colture</p>
          <div className="flex flex-wrap gap-1.5">
            {deps.slice(0, 12).map((d: any) => (
              <span key={d.resource_id} className="text-[11px] px-2 py-1 rounded-full bg-panel2 border border-line text-slate-300">
                {g.resName(d.resource_id)} <span className="num text-slate-500">{fmtNum(d.max_extraction_per_day)}/g</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="flex gap-2 mt-3">
        <Btn kind="primary" small full onClick={() => g.setUi((u: any) => ({ ...u, panel: 'facilities', buildTab: 'build', buildRegion: r.id }))}>Costruisci qui</Btn>
        <Btn small full onClick={() => g.setUi((u: any) => ({ ...u, panel: 'market', marketRegion: r.id }))}>Mercato qui</Btn>
      </div>
    </div>
  )
}
