import React, { useState } from 'react'
import { supabase } from './supabase'
import { useGame } from './store'
import { Btn, Field, Select } from './ui'

export function AuthScreen() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ t: string; err?: boolean } | null>(null)

  const magic = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) { setMsg({ t: 'Inserisci un indirizzo email valido.', err: true }); return }
    setBusy(true); setMsg(null)
    const redirect = window.location.href.split('#')[0].split('?')[0]
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } })
    setBusy(false)
    setMsg(error ? { t: error.message, err: true } : { t: 'Link inviato! Aprilo da questo iPad per entrare.' })
  }
  const guest = async () => {
    setBusy(true); setMsg(null)
    const { error } = await supabase.auth.signInAnonymously()
    setBusy(false)
    if (error) setMsg({ t: `${error.message} (attiva "Allow anonymous sign-ins" in Supabase)`, err: true })
  }

  return (
    <div className="h-full w-full flex items-center justify-center p-6 safe-t safe-b">
      <div className="w-full max-w-md bg-panel border border-line rounded-3xl p-7">
        <div className="text-3xl mb-1">🌍</div>
        <h1 className="text-2xl font-bold text-white mb-1">Economia Mondiale</h1>
        <p className="text-sm text-slate-400 mb-6">Guida un'azienda privata in un'economia globale persistente. Stati e banche centrali sono governati dall'IA.</p>
        <Field label="Email (link magico, senza password)">
          <input type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" placeholder="tu@esempio.com"
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Btn kind="primary" full onClick={magic} disabled={busy}>Invia link di accesso</Btn>
        <div className="flex items-center gap-3 my-4 text-slate-600 text-xs"><div className="flex-1 h-px bg-line" />oppure<div className="flex-1 h-px bg-line" /></div>
        <Btn full onClick={guest} disabled={busy}>Gioca come ospite</Btn>
        {msg && <p className={`mt-4 text-sm ${msg.err ? 'text-down' : 'text-up'}`}>{msg.t}</p>}
      </div>
    </div>
  )
}

export function MissingConfig() {
  return (
    <div className="h-full flex items-center justify-center p-8">
      <div className="max-w-lg bg-panel border border-down/40 rounded-3xl p-7">
        <h1 className="text-xl font-bold text-white mb-2">Configurazione mancante</h1>
        <p className="text-sm text-slate-300 mb-3">Il sito e' stato compilato senza i parametri di Supabase.</p>
        <p className="text-sm text-slate-400">In GitHub apri <b>Settings → Secrets and variables → Actions</b> e crea <span className="num">VITE_SUPABASE_URL</span> e <span className="num">VITE_SUPABASE_ANON_KEY</span>; poi rilancia il deploy da <b>Actions</b>.</p>
      </div>
    </div>
  )
}

export function CreateCompany() {
  const g = useGame()
  const [name, setName] = useState('')
  const [hq, setHq] = useState('NITA')
  const [busy, setBusy] = useState(false)
  const bankrupt = g.company?.bankrupt
  const go = async () => {
    setBusy(true)
    const r = await g.call('create_company', { p_name: name, p_hq: hq }, 'Azienda fondata!')
    setBusy(false)
    if (!r.error) g.refreshOwn()
  }
  return (
    <div className="h-full w-full flex items-center justify-center p-6 safe-t safe-b">
      <div className="w-full max-w-lg bg-panel border border-line rounded-3xl p-7">
        <h1 className="text-2xl font-bold text-white mb-1">{bankrupt ? 'La tua azienda e\' fallita' : 'Fonda la tua azienda'}</h1>
        <p className="text-sm text-slate-400 mb-5">
          {bankrupt ? 'Gli impianti sono stati liquidati. Puoi ripartire con una nuova azienda.' : 'Parti con 25 milioni di dollari e un fido di 15 milioni. Specializzati in una nicchia o costruisci un impero: nessun settore e\' obbligato.'}
        </p>
        <Field label="Nome azienda"><input type="text" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Es. Adriatica Industrie" /></Field>
        <Field label="Sede legale (determina tasse e tassi del credito)">
          <Select value={hq} onChange={setHq}>
            {(g.stat?.regions || []).map((r: any) => <option key={r.code} value={r.code}>{r.name} — {r.country}</option>)}
          </Select>
        </Field>
        <Btn kind="primary" full disabled={busy || name.trim().length < 3} onClick={go}>Avvia l'azienda</Btn>
        <button className="mt-4 text-xs text-slate-500 underline" onClick={g.signOut}>Esci</button>
      </div>
    </div>
  )
}
