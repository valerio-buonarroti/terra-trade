import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { fetchAll, useGame } from './store'
import { FAMILIES, fmtDelta, fmtMoney, fmtNum } from './format'
import { Btn, Chip, ChipRow, Dot, Empty, Field, Row, Section, Select, SmartSlider, Sparkline, Tabs } from './ui'

function OrderForm({ rid, res }: { rid: number; res: string }) {
  const g = useGame()
  const rs = g.stat.resById[res]
  const region = g.stat.regionById[rid]
  const p = g.price(rid, res)
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [qty, setQty] = useState(0)
  const [off, setOff] = useState(0)
  const [book, setBook] = useState<any[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.from('v_order_book').select('*').eq('region_id', rid).eq('resource_id', res).then(({ data }) => setBook(data || []))
  }, [rid, res, g.world?.game_day])

  const limit = off === 0 ? null : p * (1 + off / 100)
  const refPrice = limit ?? p
  const free = g.invFree(rid, res)
  const power = Math.max(0, (g.company?.cash || 0) + (g.company?.credit_left || 0))
  const maxBuy = refPrice > 0 ? Math.min(1e7, Math.floor((power / refPrice) * 100) / 100) : 0
  const max = side === 'sell' ? free : maxBuy

  // fabbisogno a 10 giorni degli impianti propri in questa regione, al netto di scorte e merci in viaggio
  const need = useMemo(() => {
    let use = 0
    g.own.facilities.forEach((f: any) => {
      if (f.region_id !== rid || f.status === 'paused' || !f.recipe_id) return
      const r = g.stat.recipeById[f.recipe_id]
      const i = r?.inputs.find((x: any) => x.resource_id === res)
      if (i) use += i.qty_per_day * f.level * f.target_utilization
    })
    const inbound = g.own.shipments.filter((s: any) => s.to_region_id === rid && s.resource_id === res && (s.status === 'in_transit' || s.status === 'delayed'))
      .reduce((a: number, s: any) => a + Number(s.quantity), 0)
    return Math.max(0, use * 10 - g.invQty(rid, res) - inbound)
  }, [g.own.facilities, g.own.shipments, g.own.inventories, rid, res])

  const q = Math.min(qty, max)
  const presets: any[] = [{ label: '25%', value: max * 0.25 }, { label: '50%', value: max * 0.5 }, { label: 'Max', value: max }]
  if (side === 'buy' && need > 0) presets.unshift({ label: 'Copri fabbisogno', value: Math.min(need, max) })
  const bids = book.filter((b) => b.side === 'buy').sort((a, b) => (b.limit_price ?? 1e18) - (a.limit_price ?? 1e18)).slice(0, 3)
  const asks = book.filter((b) => b.side === 'sell').sort((a, b) => (a.limit_price ?? 0) - (b.limit_price ?? 0)).slice(0, 3)

  const send = async () => {
    setBusy(true)
    const r = await g.call('place_order', { p_region: region.code, p_resource: res, p_side: side, p_qty: Number(q.toFixed(4)), p_limit: limit, p_days: 7 },
      side === 'buy' ? 'Ordine di acquisto inviato' : 'Ordine di vendita inviato')
    setBusy(false)
    if (!r.error) { setQty(0); g.refreshPrices() }
  }
  const doImport = async () => {
    setBusy(true)
    const r = await g.call('import_goods', { p_region: region.code, p_resource: res, p_qty: Number(q.toFixed(4)), p_max_price: limit }, undefined)
    setBusy(false)
    if (!r.error) g.notify(`Importati ${fmtNum(r.data)} ${rs.unit} (arrivo via spedizione)`, 'ok')
  }

  if (rs.phys_category === 'electric') return <p className="text-xs text-slate-400">L'elettricita' non si negozia: si compra e si vende solo tramite la rete locale (centrali e impianti nella stessa regione).</p>

  return (
    <div>
      <div className="flex gap-2 mb-2">
        <Chip small active={side === 'buy'} onClick={() => { setSide('buy'); setQty(0) }}>Compra</Chip>
        <Chip small active={side === 'sell'} onClick={() => { setSide('sell'); setQty(0) }}>Vendi</Chip>
        <span className="flex-1" />
        <span className="text-[11px] text-slate-500 self-center">Scorta libera <span className="num text-slate-300">{fmtNum(free)}</span></span>
      </div>
      <p className="text-[11px] uppercase tracking-wider text-slate-500 px-1">Prezzo limite</p>
      <SmartSlider min={-20} max={20} step={1} value={off} onChange={setOff}
        format={(v: number) => (v === 0 ? 'Mercato' : `${v > 0 ? '+' : ''}${v}% · ${fmtMoney(p * (1 + v / 100))}`)}
        presets={[{ label: '−5%', value: -5 }, { label: 'Mercato', value: 0 }, { label: '+5%', value: 5 }]} />
      <p className="text-[11px] uppercase tracking-wider text-slate-500 px-1 mt-2">Quantita' ({rs.unit})</p>
      {max > 0 ? (
        <SmartSlider min={0} max={max} step={Math.max(max / 200, 0.0001)} value={q} onChange={setQty} format={(v: number) => fmtNum(v, 2)} presets={presets} />
      ) : <p className="text-xs text-warn py-2">{side === 'sell' ? 'Non hai scorte libere di questa risorsa.' : 'Fondi insufficienti.'}</p>}
      <input type="number" inputMode="decimal" className="mt-1" placeholder="Quantita' esatta" value={q ? Number(q.toFixed(4)) : ''} onChange={(e) => setQty(Number(e.target.value) || 0)} />
      <div className="flex justify-between text-sm my-2 px-1"><span className="text-slate-400">Controvalore stimato</span><span className="num text-white">{fmtMoney(q * refPrice)}</span></div>
      <div className="flex gap-2 flex-wrap">
        <Btn kind={side === 'buy' ? 'good' : 'danger'} disabled={busy || q <= 0} onClick={send}>{side === 'buy' ? 'Invia acquisto' : 'Invia vendita'}</Btn>
        {side === 'buy' && !rs.is_service && <Btn disabled={busy || q <= 0} onClick={doImport}>🌐 Importa dal mondo</Btn>}
      </div>
      {(bids.length > 0 || asks.length > 0) && (
        <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
          <div><p className="text-slate-500 mb-1">Domanda (bid)</p>{bids.map((b, i) => <div key={i} className="flex justify-between num text-up"><span>{b.limit_price ? fmtMoney(b.limit_price) : 'mkt'}</span><span>{fmtNum(b.total_qty)}</span></div>)}</div>
          <div><p className="text-slate-500 mb-1">Offerta (ask)</p>{asks.map((b, i) => <div key={i} className="flex justify-between num text-down"><span>{b.limit_price ? fmtMoney(b.limit_price) : 'mkt'}</span><span>{fmtNum(b.total_qty)}</span></div>)}</div>
        </div>
      )}
    </div>
  )
}

