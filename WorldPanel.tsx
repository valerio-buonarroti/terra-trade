import React, { useState } from 'react'
import { useGame } from './store'
import { fmtMoney, fmtPct } from './format'
import { Chip, ChipRow, Empty, Row, Section, Tabs } from './ui'

export default function WorldPanel() {
  const g = useGame()
  const [tab, setTab] = useState('news')
  const [sort, setSort] = useState('gdp_per_capita')
  if (!g.stat) return <Empty>Caricamento…</Empty>
  const w = g.world
  const regions = [...g.stat.regions].sort((a: any, b: any) => (sort === 'political_stability' || sort === 'gdp_per_capita' ? b[sort] - a[sort] : a[sort] - b[sort]))
  return (
    <>
      <div className="grid grid-cols-3 gap-2 mb-3">
        {[['Giorno', w?.game_day], ['Inflazione', fmtPct(w?.global_inflation, 1)], ['Crescita', fmtPct(w?.global_growth, 1)]].map(([k, v]) => (
          <div key={k as string} className="rounded-xl bg-panel2 border border-line p-2 text-center"><div className="text-[10px] uppercase tracking-wider text-slate-500">{k}</div><div className="num text-white">{v}</div></div>))}
      </div>
      <Tabs tabs={[['news', 'Notizie'], ['rank', 'Classifica'], ['regions', 'Stati']]} value={tab} onChange={setTab} />
      {tab === 'news' && (g.shared.news.length === 0 ? <Empty>Nessuna notizia.</Empty> : g.shared.news.map((n: any) => (
        <Row key={n.id} head={<div><div className="text-sm text-white">{n.headline}</div><div className="text-[11px] text-slate-500">giorno {n.game_day}{n.region_id ? ` · ${g.rname(n.region_id)}` : ''}</div></div>}>
          <p className="text-sm text-slate-300">{n.body}</p>
        </Row>)))}
      {tab === 'rank' && (g.shared.directory || []).filter((c: any) => !c.bankrupt).slice(0, 30).map((c: any, i: number) => (
        <div key={c.id} className={`flex items-center gap-2 py-2.5 border-b border-line/40 ${c.id === g.company?.id ? 'bg-accent/10 -mx-2 px-2 rounded-lg' : ''}`}>
          <span className="num text-xs text-slate-500 w-6">{i + 1}</span>
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />
          <span className="flex-1 text-sm truncate">{c.name}{c.is_ai ? '' : ' 👤'}</span>
          <span className="num text-sm text-slate-200">{fmtMoney(c.net_worth)}</span>
        </div>))}
      {tab === 'regions' && (
        <>
          <ChipRow>{[['gdp_per_capita', 'PIL'], ['corporate_tax', 'Tasse'], ['interest_rate', 'Tassi'], ['import_tariff', 'Dazi'], ['political_stability', 'Stabilita\'']].map(([k, l]) => <Chip small key={k} active={sort === k} onClick={() => setSort(k)}>{l}</Chip>)}</ChipRow>
          <div className="mt-3">
            {regions.map((r: any) => (
              <button key={r.id} className="w-full text-left flex items-center gap-2 py-2.5 border-b border-line/40 active:bg-line/40" onClick={() => { g.selectRegion(r.id); g.closePanel() }}>
                <span className="flex-1 text-sm truncate">{r.name}</span>
                <span className="num text-[11px] text-slate-400 w-14 text-right">{fmtMoney(r.gdp_per_capita, 0)}</span>
                <span className="num text-[11px] text-slate-400 w-10 text-right">{fmtPct(r.corporate_tax, 0)}</span>
                <span className="num text-[11px] text-slate-400 w-12 text-right">{fmtPct(r.interest_rate, 1)}</span>
                <span className="num text-[11px] w-10 text-right" style={{ color: r.political_stability < 0.5 ? '#ef476f' : '#94a3b8' }}>{fmtPct(r.political_stability, 0)}</span>
              </button>))}
            <p className="text-[10px] text-slate-600 mt-2">Colonne: PIL pro capite · imposta societa' · tasso banca centrale · stabilita' politica.</p>
          </div>
        </>
      )}
      <Section title="Legenda mappa"><p className="text-xs text-slate-500">Cambia layer dalla pillola in basso: sedi, rotte attive, congestione dei porti, costo dell'energia, prezzi di una risorsa.</p></Section>
    </>
  )
}
