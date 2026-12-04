import React, { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useGame } from './store'
import { MODE_COLOR, fmtMoney, fmtNum, fmtPct } from './format'
import { Chip, Select } from './ui'

const LAYERS: [string, string][] = [
  ['sites', 'Le mie sedi'], ['routes', 'Rotte attive'], ['ports', 'Congestione porti'],
  ['energy', 'Costo energia'], ['prices', 'Prezzi mercato'],
]

// verde (conveniente) -> rosso (caro)
function ramp(ratio: number) {
  const t = Math.max(0, Math.min(1, (ratio - 0.8) / 0.9))
  return `hsl(${Math.round(150 - 150 * t)}, 75%, 52%)`
}

export default function MapView() {
  const g = useGame()
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const group = useRef<L.LayerGroup | null>(null)

  useEffect(() => {
    if (!el.current || map.current) return
    const m = L.map(el.current, {
      zoomControl: false, minZoom: 2, maxZoom: 7, zoomSnap: 0.25, worldCopyJump: true,
      preferCanvas: true, attributionControl: true, inertia: true, tap: true,
    }).setView([28, 15], 2.5)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap · © CARTO', subdomains: 'abcd', maxZoom: 19,
    }).addTo(m)
    group.current = L.layerGroup().addTo(m)
    map.current = m
    const fix = () => setTimeout(() => m.invalidateSize(), 250)
    window.addEventListener('resize', fix)
    window.addEventListener('orientationchange', fix)
    return () => { window.removeEventListener('resize', fix); window.removeEventListener('orientationchange', fix); m.remove(); map.current = null }
  }, [])

  useEffect(() => {
    const m = map.current, grp = group.current
    if (!m || !grp || !g.stat) return
    grp.clearLayers()
    const { regions, regionById } = g.stat
    const facCount: Record<number, number> = {}
    g.own.facilities.forEach((f: any) => { facCount[f.region_id] = (facCount[f.region_id] || 0) + 1 })
    const layer = g.ui.layer

    if (layer === 'routes') {
      g.own.shipments.filter((s: any) => s.status === 'in_transit' || s.status === 'delayed').forEach((s: any) => {
        const a = regionById[s.from_region_id], b = regionById[s.to_region_id]
        if (!a || !b) return
        L.polyline([[a.lat, a.lng], [b.lat, b.lng]], {
          color: s.status === 'delayed' ? '#ef476f' : MODE_COLOR[s.mode] || '#4cc9f0', weight: 2.5, opacity: 0.85, dashArray: '6 6',
        }).bindTooltip(`${g.resName(s.resource_id)} · ${fmtNum(s.quantity)} · ${s.mode}`, { className: 'tt', sticky: true }).addTo(grp)
      })
    }

    regions.forEach((r: any) => {
      let color = '#475569', radius = 9, tip = r.name, fillOpacity = 0.75
      const n = facCount[r.id] || 0
      if (layer === 'sites' || layer === 'routes') {
        if (n > 0) { color = g.company?.color || '#4cc9f0'; radius = 11 + Math.min(12, n * 2); tip = `${r.name} · ${n} impianti` }
        else { fillOpacity = layer === 'routes' ? 0.35 : 0.55 }
      } else if (layer === 'ports') {
        if (!(r.port_capacity_t_day > 0)) { color = '#1e293b'; radius = 6; fillOpacity = 0.5; tip = `${r.name} · nessun porto` }
        else {
          const c = Number(r.port_congestion) || 0
          color = c >= 1 ? '#ef476f' : c >= 0.5 ? '#ffd166' : '#2ec4b6'
          radius = 9 + Math.min(14, Math.log10(r.port_capacity_t_day) * 2)
          tip = `${r.name} · congestione ${fmtPct(c, 0)} · capacita' ${fmtNum(r.port_capacity_t_day)} t/g`
        }
      } else if (layer === 'energy') {
        const p = g.priceRow(r.id, 'ELECTRICITY'), base = g.stat.resById.ELECTRICITY?.base_price || 90
        const ratio = p ? Number(p.price) / base : 1
        color = ramp(ratio); radius = 12
        tip = `${r.name} · elettricita' ${fmtMoney(p?.price)}/MWh · rete ${fmtPct(r.grid_stability, 0)}`
      } else if (layer === 'prices') {
        const p = g.priceRow(r.id, g.ui.layerRes), base = g.stat.resById[g.ui.layerRes]?.base_price || 1
        const ratio = p ? Number(p.price) / base : 1
        color = ramp(ratio); radius = 12
        tip = `${r.name} · ${g.resName(g.ui.layerRes)} ${fmtMoney(p?.price)} (${ratio >= 1 ? '+' : ''}${((ratio - 1) * 100).toFixed(0)}% vs base)`
      }
      const sel = g.ui.region === r.id
      const mk = L.circleMarker([r.lat, r.lng], {
        radius: Math.max(radius, 13), color: sel ? '#ffffff' : color, weight: sel ? 3 : 1.5, fillColor: color, fillOpacity,
      })
      mk.bindTooltip(tip, { className: 'tt', direction: 'top' })
      mk.on('click', () => g.selectRegion(r.id))
      mk.addTo(grp)
    })
  }, [g.stat, g.prices, g.own.facilities, g.own.shipments, g.ui.layer, g.ui.layerRes, g.ui.region, g.company?.color])

  // centra la mappa sulla regione selezionata solo quando cambia
  useEffect(() => {
    const r = g.ui.region != null ? g.stat?.regionById?.[g.ui.region] : null
    if (r && map.current) map.current.panTo([r.lat, r.lng], { animate: true })
  }, [g.ui.region])

  return (
    <div className="absolute inset-0">
      <div ref={el} className="absolute inset-0" />
      <div className="absolute z-10 right-3 flex flex-col gap-2" style={{ top: 'calc(60px + env(safe-area-inset-top))' }}>
        <button className="w-11 h-11 rounded-xl bg-panel/90 border border-line text-xl text-white" onClick={() => map.current?.zoomIn()}>+</button>
        <button className="w-11 h-11 rounded-xl bg-panel/90 border border-line text-xl text-white" onClick={() => map.current?.zoomOut()}>−</button>
      </div>
      <div className="absolute z-10 left-1/2 -translate-x-1/2 bottom-3 safe-b max-w-[92vw]">
        <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-panel/95 border border-line shadow-xl overflow-x-auto">
          {LAYERS.map(([id, label]) => (
            <Chip key={id} small active={g.ui.layer === id} onClick={() => g.setUi((u: any) => ({ ...u, layer: id }))}>{label}</Chip>
          ))}
          {g.ui.layer === 'prices' && g.stat && (
            <div className="w-44 shrink-0">
              <Select value={g.ui.layerRes} onChange={(v: string) => g.setUi((u: any) => ({ ...u, layerRes: v }))}>
                {g.stat.resources.filter((r: any) => !r.is_service && r.phys_category !== 'electric').map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </Select>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
