'use client'

import { useState } from 'react'

interface AIHintButtonProps {
  lessonTitle: string
  lessonContext: string
}

export default function AIHintButton({ lessonTitle, lessonContext }: AIHintButtonProps) {
  const [hint, setHint] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)

  async function fetchHint() {
    if (hint) { setOpen(true); return }
    setLoading(true)
    setOpen(true)

    const res = await fetch('/api/ai-hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonTitle, lessonContext }),
    })

    if (res.ok) {
      const data = await res.json()
      setHint(data.hint)
    } else {
      setHint('Sorry, could not load a hint right now.')
    }
    setLoading(false)
  }

  return (
    <div>
      <button onClick={fetchHint} className="btn-ghost border border-slate-200 gap-2 text-brand-600">
        <span>💡</span>
        <span>Get AI Hint</span>
      </button>

      {open && (
        <div className="mt-3 rounded-xl border border-brand-100 bg-brand-50 p-4 relative">
          <button
            onClick={() => setOpen(false)}
            className="absolute top-2 right-2 text-slate-400 hover:text-slate-600 text-xs"
          >
            ✕
          </button>
          <p className="text-xs font-semibold text-brand-600 mb-2">AI Hint</p>
          {loading ? (
            <div className="flex gap-1.5 items-center text-sm text-slate-500">
              <span className="animate-pulse">Thinking…</span>
            </div>
          ) : (
            <p className="text-sm text-slate-700 leading-relaxed">{hint}</p>
          )}
        </div>
      )}
    </div>
  )
}
