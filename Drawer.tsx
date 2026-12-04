import React, { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useGame } from './store'
import { Btn, Dot, Empty, Row, Section, Tabs } from './ui'

// Cruscotto Emergenze + Centro Notifiche (solo anomalie, filtrabile)
export default function Drawer() {
  const g = useGame()
  const [tab, setTab] = useState('emerg')
  const [em, setEm] = useState<any>(null)
  const [onlyAnom, setOnlyAnom] = useState(true)
  const open = g.ui.drawer

  useEffect(() => {
    if (!open) return
    supabase.rpc('get_emergencies').then(({ data }) => setEm(data))
  }, [open, g.world?.game_day])

  const notifs = (g.own.notifs || []).filter((n: any) => (onlyAnom ? n.is_anomaly || n.severity === 'critical' : true))
  const sev = (s: string) => (s === 'critical' ? 'bad' : s === 'warn' ? 'warn' : 'ok')
  const total = em ? em.low_stock.length + em.stopped_facilities.length + em.blocked_shipments.length + em.expiring_contracts.length : 0

  return (
    <div className="absolute z-40 right-0 bg-panel border-l border-line shadow-2xl flex flex-col transition-transform duration-200"
      style={{ top: 'calc(48px + env(safe-area-inset-top))', bottom: 0, width: 'clamp(340px, 34vw, 440px)',
               transform: open ? 'translateX(0)' : 'translateX(110%)', pointerEvents: open ? 'auto' : 'none' }}>
      <div className="h-12 shrink-0 px-4 flex items-center justify-between border-b border-line">
        <h2 className="font-semibold text-white">Emergenze e notifiche</h2>
        <button className="w-11 h-11 -mr-3 text-slate-400 text-xl" onClick={() => g.setUi((u: any) => ({ ...u, drawer: false }))}>✕</button>
      </div>
      <div className="p-3 flex-1 scroll-y safe-b">
        <Tabs tabs={[['emerg', `Emergenze${total ? ` (${total})` : ''}`], ['notif', 'Notifiche']]} value={tab} onChange={setTab} />
        {tab === 'emerg' && (!em ? <Empty>Caricamento…</Empty> : total === 0 ? <Empty>Nessuna emergenza. Tutto sotto controllo ✅</Empty> : (
          <>
            {em.low_stock.length > 0 && <Section title="Scorte basse">
              {em.low_stock.map((x: any, i: number) => (
                <div key={i} className="flex items-center gap-2 py-2 border-b border-line/50 text-sm">
                  <Dot s="warn" /><span className="flex-1">{g.resName(x.resource)} · {x.region}</span>
                  <span className="num text-warn">{x.days ?? 0} gg</span>
                </div>))}
            </Section>}
            {em.stopped_facilities.length > 0 && <Section title="Impianti fermi o in perdita">
              {em.stopped_facilities.map((x: any) => (
                <div key={x.id} className="flex items-center gap-2 py-2 border-b border-line/50 text-sm">
                  <Dot s="bad" /><span className="flex-1 truncate">{x.name}</span><span className="text-xs text-slate-400">{x.status}</span>
                </div>))}
            </Section>}
            {em.blocked_shipments.length > 0 && <Section title="Navi e spedizioni bloccate">
              {em.blocked_shipments.map((x: any) => (
                <div key={x.id} className="flex items-center gap-2 py-2 border-b border-line/50 text-sm">
                  <Dot s="warn" /><span className="flex-1">#{x.id} · {g.resName(x.resource)}</span><span className="num text-warn">+{x.delay_ticks} cicli</span>
                </div>))}
            </Section>}
            {em.expiring_contracts.length > 0 && <Section title="Contratti in scadenza">
              {em.expiring_contracts.map((x: any) => (
                <div key={x.id} className="flex items-center gap-2 py-2 border-b border-line/50 text-sm">
                  <Dot s="warn" /><span className="flex-1">#{x.id} · {g.resName(x.resource)}</span><span className="num">{x.days_left} gg</span>
                </div>))}
            </Section>}
          </>
        ))}
        {tab === 'notif' && (
          <>
            <div className="flex gap-2 mb-3">
              <Btn small kind={onlyAnom ? 'primary' : 'default'} onClick={() => setOnlyAnom(true)}>Solo anomalie</Btn>
              <Btn small kind={!onlyAnom ? 'primary' : 'default'} onClick={() => setOnlyAnom(false)}>Tutte</Btn>
              <div className="flex-1" />
              <Btn small onClick={() => g.call('mark_notifications_read', {})}>Segna lette</Btn>
            </div>
            {notifs.length === 0 ? <Empty>Nessuna notifica.</Empty> : notifs.map((n: any) => (
              <Row key={n.id} head={
                <div className="flex items-center gap-2">
                  <Dot s={sev(n.severity)} />
                  <span className={`flex-1 text-sm truncate ${n.read_at ? 'text-slate-500' : 'text-slate-100'}`}>{n.title}</span>
                </div>}>
                <p className="text-sm text-slate-300">{n.body || '—'}</p>
                <p className="text-[11px] text-slate-500 mt-1">{new Date(n.created_at).toLocaleString('it-IT')}</p>
              </Row>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
