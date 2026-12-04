import React from 'react'
import { useGame } from './store'
import { fmtMoney, fmtPct } from './format'
import { Bar, Btn, Dot, Empty, Row } from './ui'

export default function RDPanel() {
  const g = useGame()
  if (!g.stat) return <Empty>Caricamento…</Empty>
  const st = (id: string) => g.own.research.find((r: any) => r.project_id === id)
  const running = g.own.research.filter((r: any) => r.status === 'in_progress').length
  return (
    <>
      <p className="text-xs text-slate-400 mb-3 px-1">Le ricerche migliorano efficienza, qualita' e automazione, oppure sbloccano impianti avanzati (nucleare, microchip, batterie, auto elettriche, riciclo dei metalli scarsi). Massimo 2 in parallelo ({running}/2).</p>
      {g.stat.rd.map((p: any) => {
        const s = st(p.id)
        const prereqOk = !p.prerequisite_id || st(p.prerequisite_id)?.status === 'completed'
        const state = s?.status === 'completed' ? 'done' : s ? 'run' : prereqOk ? 'open' : 'lock'
        return (
          <Row key={p.id} head={
            <div>
              <div className="flex items-center gap-2"><Dot s={state === 'done' ? 'ok' : state === 'run' ? 'warn' : 'off'} /><span className="flex-1 text-sm text-white">{p.name}</span><span className="num text-xs text-slate-400">{fmtMoney(p.cost_money, 0)}</span></div>
              {state === 'run' && <div className="mt-1.5"><Bar v={s.progress} color="#ffd166" /></div>}
            </div>}>
            <p className="text-xs text-slate-300 mb-1">{p.description}</p>
            <p className="text-[11px] text-slate-500 mb-2">Durata {p.duration_days} giorni{p.prerequisite_id ? ` · richiede ${g.stat.rd.find((x: any) => x.id === p.prerequisite_id)?.name}` : ''}{state === 'run' ? ` · avanzamento ${fmtPct(s.progress, 0)}` : ''}</p>
            {state === 'open' && <Btn small kind="primary" onClick={() => g.call('start_research', { p_project: p.id }, 'Ricerca avviata')}>Avvia ricerca</Btn>}
            {state === 'done' && <span className="text-xs text-up">✓ Completata</span>}
            {state === 'lock' && <span className="text-xs text-slate-500">Bloccata dal prerequisito</span>}
          </Row>)
      })}
    </>
  )
}
