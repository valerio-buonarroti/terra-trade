import React, { useEffect, useMemo, useState } from 'react'
import { useGame } from './store'
import { STATUS_LABEL, fmtMoney, fmtNum, fmtPct } from './format'
import { Bar, Btn, Chip, ChipRow, Dot, Empty, Field, Row, Section, Select, Tabs } from './ui'

const dotOf = (s: string): 'ok' | 'warn' | 'bad' | 'off' =>
  s === 'active' ? 'ok' : s === 'paused' ? 'off' : s === 'maintenance' ? 'warn' : 'bad'

function RecipeLine({ recipe }: { recipe: any }) {
  const g = useGame()
  if (!recipe) return null
  const fmt = (arr: any[]) => arr.map((x: any) => `${fmtNum(x.qty_per_day)} ${g.resName(x.resource_id)}`).join(' · ')
  return (
    <div className="text-xs text-slate-400 leading-relaxed mb-2">
      <div><span className="text-slate-500">Input/giorno:</span> {recipe.inputs.length ? fmt(recipe.inputs) : 'nessuno'}</div>
      <div><span className="text-slate-500">Output/giorno:</span> {fmt(recipe.outputs)}</div>
    </div>
  )
}

function MyFacilities() {
  const g = useGame()
  const list = [...g.own.facilities].sort((a: any, b: any) => (dotOf(a.status) === 'bad' ? -1 : 0) - (dotOf(b.status) === 'bad' ? -1 : 0))
  if (!list.length) return <Empty>Non hai ancora impianti. Apri la scheda <b>Costruisci</b> o tocca una regione sulla mappa.</Empty>
  return (
    <>
      {list.map((f: any) => {
        const ft = g.stat.ftypeById[f.facility_type_id]
        const rc = f.recipe_id ? g.stat.recipeById[f.recipe_id] : null
        const alts = (g.stat.recipesByType[f.facility_type_id] || []).filter((r: any) => r.id !== f.recipe_id)
        return (
          <Row key={f.id} head={
            <div>
              <div className="flex items-center gap-2"><Dot s={dotOf(f.status)} /><span className="text-sm text-white truncate flex-1">{f.name}</span><span className="num text-xs text-slate-400">L{f.level}</span></div>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="flex-1"><Bar v={f.utilization} color={dotOf(f.status) === 'ok' ? '#2ec4b6' : '#64748b'} /></div>
                <span className="num text-[11px] text-slate-400 w-10 text-right">{fmtPct(f.utilization, 0)}</span>
                <span className="num text-[11px] w-12 text-right" style={{ color: f.condition < 0.4 ? '#ef476f' : '#94a3b8' }}>⚙ {fmtPct(f.condition, 0)}</span>
              </div>
            </div>}>
            <p className="text-xs text-slate-500 mb-1">{ft?.name} · {STATUS_LABEL[f.status] || f.status} · personale {fmtPct(f.staffing_ratio, 0)}</p>
            <RecipeLine recipe={rc} />
            <Field label="Utilizzo obiettivo">
              <ChipRow>{[0, 0.25, 0.5, 0.75, 1].map((v) => (
                <Chip small key={v} active={Math.abs(f.target_utilization - v) < 0.01} onClick={() => g.call('set_facility_params', { p_id: f.id, p_util: v })}>{v * 100}%</Chip>))}</ChipRow>
            </Field>
            <Field label="Budget manutenzione">
              <ChipRow>{[0.5, 1, 1.5].map((v) => (
                <Chip small key={v} active={Math.abs(f.maintenance_budget_pct - v) < 0.01} onClick={() => g.call('set_facility_params', { p_id: f.id, p_maint: v })}>{v * 100}%</Chip>))}</ChipRow>
            </Field>
            <div className="flex gap-2 flex-wrap mb-2">
              <Btn small onClick={() => g.call('set_facility_params', { p_id: f.id, p_paused: f.status !== 'paused' })}>{f.status === 'paused' ? '▶ Riprendi' : '⏸ Pausa'}</Btn>
              <Btn small kind="danger" onClick={() => { if (window.confirm(`Vendere "${f.name}"?`)) g.call('sell_facility', { p_id: f.id }, 'Impianto venduto') }}>Vendi</Btn>
            </div>
            {alts.length > 0 && <ConvertBox f={f} alts={alts} />}
          </Row>
        )
      })}
    </>
  )
}