function Prices() {
  const g = useGame()
  const [fam, setFam] = useState('all')
  const [rid, setRid] = useState<number>(g.ui.marketRegion ?? g.company?.hq_region_id ?? g.stat.regions[0].id)
  const [hist, setHist] = useState<Record<string, number[]>>({})
  useEffect(() => { if (g.ui.marketRegion != null) setRid(g.ui.marketRegion) }, [g.ui.marketRegion])

  useEffect(() => {
    const d = g.world?.game_day || 0
    fetchAll('price_history', 'resource_id,game_day,price', (q) => q.eq('region_id', rid).gte('game_day', Math.max(0, d - 14)).order('resource_id').order('game_day'))
      .then((rows) => {
        const m: Record<string, number[]> = {}
        rows.forEach((r: any) => { (m[r.resource_id] ||= []).push(Number(r.price)) })
        setHist(m)
      }).catch(() => {})
  }, [rid, g.world?.game_day])

  const list = g.stat.resources.filter((r: any) => fam === 'all' || r.family === fam)
  return (
    <>
      <Field label="Regione del mercato">
        <Select value={rid} onChange={(v: string) => setRid(Number(v))}>{g.stat.regions.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
      </Field>
      <ChipRow>
        <Chip small active={fam === 'all'} onClick={() => setFam('all')}>Tutti</Chip>
        {FAMILIES.map((f) => <Chip small key={f.id} active={fam === f.id} onClick={() => setFam(f.id)}>{f.label}</Chip>)}
      </ChipRow>
      <div className="mt-3">
        {list.map((r: any) => {
          const pr = g.priceRow(rid, r.id)
          const p = Number(pr?.price ?? r.base_price)
          const prev = Number(pr?.prev_price || p)
          const ratio = p / (r.base_price || 1)
          const stock = g.invQty(rid, r.id)
          const inv = g.own.inventories.find((x: any) => x.region_id === rid && x.resource_id === r.id)
          const margin = inv && inv.avg_cost > 0 ? p / inv.avg_cost - 1 : null
          const delta = prev ? p / prev - 1 : 0
          return (
            <Row key={r.id} head={
              <div className="flex items-center gap-2">
                <Dot s={ratio <= 1.1 ? 'ok' : ratio <= 1.4 ? 'warn' : 'bad'} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white truncate">{r.name}</div>
                  <div className="text-[11px] text-slate-500 num">{stock > 0 ? `scorta ${fmtNum(stock)} ${r.unit}` : r.unit}{margin !== null ? ` · margine ${fmtDelta(margin)}` : ''}</div>
                </div>
                <Sparkline values={hist[r.id] || []} />
                <div className="text-right w-20 shrink-0">
                  <div className="num text-sm text-white">{fmtMoney(p)}</div>
                  <div className={`num text-[11px] ${delta >= 0 ? 'text-up' : 'text-down'}`}>{fmtDelta(delta)}</div>
                </div>
              </div>}>
              <OrderForm rid={rid} res={r.id} />
            </Row>
          )
        })}
      </div>
    </>
  )
}

function Orders() {
  const g = useGame()
  if (!g.own.orders.length) return <Empty>Nessun ordine aperto.</Empty>
  return (
    <>
      {g.own.orders.map((o: any) => (
        <Row key={o.id} head={
          <div className="flex items-center gap-2">
            <Dot s={o.side === 'buy' ? 'ok' : 'warn'} />
            <span className="flex-1 text-sm truncate">{o.side === 'buy' ? 'Acquisto' : 'Vendita'} · {g.resName(o.resource_id)} · {g.rname(o.region_id)}</span>
            <span className="num text-xs text-slate-400">{fmtNum(o.remaining)}</span>
          </div>}>
          <p className="text-xs text-slate-400 mb-2">Prezzo limite: {o.limit_price ? fmtMoney(o.limit_price) : 'a mercato'} · stato {o.status}</p>
          <Btn small kind="danger" onClick={() => g.call('cancel_order', { p_id: o.id }, 'Ordine annullato')}>Annulla ordine</Btn>
        </Row>
      ))}
    </>
  )
}

function NewContract() {
  const g = useGame()
  const hq = g.company?.hq_region_id ?? g.stat.regions[0].id
  const [kind, setKind] = useState('supply')
  const [res, setRes] = useState('STEEL')
  const [cargo, setCargo] = useState('STEEL')
  const [asBuyer, setAsBuyer] = useState(true)
  const [qty, setQty] = useState(100)
  const [period, setPeriod] = useState(7)
  const [duration, setDuration] = useState(90)
  const [from, setFrom] = useState<number>(hq)
  const [to, setTo] = useState<number>(hq)
  const [mode, setMode] = useState('')
  const [price, setPrice] = useState(0)
  const [indexed, setIndexed] = useState(false)
  const [markup, setMarkup] = useState(0)
  const [penalty, setPenalty] = useState(5)
  const [cp, setCp] = useState('')
  const svc = kind === 'transport' ? ({ '': 'TRANSPORT_SEA', sea: 'TRANSPORT_SEA', rail: 'TRANSPORT_RAIL', road: 'TRANSPORT_ROAD', air: 'TRANSPORT_AIR' } as any)[mode] : res
  const ref = g.price(from, kind === 'transport' ? cargo : res)
  const dir = (g.shared.directory || []).filter((c: any) => c.id !== g.company?.id && !c.bankrupt)

  const submit = async () => {
    const r = await g.call('propose_contract', {
      p_kind: kind, p_resource: kind === 'transport' ? svc : res, p_qty: qty, p_period_days: period,
      p_price_type: indexed ? 'indexed' : 'fixed', p_price: indexed ? 0 : price, p_markup: indexed ? markup : 0,
      p_from: g.rcode(from), p_to: g.rcode(kind === 'supply' || kind === 'transport' ? to : from), p_mode: mode || null, p_duration_days: duration,
      p_penalty: penalty / 100, p_as_buyer: asBuyer, p_counterparty: cp || null, p_cargo: kind === 'transport' ? cargo : null, p_auto_renew: false,
    }, cp ? 'Proposta inviata' : 'Offerta pubblicata: le IA risponderanno al prossimo giorno di gioco')
    void r
  }
  const resOptions = g.stat.resources.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)
  return (
    <div>
      <ChipRow>{[['supply', 'Fornitura'], ['transport', 'Trasporto'], ['storage', 'Stoccaggio'], ['service', 'Servizio']].map(([k, l]) => <Chip small key={k} active={kind === k} onClick={() => { setKind(k); if (k === 'storage') setRes('STORAGE_SILO'); else if (String(res).startsWith('STORAGE_')) setRes('STEEL') }}>{l}</Chip>)}</ChipRow>
      <div className="flex gap-2 my-2"><Chip small active={asBuyer} onClick={() => setAsBuyer(true)}>Io compro</Chip><Chip small active={!asBuyer} onClick={() => setAsBuyer(false)}>Io vendo</Chip></div>
      {kind === 'transport'
        ? <><Field label="Merce da trasportare"><Select value={cargo} onChange={setCargo}>{resOptions}</Select></Field>
            <Field label="Modalita'"><Select value={mode} onChange={setMode}><option value="">Migliore</option><option value="sea">Mare</option><option value="rail">Treno</option><option value="road">Gomma</option><option value="air">Aereo</option></Select></Field></>
        : <Field label={kind === 'storage' ? 'Classe di stoccaggio' : 'Risorsa'}><Select value={res} onChange={setRes}>{kind === 'storage' ? ['STORAGE_SILO', 'STORAGE_TANK', 'STORAGE_COLD', 'STORAGE_CONTAINER'].map((x) => <option key={x} value={x}>{g.resName(x)}</option>) : resOptions}</Select></Field>}
      <Field label={kind === 'transport' ? 'Da' : 'Regione di consegna / origine'}><Select value={from} onChange={(v: string) => setFrom(Number(v))}>{g.stat.regions.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>
      {(kind === 'supply' || kind === 'transport') && <Field label="A (destinazione)"><Select value={to} onChange={(v: string) => setTo(Number(v))}>{g.stat.regions.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></Field>}
      <Field label={kind === 'storage' ? 'm³ per periodo' : 'Quantita\' per periodo'}><input type="number" inputMode="decimal" value={qty} onChange={(e) => setQty(Number(e.target.value))} /></Field>
      <Section title="Periodicita' (giorni)"><ChipRow>{[1, 7, 14, 30].map((d) => <Chip small key={d} active={period === d} onClick={() => setPeriod(d)}>{d}</Chip>)}</ChipRow></Section>
      <Section title="Durata (giorni)"><ChipRow>{[30, 90, 180, 365].map((d) => <Chip small key={d} active={duration === d} onClick={() => setDuration(d)}>{d}</Chip>)}</ChipRow></Section>
      <div className="flex gap-2 mb-2"><Chip small active={!indexed} onClick={() => setIndexed(false)}>Prezzo fisso</Chip><Chip small active={indexed} onClick={() => setIndexed(true)}>Indicizzato al mercato</Chip></div>
      {indexed
        ? <SmartSlider min={-15} max={15} step={1} value={markup} onChange={setMarkup} format={(v: number) => `${v > 0 ? '+' : ''}${v}% sul mercato`} presets={[{ label: '−5%', value: -5 }, { label: 'Mercato', value: 0 }, { label: '+5%', value: 5 }]} />
        : <>
            <Field label={kind === 'transport' ? 'Prezzo per unita\' di merce' : 'Prezzo unitario (USD)'}><input type="number" inputMode="decimal" value={price || ''} onChange={(e) => setPrice(Number(e.target.value))} /></Field>
            {kind !== 'transport' && <ChipRow>{[-5, 0, 5].map((x) => <Chip small key={x} onClick={() => setPrice(Number((ref * (1 + x / 100)).toPrecision(5)))}>{x === 0 ? 'Mercato' : `${x > 0 ? '+' : ''}${x}%`}</Chip>)}</ChipRow>}
          </>}
      <Section title="Penale per ritardo/mancata consegna"><ChipRow>{[0, 5, 10, 20].map((x) => <Chip small key={x} active={penalty === x} onClick={() => setPenalty(x)}>{x}%</Chip>)}</ChipRow></Section>
      <Field label="Controparte"><Select value={cp} onChange={setCp}><option value="">Offerta aperta (IA o giocatori)</option>{dir.map((c: any) => <option key={c.id} value={c.id}>{c.name}{c.is_ai ? ' (IA)' : ''}</option>)}</Select></Field>
      <Btn kind="primary" full disabled={qty <= 0 || (!indexed && price <= 0)} onClick={submit}>Pubblica contratto</Btn>
    </div>
  )
}

function Contracts() {
  const g = useGame()
  const me = g.company?.id
  const d = g.world?.game_day || 0
  return (
    <>
      <Row head={<span className="text-sm text-accent">+ Nuovo contratto</span>}><NewContract /></Row>
      {g.own.contracts.length === 0 ? <Empty>Nessun contratto. Le offerte aperte di altri compaiono qui.</Empty> : g.own.contracts.map((c: any) => {
        const mine = c.seller_company_id === me || c.buyer_company_id === me || c.proposed_by === me
        const canAccept = (c.status === 'open_offer' || c.status === 'proposed') && c.proposed_by !== me
        return (
          <Row key={c.id} head={
            <div className="flex items-center gap-2">
              <Dot s={c.status === 'active' ? 'ok' : 'warn'} />
              <span className="flex-1 text-sm truncate">#{c.id} · {c.kind} · {g.resName(c.kind === 'transport' ? c.cargo_resource_id : c.resource_id)}</span>
              <span className="num text-xs text-slate-400">{fmtNum(c.quantity_per_period)}/{c.period_days}g</span>
            </div>}>
            <p className="text-xs text-slate-400 mb-1">
              {c.status} · {c.price_type === 'fixed' ? fmtMoney(c.price) : `mercato ${c.index_markup_pct >= 0 ? '+' : ''}${c.index_markup_pct}%`} · penale {Math.round(c.penalty_pct * 100)}% ·
              {' '}{g.rname(c.from_region_id)}{c.to_region_id && c.to_region_id !== c.from_region_id ? ` → ${g.rname(c.to_region_id)}` : ''} · scade giorno {c.end_day} ({c.end_day - d} gg)
            </p>
            <p className="text-xs text-slate-500 mb-2">Ruolo: {c.seller_company_id === me ? 'venditore/vettore' : c.buyer_company_id === me ? 'acquirente' : 'offerta altrui'} · consegnato {fmtNum(c.delivered_total)}</p>
            <div className="flex gap-2">
              {canAccept && <Btn small kind="primary" onClick={() => g.call('accept_contract', { p_id: c.id }, 'Contratto accettato')}>Accetta</Btn>}
              {mine && <Btn small kind="danger" onClick={() => { if (window.confirm(c.status === 'active' ? 'Recedere? Si paga una penale.' : 'Annullare?')) g.call('cancel_contract', { p_id: c.id }, 'Contratto annullato') }}>{c.status === 'active' ? 'Recedi' : 'Annulla'}</Btn>}
            </div>
          </Row>
        )
      })}
    </>
  )
}

function Tenders() {
  const g = useGame()
  const d = g.world?.game_day || 0
  if (!g.shared.tenders.length) return <Empty>Nessuna gara d'appalto aperta.</Empty>
  return (
    <>
      {g.shared.tenders.map((t: any) => {
        const have = g.invFree(t.region_id, t.resource_id)
        const ok = have >= Number(t.quantity)
        return (
          <Row key={t.id} head={
            <div className="flex items-center gap-2">
              <Dot s={ok ? 'ok' : 'off'} />
              <span className="flex-1 text-sm truncate">{t.title} · {g.rname(t.region_id)}</span>
              <span className="num text-xs text-up">{fmtMoney(t.budget)}</span>
            </div>}>
            <p className="text-xs text-slate-400 mb-1">Fornitura richiesta: <b>{fmtNum(t.quantity)} {g.resName(t.resource_id)}</b> consegnati in {g.rname(t.region_id)} · scade giorno {t.deadline_day} ({t.deadline_day - d} gg)</p>
            <p className="text-xs text-slate-500 mb-2">Hai in scorta libera: <span className="num">{fmtNum(have)}</span></p>
            <Btn small kind="primary" disabled={!ok} onClick={() => g.call('fulfill_tender', { p_id: t.id }, 'Appalto vinto!').then(() => g.refreshShared())}>Consegna e incassa</Btn>
          </Row>
        )
      })}
    </>
  )
}

export default function MarketPanel() {
  const g = useGame()
  const [tab, setTab] = useState('prices')
  if (!g.stat) return <Empty>Caricamento…</Empty>
  return (
    <>
      <Tabs tabs={[['prices', 'Mercato'], ['orders', `Ordini (${g.own.orders.length})`], ['contracts', 'Contratti'], ['tenders', 'Appalti']]} value={tab} onChange={setTab} />
      {tab === 'prices' && <Prices />}
      {tab === 'orders' && <Orders />}
      {tab === 'contracts' && <Contracts />}
      {tab === 'tenders' && <Tenders />}
    </>
  )
}
