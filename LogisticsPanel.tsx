import React, { useMemo, useState } from 'react'
import { useGame } from './store'
import { MODE_LABEL, fmtMoney, fmtNum, fmtPct } from './format'
import { Bar, Btn, Chip, ChipRow, Dot, Empty, Row, Tabs } from './ui'

const CLS_LABEL: Record<string, string> = { bulk: 'Rinfuse', liquid: 'Liquidi/gas', refrigerated: 'Refrigerato', container: 'Container' }

function Stock() {
  const g = useGame()
  const groups = useMemo(() => {
    const m: Record<number, any[]> = {}
    g.own.inventories.forEach((i: any) => { (m[i.region_id] ||= []).push(i) })
    return Object.entries(m).map(([rid, items]) => {
      const id = Number(rid)
      const value = items.reduce((s: number, i: any) => s + Number(i.quantity) * g.price(id, i.resource_id), 0)
      return { id, items: items.sort((a: any, b: any) => Number(b.quantity) * g.price(id, b.resource_id) - Number(a.quantity) * g.price(id, a.resource_id)), value }
    }).sort((a, b) => b.value - a.value)
  }, [g.own.inventories, g.prices])
  if (!groups.length) return <Empty>Nessuna scorta. Compra o produci qualcosa per riempire i magazzini.</Empty>
  return (
    <>
      {groups.map((grp) => {
        const st = g.own.storage.filter((s: any) => s.region_id === grp.id)
        const used = st.reduce((a: number, s: any) => a + Number(s.used_m3), 0)
        const cap = st.reduce((a: number, s: any) => a + Number(s.capacity_m3), 0)
        const over = used > cap
        return (
          <Row key={grp.id} head={
            <div>
              <div className="flex items-center gap-2"><Dot s={over ? 'warn' : 'ok'} /><span className="flex-1 text-sm text-white">{g.rname(grp.id)}</span><span className="num text-xs text-slate-300">{fmtMoney(grp.value)}</span></div>
              <div className="flex items-center gap-2 mt-1.5"><div className="flex-1"><Bar v={cap > 0 ? used / cap : used > 0 ? 1 : 0} color={over ? '#ffd166' : '#2ec4b6'} /></div>
                <span className="num text-[11px] text-slate-400">{fmtNum(used)} / {fmtNum(cap)} m³</span></div>
            </div>}>
            {over && <p className="text-xs text-warn mb-2">Stai superando la capacita' di stoccaggio: l'eccedenza paga un affitto giornaliero ai magazzini pubblici. Costruisci silos, serbatoi, celle frigo o hub container.</p>}
            {st.filter((s: any) => s.capacity_m3 > 0 || s.used_m3 > 0).map((s: any) => (
              <div key={s.storage_class} className="flex items-center gap-2 text-xs py-1">
                <span className="w-24 text-slate-400">{CLS_LABEL[s.storage_class] || s.storage_class}</span>
                <div className="flex-1"><Bar v={s.capacity_m3 > 0 ? s.used_m3 / s.capacity_m3 : 1} color={s.used_m3 > s.capacity_m3 ? '#ef476f' : '#4cc9f0'} /></div>
                <span className="num text-slate-500 w-24 text-right">{fmtNum(s.used_m3)}/{fmtNum(s.capacity_m3)}</span>
              </div>))}
            <div className="mt-2">
              {grp.items.map((i: any) => {
                const free = Math.max(0, Number(i.quantity) - Number(i.reserved))
                return (
                  <div key={i.id} className="flex items-center gap-2 py-2 border-b border-line/40">
                    <div className="flex-1 min-w-0"><div className="text-sm truncate">{g.resName(i.resource_id)}</div><div className="text-[11px] text-slate-500 num">{fmtNum(i.quantity)} · costo medio {fmtMoney(i.avg_cost)}</div></div>
                    <span className="num text-xs text-slate-300">{fmtMoney(Number(i.quantity) * g.price(grp.id, i.resource_id))}</span>
                    {g.stat.resById[i.resource_id]?.phys_category !== 'electric' && free > 0 && (
                      <Btn small onClick={() => g.call('place_order', { p_region: g.rcode(grp.id), p_resource: i.resource_id, p_side: 'sell', p_qty: free, p_limit: null, p_days: 3 }, 'Ordine di vendita inviato')}>Vendi</Btn>)}
                  </div>)
              })}
            </div>
          </Row>
        )
      })}
    </>
  )
}

