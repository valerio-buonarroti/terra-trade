import React from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { GameProvider, useGame } from './store'
import { AuthScreen, CreateCompany, MissingConfig } from './Auth'
import MapView from './MapView'
import TopBar from './TopBar'
import Dock from './Dock'
import PanelHost from './PanelHost'
import Drawer from './Drawer'
import RegionCard from './RegionCard'
import Toast from './Toast'

function Splash({ text }: { text: string }) {
  return <div className="h-full flex items-center justify-center text-slate-500 text-sm">{text}</div>
}

function Shell() {
  const g = useGame()
  if (!g.configured) return <MissingConfig />
  if (!g.authReady) return <Splash text="Caricamento…" />
  if (!g.session) return <AuthScreen />
  if (g.loadError && !g.stat) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="max-w-lg bg-panel border border-down/40 rounded-3xl p-7 text-sm text-slate-300">
          <h1 className="text-lg font-bold text-white mb-2">Impossibile caricare il mondo</h1>
          <p className="mb-2 text-down">{g.loadError}</p>
          <p className="text-slate-400">Controlla di aver eseguito gli script SQL 01–05 e che URL e chiave anon nei Secrets di GitHub siano corretti.</p>
          <button className="mt-4 underline text-slate-400" onClick={g.signOut}>Esci</button>
        </div>
      </div>
    )
  }
  if (!g.stat || !g.dash) return <Splash text="Carico il mondo…" />
  if (!g.company || g.company.bankrupt) return <CreateCompany />
  return (
    <div className="absolute inset-0 overflow-hidden">
      <MapView />
      <TopBar />
      <Dock />
      <PanelHost />
      <RegionCard />
      <Drawer />
      <Toast />
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <GameProvider>
        <Routes>
          <Route path="/" element={<Shell />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </GameProvider>
    </HashRouter>
  )
}
