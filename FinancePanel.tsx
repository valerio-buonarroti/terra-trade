import React, { useState } from 'react'
import { useGame } from './store'
import { fmtMoney, fmtNum, fmtPct } from './format'
import { Btn, Chip, ChipRow, Empty, Field, Row, Section, Select, SmartSlider, Tabs, Dot } from './ui'

function Credit() {
  const g = useGame()
  const c = g.company
  const hq = g.stat.regionById[c.hq_region_id]
  const loans = g.own.instruments.filter((i: any) => ['loan', 'bond', 'credit_line'].includes(i.kind))
  const policy = g.own.instruments.find((i: any) => i.kind === 'insurance_policy')
  const maxLoan = Math.max(0, Math.floor(c.credit_left / 100000) * 100000)
  const [amt, setAmt] = useState(Math.min(maxLoan, 5e6))
  const [days, setDays] = useState(365)
  const [cov, setCov] = useState(25e6)
  const [cdays, setCdays] = useState(365)
  const [bond, setBond] = useState(10e6)
  const estRate = hq.interest_rate + 0.01 + 0.03 * Math.min(1, (c.debt + amt) / Math.max(c.credit_limit, 1))
  const bondMax = Math.max(10e6, Math.floor((c.net_worth * 0.6 - c.debt) / 1e6) * 1e6)
  return (
    <>
      <div className="grid grid-cols-2 gap-2 mb-4">
        {[['Cassa', fmtMoney(c.cash)], ['Patrimonio netto', fmtMoney(c.net_worth)], ['Debito', fmtMoney(c.debt)], ['Fido residuo', fmtMoney(c.credit_left)]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-panel2 border border-line p-3"><div className="text-[10px] uppercase tracking-wider text-slate-500">{k}</div><div className="num text-lg text-white">{v}</div></div>))}
      </div>
      <Section title="Finanziamenti attivi">
        {loans.length === 0 ? <Empty>Nessun debito.</Empty> : loans.map((l: any) => (
          <Row key={l.id} head={<div className="flex items-center gap-2"><span className="flex-1 text-sm">{l.kind === 'bond' ? 'Obbligazione' : 'Prestito'} #{l.id}</span><span className="num text-sm text-warn">{fmtMoney(l.outstanding)}</span></div>}>
            <p className="text-xs text-slate-400 mb-2">Tasso {fmtPct(l.rate, 2)} · scade giorno {l.maturity_day}. Alla scadenza viene rinnovato con +1% di tasso.</p>
            <ChipRow>
              <Chip small onClick={() => g.call('repay_loan', { p_id: l.id, p_amount: Math.min(l.outstanding, c.cash) }, 'Rimborso effettuato')}>Rimborsa il possibile</Chip>
              {[0.25, 0.5].map((x) => <Chip small key={x} onClick={() => g.call('repay_loan', { p_id: l.id, p_amount: l.outstanding * x }, 'Rimborso effettuato')}>{x * 100}%</Chip>)}
            </ChipRow>
          </Row>))}
      </Section>
      <Row head={<span className="text-sm text-accent">+ Nuovo prestito bancario</span>}>
        {maxLoan <= 0 ? <p className="text-xs text-warn">Fido esaurito.</p> : (
          <>
            <SmartSlider min={100000} max={maxLoan} step={100000} value={Math.min(amt, maxLoan)} onChange={setAmt} format={(v: number) => fmtMoney(v)}
              presets={[{ label: '1M', value: Math.min(1e6, maxLoan) }, { label: '5M', value: Math.min(5e6, maxLoan) }, { label: '10M', value: Math.min(1e7, maxLoan) }, { label: 'Max', value: maxLoan }]} />
            <Section title="Durata (giorni)"><ChipRow>{[90, 365, 730, 1825].map((d) => <Chip small key={d} active={days === d} onClick={() => setDays(d)}>{d}</Chip>)}</ChipRow></Section>
            <p className="text-xs text-slate-400 mb-2">Tasso stimato <span className="num text-white">{fmtPct(estRate, 2)}</span> (banca centrale {hq.name}: {fmtPct(hq.interest_rate, 2)} + spread)</p>
            <Btn kind="primary" full onClick={() => g.call('take_loan', { p_amount: Math.min(amt, maxLoan), p_days: days }, 'Prestito accreditato')}>Richiedi prestito</Btn>
          </>)}
      </Row>
      <Row head={<span className="text-sm text-accent">+ Emissione obbligazioni</span>}>
        {c.net_worth < 1e8 ? <p className="text-xs text-slate-400">Servono almeno $100M di patrimonio netto (ora {fmtMoney(c.net_worth)}).</p> : (
          <>
            <SmartSlider min={10e6} max={bondMax} step={1e6} value={Math.min(bond, bondMax)} onChange={setBond} format={(v: number) => fmtMoney(v)}
              presets={[{ label: '10M', value: 10e6 }, { label: '50M', value: Math.min(50e6, bondMax) }, { label: 'Max', value: bondMax }]} />
            <Btn kind="primary" full onClick={() => g.call('issue_bond', { p_amount: Math.min(bond, bondMax), p_days: 1095 }, 'Obbligazioni emesse (3 anni)')}>Emetti a 3 anni</Btn>
          </>)}
      </Row>
      <Row head={<div className="flex items-center gap-2"><span className="flex-1 text-sm text-accent">Assicurazione</span>{policy && <span className="num text-xs text-up">attiva {fmtMoney(policy.outstanding)}</span>}</div>}>
        {policy ? <p className="text-xs text-slate-400">Polizza attiva fino al giorno {policy.maturity_day}. Premio giornaliero {fmtMoney(policy.outstanding * policy.rate)}. Indennizza il 12% del valore di un impianto danneggiato.</p> : (
          <>
            <SmartSlider min={1e6} max={500e6} step={1e6} value={cov} onChange={setCov} format={(v: number) => fmtMoney(v)} presets={[{ label: '5M', value: 5e6 }, { label: '25M', value: 25e6 }, { label: '100M', value: 100e6 }]} />
            <ChipRow>{[90, 365, 720].map((d) => <Chip small key={d} active={cdays === d} onClick={() => setCdays(d)}>{d} gg</Chip>)}</ChipRow>
            <p className="text-xs text-slate-400 my-2">Premio ≈ {fmtMoney(cov * 0.000025)} al giorno.</p>
            <Btn kind="primary" full onClick={() => g.call('buy_insurance', { p_coverage: cov, p_days: cdays }, 'Polizza sottoscritta')}>Sottoscrivi</Btn>
          </>)}
      </Row>
    </>
  )
}

function Stocks() {
  const g = useGame()
  const c = g.company
  const [pct, setPct] = useState(30)
  const [amt, setAmt] = useState(10e6)
  const pub = (g.shared.directory || []).filter((x: any) => x.is_public && !x.bankrupt && x.id !== c.id)
  const hold = (id: string) => Number(g.own.holdings.find((h: any) => h.issuer_company_id === id)?.shares || 0)
  return (
    <>
      {!c.is_public && (
        <Row head={<span className="text-sm text-accent">Quotati in Borsa (IPO)</span>}>
          <p className="text-xs text-slate-400 mb-2">Richiede $50M di patrimonio. Prezzo stimato per azione: <span className="num text-white">${Math.max(0.5, c.net_worth / 1e7).toFixed(2)}</span> (10M azioni).</p>
          <ChipRow>{[10, 20, 30, 49].map((x) => <Chip small key={x} active={pct === x} onClick={() => setPct(x)}>{x}% flottante</Chip>)}</ChipRow>
          <div className="mt-2"><Btn kind="primary" full disabled={c.net_worth < 5e7} onClick={() => g.call('issue_ipo', { p_float_pct: pct }, 'Sei quotata in Borsa!')}>Lancia l'IPO</Btn></div>
        </Row>)}
      {c.is_public && <p className="text-xs text-up mb-3 px-1">La tua azienda e' quotata: azione ${Number(c.share_price).toFixed(2)}.</p>}
      <Section title="Mercato azionario" right={<span className="text-[11px] text-slate-500">importo di acquisto</span>}>
        <ChipRow>{[1e6, 10e6, 50e6, 200e6].map((x) => <Chip small key={x} active={amt === x} onClick={() => setAmt(x)}>{fmtMoney(x, 0)}</Chip>)}</ChipRow>
      </Section>
      {pub.length === 0 ? <Empty>Nessuna societa' quotata.</Empty> : pub.map((x: any) => {
        const h = hold(x.id)
        return (
          <Row key={x.id} head={
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: x.color }} />
              <div className="flex-1 min-w-0"><div className="text-sm truncate">{x.name}</div><div className="text-[11px] text-slate-500">{x.is_ai ? 'IA' : 'Giocatore'} · patrimonio {fmtMoney(x.net_worth)}</div></div>
              <div className="text-right"><div className="num text-sm">${Number(x.share_price).toFixed(2)}</div>{h > 0 && <div className="num text-[11px] text-up">{fmtNum(h)} az.</div>}</div>
            </div>}>
            <div className="flex gap-2 flex-wrap">
              <Btn small kind="good" onClick={() => g.call('buy_shares', { p_issuer: x.id, p_qty: Math.floor(amt / Math.max(0.01, x.share_price)) }, 'Azioni acquistate')}>Compra {fmtMoney(amt, 0)}</Btn>
              {h > 0 && [0.25, 0.5, 1].map((f) => <Btn small key={f} kind="danger" onClick={() => g.call('sell_shares', { p_issuer: x.id, p_qty: Math.max(1, Math.floor(h * f)) }, 'Azioni vendute')}>Vendi {f * 100}%</Btn>)}
              {x.is_ai && h > 0 && <Btn small kind="primary" onClick={() => { if (window.confirm(`Lanciare un'OPA su ${x.name}? Servono almeno il 10% delle azioni e costa +25% di premio sul prezzo.`)) g.call('launch_takeover', { p_target: x.id }, 'Acquisizione completata!') }}>Lancia scalata</Btn>}
            </div>
            <p className="text-[11px] text-slate-500 mt-2">Le aziende dei giocatori non possono essere acquisite. Con almeno il 10% puoi lanciare un'OPA su una societa' IA e assorbirne impianti e contratti.</p>
          </Row>)
      })}
    </>
  )
}