function Shipments() {
  const g = useGame()
  const [f, setF] = useState('moving')
  const t = g.world?.tick_fast || 0
  const list = g.own.shipments.filter((s: any) => f === 'all' ? true : f === 'moving' ? s.status === 'in_transit' : f === 'delayed' ? s.status === 'delayed' : s.status === 'arrived')
  return (
    <>
      <ChipRow>{[['moving', 'In viaggio'], ['delayed', 'In ritardo'], ['arrived', 'Arrivate'], ['all', 'Tutte']].map(([k, l]) => <Chip small key={k} active={f === k} onClick={() => setF(k)}>{l}</Chip>)}</ChipRow>
      <div className="mt-3">
        {list.length === 0 ? <Empty>Nessuna spedizione.</Empty> : list.map((s: any) => {
          const days = Math.max(0, (s.eta_tick - t) / g.ticksPerDay)
          return (
            <Row key={s.id} head={
              <div className="flex items-center gap-2">
                <Dot s={s.status === 'delayed' ? 'bad' : s.status === 'arrived' ? 'off' : 'ok'} />
                <div className="flex-1 min-w-0"><div className="text-sm truncate">{g.resName(s.resource_id)} · {fmtNum(s.quantity)}</div><div className="text-[11px] text-slate-500 truncate">{g.rname(s.from_region_id)} → {g.rname(s.to_region_id)}</div></div>
                <span className="num text-xs text-slate-400">{s.status === 'arrived' ? 'arrivata' : `${days.toFixed(1)} gg`}</span>
              </div>}>
              <p className="text-xs text-slate-400">Modalita': {MODE_LABEL[s.mode] || s.mode} · carico {fmtNum(s.tons)} t · {fmtNum(s.tkm)} t·km · costo {fmtMoney(s.cost)}{s.delay_ticks > 0 ? ` · ritardo ${s.delay_ticks} cicli per congestione` : ''}</p>
            </Row>)
        })}
      </div>
    </>
  )
}

function Ports() {
  const g = useGame()
  const list = g.stat.regions.filter((r: any) => r.port_capacity_t_day > 0).sort((a: any, b: any) => b.port_congestion - a.port_congestion)
  return (
    <>
      <p className="text-xs text-slate-500 mb-3 px-1">Un porto ha capacita' giornaliera finita: sopra il 100% le navi restano in rada e chi lavora Just-in-Time rischia blocchi.</p>
      {list.map((r: any) => (
        <div key={r.id} className="flex items-center gap-3 py-2 border-b border-line/40">
          <span className="w-32 text-sm truncate">{r.name}</span>
          <div className="flex-1"><Bar v={Math.min(1, r.port_congestion)} color={r.port_congestion >= 1 ? '#ef476f' : r.port_congestion >= 0.5 ? '#ffd166' : '#2ec4b6'} /></div>
          <span className="num text-xs w-12 text-right text-slate-300">{fmtPct(r.port_congestion, 0)}</span>
          <span className="num text-[11px] w-16 text-right text-slate-500">{fmtNum(r.port_capacity_t_day)} t/g</span>
        </div>))}
    </>
  )
}

export default function LogisticsPanel() {
  const g = useGame()
  const [tab, setTab] = useState('stock')
  if (!g.stat) return <Empty>Caricamento…</Empty>
  return (
    <>
      <Tabs tabs={[['stock', 'Scorte'], ['ships', 'Spedizioni'], ['ports', 'Porti']]} value={tab} onChange={setTab} />
      {tab === 'stock' && <Stock />}
      {tab === 'ships' && <Shipments />}
      {tab === 'ports' && <Ports />}
    </>
  )
}
