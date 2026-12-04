import React from 'react'
import { useGame } from './store'

export default function Toast() {
  const { toast } = useGame()
  if (!toast) return null
  return (
    <div className="absolute z-50 left-1/2 -translate-x-1/2 bottom-24 max-w-[80vw]">
      <div className={`px-4 py-3 rounded-2xl border shadow-2xl text-sm ${toast.kind === 'err' ? 'bg-down/20 border-down/60 text-red-100' : 'bg-up/15 border-up/50 text-emerald-100'}`}>
        {toast.msg}
      </div>
    </div>
  )
}