function Forex() {
  const g = useGame()
  const currencies = Array.from(new Set(g.stat.regions.map((r: any) => r.currency))).filter((x) => x !== 'USD') as string[]
  const [cur, setCur] = useState('EUR')
  const [usd, setUsd] = useState(1e6)
  const pos = g.own.instruments.filter((i: any) => i.kind === 'forex_position')
  const fx = (code: string) => { const rs = g.stat.regions.filter((r: any) => r.currency === code); return rs.length ? Number(rs[0].fx_per_usd) : 0 }
  return (
    <>
      <p className="text-xs text-slate-400 mb-3 px-1">Posizioni a leva 3×: guadagni se la valuta scelta si rafforza contro il dollaro (long) o si indebolisce (short). Puoi perdere l'intero margine.</p>
      <Field label="Valuta"><Select value={cur} onChange={setCur}>{currencies.map((c) => <option key={c} value={c}>{c} · {fx(c).toPrecision(4)} per USD</option>)}</Select></Field>
      <SmartSlider min={100000} max={20e6} step={100000} value={usd} onChange={setUsd} format={(v: number) => fmtMoney(v)} presets={[{ label: '0.5M', value: 5e5 }, { label: '1M', value: 1e6 }, { label: '5M', value: 5e6 }]} />
      <div className="flex gap-2 my-3">
        <Btn kind="good" full onClick={() => g.call('open_forex', { p_currency: cur, p_usd: usd, p_long: true }, 'Posizione long aperta')}>Long {cur}</Btn>
        <Btn kind="danger" full onClick={() => g.call('open_forex', { p_currency: cur, p_usd: usd, p_long: false }, 'Posizione short aperta')}>Short {cur}</Btn>
      </div>
      <Section title="Posizioni aperte">
        {pos.length === 0 ? <Empty>Nessuna posizione.</Empty> : pos.map((p: any) => {
          const code = p.meta?.currency, entry = Number(p.meta?.entry_fx), now = fx(code), dir = p.meta?.long ? 1 : -1
          const val = Math.max(0, p.principal * (1 + 3 * dir * (entry / now - 1)))
          return (
            <div key={p.id} className="flex items-center gap-2 py-2 border-b border-line/40">
              <Dot s={val >= p.principal ? 'ok' : 'bad'} />
              <span className="flex-1 text-sm">{p.meta?.long ? 'Long' : 'Short'} {code}</span>
              <span className={`num text-xs ${val >= p.principal ? 'text-up' : 'text-down'}`}>{fmtMoney(val)}</span>
              <Btn small onClick={() => g.call('close_forex', { p_id: p.id }, 'Posizione chiusa')}>Chiudi</Btn>
            </div>)
        })}
      </Section>
    </>
  )
}

export default function FinancePanel() {
  const g = useGame()
  const [tab, setTab] = useState('credit')
  if (!g.stat || !g.company) return <Empty>Caricamento…</Empty>
  return (
    <>
      <Tabs tabs={[['credit', 'Credito'], ['stocks', 'Borsa & M&A'], ['fx', 'Forex']]} value={tab} onChange={setTab} />
      {tab === 'credit' && <Credit />}
      {tab === 'stocks' && <Stocks />}
      {tab === 'fx' && <Forex />}
    </>
  )
}
