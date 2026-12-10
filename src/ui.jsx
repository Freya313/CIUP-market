import { useState } from 'react'
import { TURQUOISE, INK } from './filters.jsx'

export const card = { background: '#fff', border: '1px solid #E1DED5', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }
export const field = { display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }
export const input = { height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16, background: '#fff' }
export const primary = { minHeight: 48, padding: '0 22px', border: 'none', borderRadius: 12, background: TURQUOISE, color: INK, fontWeight: 800, fontSize: 16 }
export const secondary = { minHeight: 44, padding: '0 14px', border: '1px solid #BDB9AD', borderRadius: 10, background: '#fff', fontWeight: 600, color: '#1B1B1A' }

// Dates as YYYY-MM-DD in the visitor's own time zone.
export const today = () => new Date().toLocaleDateString('en-CA')
export const isoIn = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-CA')
}
export const daysUntil = (iso) => Math.round((new Date(iso + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000)
export const fmtDate = (iso, locale, options = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Date(iso + 'T00:00:00').toLocaleDateString(locale, options)

// Prices are stored in cents.
export const money = (cents, t) => t.price((cents / 100).toLocaleString(t.locale, { minimumFractionDigits: cents % 100 ? 2 : 0 }))

// Runs a form action and keeps track of the message to show.
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  const run = async (action) => {
    setBusy(true); setNote(null)
    try {
      const text = await action()
      if (text) setNote({ ok: true, text })
    } catch (e) {
      setNote({ ok: false, text: e.message })
    } finally {
      setBusy(false)
    }
  }
  return { busy, note, run }
}

export function Note({ note }) {
  if (!note) return null
  return <div role={note.ok ? 'status' : 'alert'} style={{ padding: '10px 14px', borderRadius: 10, fontSize: 14, fontWeight: 600, background: note.ok ? '#DDF6EE' : '#FFE0DC', color: note.ok ? '#08503F' : '#8F1B14' }}>{note.text}</div>
}

export function Field({ label, ...props }) {
  return <label style={field}>{label}<input style={input} required {...props} /></label>
}