function ConvertBox({ f, alts }: any) {
  const g = useGame()
  const [rid, setRid] = useState('')
  return (
    <div className="mt-1 p-2 rounded-xl bg-bg/60 border border-line/60">
      <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">Riconverti (10% del costo)</p>
      <Select value={rid} onChange={setRid}>
        <option value="">Scegli una nuova ricetta…</option>
        {alts.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
      </Select>
      <div className="mt-2"><Btn small disabled={!rid} onClick={() => g.call('convert_facility', { p_id: f.id, p_recipe: rid }, 'Impianto riconvertito')}>Riconverti</Btn></div>
    </div>
  )
}

function Sites() {
  const g = useGame()
  if (!g.own.sites.length) return <Empty>Nessun cantiere in corso.</Empty>
  return (
    <>
      {g.own.sites.map((s: any) => {
        const mats = g.own.materials.filter((m: any) => m.site_id === s.id)
        const prog = s.work_units_required ? s.work_units_done / s.work_units_required : 0
        const d = g.world?.game_day || 0
        return (
          <Row key={s.id} head={
            <div>
              <div className="flex items-center gap-2"><Dot s={s.status === 'building' ? 'ok' : 'warn'} /><span className="text-sm text-white truncate flex-1">{s.name}</span><span className="num text-xs text-slate-400">L{s.level}</span></div>
              <div className="flex items-center gap-2 mt-1.5"><div className="flex-1"><Bar v={prog} color="#ffd166" /></div><span className="num text-[11px] text-slate-400">{fmtPct(prog, 0)}</span></div>
            </div>}>
            <p className="text-xs text-slate-400 mb-2">
              {s.status === 'building' ? 'In costruzione' : 'In attesa di materiali'}{s.turnkey ? ' · chiavi in mano' : ''} · fine prevista giorno {s.eta_day} ({Math.max(0, s.eta_day - d)} gg)
            </p>
            {mats.map((m: any) => (
              <div key={m.resource_id} className="flex items-center gap-2 py-1 text-xs">
                <span className="flex-1 text-slate-300">{g.resName(m.resource_id)}</span>
                <span className="num text-slate-400">{fmtNum(m.qty_delivered)} / {fmtNum(m.qty_required)}</span>
              </div>
            ))}
            <div className="flex gap-2 mt-2 flex-wrap">
              {s.status === 'waiting_materials' && <Btn small kind="primary" onClick={() => g.call('buy_site_materials', { p_site: s.id }, 'Ordini di acquisto creati')}>Compra materiali mancanti</Btn>}
              <Btn small kind="danger" onClick={() => { if (window.confirm('Annullare il cantiere? Rimborso 50%.')) g.call('cancel_construction', { p_site: s.id }, 'Cantiere annullato') }}>Annulla</Btn>
            </div>
          </Row>
        )
      })}
    </>
  )
}

function Build() {
  const g = useGame()
  const st = g.stat
  const [rid, setRid] = useState<number>(g.ui.buildRegion ?? g.company?.hq_region_id ?? st.regions[0].id)
  const [ftId, setFtId] = useState<string>('')
  const [recId, setRecId] = useState<string>('')
  const [level, setLevel] = useState(1)
  const [turnkey, setTurnkey] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (g.ui.buildRegion != null) setRid(g.ui.buildRegion) }, [g.ui.buildRegion])

  const region = st.regionById[rid]
  const ft = ftId ? st.ftypeById[ftId] : null
  const recipes = ftId ? st.recipesByType[ftId] || [] : []
  const rc = recId ? st.recipeById[recId] : null
  const groups = useMemo(() => {
    const m: Record<string, any[]> = {}
    st.ftypes.forEach((t: any) => { (m[t.category] ||= []).push(t) })
    return m
  }, [st])

  const issues: string[] = []
  let money = 0, mats = 0
  if (ft && region) {
    if (region.grid_stability < ft.min_grid) issues.push(`Rete elettrica troppo instabile (min ${fmtPct(ft.min_grid, 0)})`)
    if (region.telecom_level < ft.min_telecom) issues.push('Telecomunicazioni insufficienti')
    if (ft.requires_port && !(region.port_capacity_t_day > 0)) issues.push('Serve un porto')
    if (ft.requires_rail && !(region.rail_capacity_t_day > 0)) issues.push('Serve una ferrovia merci')
    if (ft.retail_kind === 'ecommerce' && !region.ecommerce_ready) issues.push('E-commerce non disponibile in questa regione')
    if (ft.retail_kind == null && !rc) issues.push('Scegli una ricetta')
    if (rc?.required_tech && !g.own.research.some((r: any) => r.project_id === rc.required_tech && r.status === 'completed')) issues.push(`Richiede la ricerca ${rc.required_tech} (pannello R&D)`)
    if (rc?.requires_deposit) {
      const out = rc.outputs.find((o: any) => o.is_primary)
      const dep = (st.depositsByRegion[rid] || []).find((d: any) => d.resource_id === out?.resource_id)
      if (!dep) issues.push(`Nessun giacimento di ${g.resName(out?.resource_id)} qui`)
      else if (out.qty_per_day * level > dep.max_extraction_per_day) issues.push(`Oltre la capacita' estrattiva (${fmtNum(dep.max_extraction_per_day)}/g)`)
    }
    money = ft.build_cost * level * (1 - region.subsidy_rate)
    mats = ft.materials.reduce((s: number, m: any) => s + m.qty * level * g.price(rid, m.resource_id), 0)
  }
  const total = turnkey ? (money + mats) * 1.15 : money
  const canBuy = ft && issues.length === 0 && g.company && g.company.cash + g.company.credit_left >= total

  const go = async () => {
    setBusy(true)
    const r = await g.call('build_facility', { p_region: region.code, p_type: ftId, p_recipe: ft.retail_kind ? null : recId, p_level: level, p_turnkey: turnkey }, 'Cantiere avviato')
    setBusy(false)
    if (!r.error) g.setUi((u: any) => ({ ...u, buildTab: 'sites' }))
  }

  return (
    <>
      <Field label="Regione">
        <Select value={rid} onChange={(v: string) => setRid(Number(v))}>
          {st.regions.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </Select>
      </Field>
      <Field label="Tipo di impianto">
        <Select value={ftId} onChange={(v: string) => { setFtId(v); setRecId(''); }}>
          <option value="">Scegli…</option>
          {Object.entries(groups).map(([cat, arr]: any) => (
            <optgroup key={cat} label={cat}>{arr.map((t: any) => <option key={t.id} value={t.id}>{t.name} — {fmtMoney(t.build_cost, 0)}</option>)}</optgroup>
          ))}
        </Select>
      </Field>
      {ft && !ft.retail_kind && (
        <Field label="Ricetta di produzione">
          <Select value={recId} onChange={setRecId}>
            <option value="">Scegli…</option>
            {recipes.map((r: any) => <option key={r.id} value={r.id}>{r.name}{r.required_tech ? ' 🔒' : ''}</option>)}
          </Select>
        </Field>
      )}
      {rc && <RecipeLine recipe={rc} />}
      {ft && (
        <>
          <Section title="Livello (capacita' ×)"><ChipRow>{[1, 2, 3, 5, 10, 20].map((l) => <Chip small key={l} active={level === l} onClick={() => setLevel(l)}>×{l}</Chip>)}</ChipRow></Section>
          <Section title="Costruzione">
            <div className="flex gap-2">
              <Chip small active={turnkey} onClick={() => setTurnkey(true)}>Chiavi in mano (+15%)</Chip>
              <Chip small active={!turnkey} onClick={() => setTurnkey(false)}>Materiali miei</Chip>
            </div>
          </Section>
          <div className="rounded-xl border border-line bg-bg/60 p-3 text-sm mb-3">
            <div className="flex justify-between"><span className="text-slate-400">Lavori e permessi</span><span className="num">{fmtMoney(money)}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Materiali (a prezzi locali)</span><span className="num">{fmtMoney(mats)}</span></div>
            <div className="flex justify-between font-semibold mt-1 pt-1 border-t border-line"><span>{turnkey ? 'Totale chiavi in mano' : 'Da pagare ora'}</span><span className="num text-white">{fmtMoney(total)}</span></div>
            <p className="text-[11px] text-slate-500 mt-1">Durata {ft.build_days} giorni · {turnkey ? 'materiali forniti dall\'impresa edile' : 'devi procurare i materiali (cemento, acciaio, macchinari…)'}.</p>
            {!turnkey && <ul className="text-xs text-slate-400 mt-2 list-disc pl-4">{ft.materials.map((m: any) => <li key={m.resource_id}>{fmtNum(m.qty * level)} {g.resName(m.resource_id)}</li>)}</ul>}
          </div>
          {issues.map((t) => <p key={t} className="text-xs text-down mb-1">⚠ {t}</p>)}
          {g.company && g.company.cash + g.company.credit_left < total && <p className="text-xs text-down mb-1">⚠ Fondi insufficienti</p>}
          <Btn kind="primary" full disabled={!canBuy || busy} onClick={go}>Avvia cantiere</Btn>
        </>
      )}
    </>
  )
}

export default function FacilitiesPanel() {
  const g = useGame()
  const tab = g.ui.buildTab || 'mine'
  const setTab = (t: string) => g.setUi((u: any) => ({ ...u, buildTab: t }))
  if (!g.stat) return <Empty>Caricamento…</Empty>
  return (
    <>
      <Tabs tabs={[['mine', `Miei (${g.own.facilities.length})`], ['sites', `Cantieri (${g.own.sites.length})`], ['build', 'Costruisci']]} value={tab} onChange={setTab} />
      {tab === 'mine' && <MyFacilities />}
      {tab === 'sites' && <Sites />}
      {tab === 'build' && <Build />}
    </>
  )
}
