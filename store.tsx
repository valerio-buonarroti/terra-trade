import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, configured } from './supabase'

export async function fetchAll(table: string, select = '*', build?: (q: any) => any): Promise<any[]> {
  const out: any[] = []
  let from = 0
  for (;;) {
    let q: any = supabase.from(table).select(select)
    if (build) q = build(q)
    const { data, error } = await q.range(from, from + 999)
    if (error) throw error
    out.push(...(data || []))
    if (!data || data.length < 1000) break
    from += 1000
  }
  return out
}

export type PanelId = 'facilities' | 'market' | 'logistics' | 'finance' | 'rd' | 'world' | null
export type LayerId = 'sites' | 'routes' | 'ports' | 'energy' | 'prices'

const EMPTY_OWN = {
  facilities: [] as any[], inventories: [] as any[], orders: [] as any[], contracts: [] as any[],
  shipments: [] as any[], sites: [] as any[], materials: [] as any[], notifs: [] as any[],
  instruments: [] as any[], holdings: [] as any[], research: [] as any[], storage: [] as any[],
  workforce: [] as any[],
}

const Ctx = createContext<any>(null)
export const useGame = () => useContext(Ctx)

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [stat, setStat] = useState<any>(null)
  const [world, setWorld] = useState<any>(null)
  const [dash, setDash] = useState<any>(null)
  const [prices, setPrices] = useState<Map<string, any>>(new Map())
  const [own, setOwn] = useState<any>(EMPTY_OWN)
  const [shared, setShared] = useState<any>({ directory: [], news: [], tenders: [] })
  const [loadError, setLoadError] = useState<string | null>(null)
  const [ui, setUi] = useState<any>({ panel: null, region: null, layer: 'sites', layerRes: 'CRUDE_OIL', drawer: false, marketRegion: null, buildTab: null })
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null)

  const toastTimer = useRef<any>(null)
  const notify = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ msg, kind })
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), kind === 'err' ? 6000 : 3000)
  }, [])

  // ---------- sessione ----------
  useEffect(() => {
    if (!configured) { setAuthReady(true); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthReady(true) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  // ---------- dati statici del mondo (una volta) ----------
  const loadStatic = useCallback(async () => {
    try {
      const [regions, resources, ftypes, ftm, recipes, rin, rout, modes, rd, deposits, labor] = await Promise.all([
        fetchAll('regions', '*', (q) => q.order('id')),
        fetchAll('resources', '*', (q) => q.order('id')),
        fetchAll('facility_types', '*', (q) => q.order('id')),
        fetchAll('facility_type_materials', '*', (q) => q.order('facility_type_id')),
        fetchAll('recipes', '*', (q) => q.order('id')),
        fetchAll('recipe_inputs', '*', (q) => q.order('recipe_id')),
        fetchAll('recipe_outputs', '*', (q) => q.order('recipe_id')),
        fetchAll('transport_modes', '*', (q) => q.order('code')),
        fetchAll('rd_projects', '*', (q) => q.order('id')),
        fetchAll('region_deposits', '*', (q) => q.order('region_id')),
        fetchAll('labor_pools', '*', (q) => q.order('region_id')),
      ])
      const regionById: Record<number, any> = {}
      const regionByCode: Record<string, any> = {}
      regions.forEach((r: any) => { regionById[r.id] = r; regionByCode[r.code] = r })
      const resById: Record<string, any> = {}
      resources.forEach((r: any) => { resById[r.id] = r })
      const ftypeById: Record<string, any> = {}
      ftypes.forEach((t: any) => { ftypeById[t.id] = { ...t, materials: [] } })
      ftm.forEach((m: any) => ftypeById[m.facility_type_id]?.materials.push(m))
      const recipeById: Record<string, any> = {}
      recipes.forEach((r: any) => { recipeById[r.id] = { ...r, inputs: [], outputs: [] } })
      rin.forEach((i: any) => recipeById[i.recipe_id]?.inputs.push(i))
      rout.forEach((o: any) => recipeById[o.recipe_id]?.outputs.push(o))
      const recipesByType: Record<string, any[]> = {}
      Object.values(recipeById).forEach((r: any) => { (recipesByType[r.facility_type_id] ||= []).push(r) })
      const depositsByRegion: Record<number, any[]> = {}
      deposits.forEach((d: any) => { (depositsByRegion[d.region_id] ||= []).push(d) })
      setStat({ regions, regionById, regionByCode, resources, resById, ftypes, ftypeById, recipeById, recipesByType,
                modes, rd, depositsByRegion, labor })
      setLoadError(null)
    } catch (e: any) {
      setLoadError(e?.message || String(e))
    }
  }, [])

  const lastDay = useRef<number>(-1)
  const refreshWorld = useCallback(async () => {
    const { data } = await supabase.from('world_state').select('*').eq('id', 1).maybeSingle()
    if (data) setWorld(data)
    return data
  }, [])

  const refreshPrices = useCallback(async () => {
    try {
      const rows = await fetchAll('market_prices', '*', (q) => q.order('region_id').order('resource_id'))
      const m = new Map<string, any>()
      rows.forEach((r: any) => m.set(`${r.region_id}:${r.resource_id}`, r))
      setPrices(m)
    } catch { /* ignora errori transitori */ }
  }, [])

  const refreshShared = useCallback(async () => {
    try {
      const [directory, news, tenders] = await Promise.all([
        fetchAll('v_company_directory', '*', (q) => q.order('net_worth', { ascending: false })),
        supabase.from('world_news').select('*').order('id', { ascending: false }).limit(40).then((r) => r.data || []),
        supabase.from('public_tenders').select('*').eq('status', 'open').order('deadline_day').limit(60).then((r) => r.data || []),
      ])
      setShared({ directory, news, tenders })
    } catch { /* ignora */ }
  }, [])

  const refreshOwn = useCallback(async () => {
    try {
      const d = await supabase.rpc('get_dashboard')
      if (d.error) throw d.error
      setDash(d.data)
      if (!d.data?.company) { setOwn(EMPTY_OWN); return }
      const t = (name: string, sel = '*', f?: (q: any) => any) => fetchAll(name, sel, f).catch(() => [])
      const [facilities, inventories, orders, contracts, shipments, sites, materials, notifs, instruments, holdings, research, storage, workforce] =
        await Promise.all([
          t('facilities', '*', (q) => q.order('id')),
          t('inventories', '*', (q) => q.gt('quantity', 0).order('id')),
          t('market_orders', '*', (q) => q.in('status', ['open', 'partial']).order('id', { ascending: false })),
          t('contracts', '*', (q) => q.in('status', ['open_offer', 'proposed', 'active']).order('id', { ascending: false })),
          t('shipments', '*', (q) => q.in('status', ['loading', 'in_transit', 'delayed', 'arrived']).order('id', { ascending: false })),
          t('construction_sites', '*', (q) => q.in('status', ['waiting_materials', 'building']).order('id')),
          t('construction_materials', '*', (q) => q.order('site_id')),
          supabase.from('notifications').select('*').order('id', { ascending: false }).limit(80).then((r) => r.data || []),
          t('financial_instruments', '*', (q) => q.eq('status', 'active').order('id')),
          t('shareholdings', '*', (q) => q.order('issuer_company_id')),
          t('company_research', '*', (q) => q.order('project_id')),
          t('v_storage_status', '*', (q) => q.order('region_id')),
          t('company_workforce', '*', (q) => q.order('region_id')),
        ])
      setOwn({ facilities, inventories, orders, contracts: contracts.slice(0, 200), shipments: shipments.slice(0, 150), sites, materials, notifs,
               instruments, holdings, research, storage, workforce })
    } catch (e: any) {
      setLoadError(e?.message || String(e))
    }
  }, [])

  // primo caricamento dopo il login
  useEffect(() => {
    if (!session) { setStat(null); setDash(null); setOwn(EMPTY_OWN); return }
    loadStatic(); refreshWorld(); refreshPrices(); refreshShared(); refreshOwn()
  }, [session, loadStatic, refreshWorld, refreshPrices, refreshShared, refreshOwn])

  // Realtime + polling di sicurezza
  const timer = useRef<any>(null)
  const schedule = useCallback(() => {
    if (timer.current) return
    timer.current = setTimeout(async () => {
      timer.current = null
      const w = await refreshWorld()
      refreshOwn()
      if (w && w.game_day !== lastDay.current) { lastDay.current = w.game_day; refreshPrices(); refreshShared() }
    }, 2500)
  }, [refreshWorld, refreshOwn, refreshPrices, refreshShared])

  useEffect(() => {
    if (!session) return
    const ch = supabase.channel('game-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'world_state' }, schedule)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (p: any) => {
        if (p?.new?.severity === 'critical') notify(p.new.title, 'err')
        schedule()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shipments' }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'companies' }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'construction_sites' }, schedule)
      .subscribe()
    const iv = setInterval(() => { schedule() }, 20000)
    const iv2 = setInterval(() => { refreshPrices() }, 60000)
    return () => { supabase.removeChannel(ch); clearInterval(iv); clearInterval(iv2) }
  }, [session, schedule, notify, refreshPrices])

  // ---------- azioni ----------
  const call = useCallback(async (fn: string, args: any = {}, okMsg?: string) => {
    const { data, error } = await supabase.rpc(fn, args)
    if (error) { notify(error.message, 'err'); return { error } as any }
    if (okMsg) notify(okMsg, 'ok')
    refreshOwn()
    return { data } as any
  }, [notify, refreshOwn])

  const signOut = useCallback(async () => { await supabase.auth.signOut() }, [])

  // ---------- helper derivati ----------
  const helpers = useMemo(() => {
    const priceRow = (rid: number, res: string) => prices.get(`${rid}:${res}`)
    const price = (rid: number, res: string) => Number(prices.get(`${rid}:${res}`)?.price ?? stat?.resById?.[res]?.base_price ?? 0)
    const invFree = (rid: number, res: string) => {
      const i = own.inventories.find((x: any) => x.region_id === rid && x.resource_id === res)
      return i ? Math.max(0, Number(i.quantity) - Number(i.reserved)) : 0
    }
    const invQty = (rid: number, res: string) => {
      const i = own.inventories.find((x: any) => x.region_id === rid && x.resource_id === res)
      return i ? Number(i.quantity) : 0
    }
    const rname = (id: number) => stat?.regionById?.[id]?.name || String(id)
    const rcode = (id: number) => stat?.regionById?.[id]?.code || String(id)
    const resName = (id: string) => stat?.resById?.[id]?.name || id
    return { priceRow, price, invFree, invQty, rname, rcode, resName }
  }, [prices, own.inventories, stat])

  const value = {
    session, authReady, configured, stat, world, dash, prices, own, shared, loadError, ui, setUi, toast, notify,
    call, signOut, refreshOwn, refreshShared, refreshPrices, refreshWorld, ...helpers,
    company: dash?.company || null,
    ticksPerDay: world?.fast_ticks_per_day || 6,
    openPanel: (p: PanelId) => setUi((u: any) => ({ ...u, panel: u.panel === p ? null : p })),
    closePanel: () => setUi((u: any) => ({ ...u, panel: null })),
    selectRegion: (id: number | null) => setUi((u: any) => ({ ...u, region: id })),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
