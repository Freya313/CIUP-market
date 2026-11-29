import { useState } from 'react'

export const card = { background: '#fff', border: '1px solid #E1DED5', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }
export const field = { display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }
export const input = { height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16, background: '#fff' }
export const primary = { minHeight: 48, padding: '0 22px', border: 'none', borderRadius: 12, background: '#1F4FD8', color: '#fff', fontWeight: 700, fontSize: 16 }
export const secondary = { minHeight: 44, padding: '0 14px', border: '1px solid #BDB9AD', borderRadius: 10, background: '#fff', fontWeight: 600, color: '#1B1B1A' }

export const today = () => new Date().toLocaleDateString('en-CA')
export const fmtDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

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
  return <div role={note.ok ? 'status' : 'alert'} style={{ padding: '10px 14px', borderRadius: 10, fontSize: 14, fontWeight: 600, background: note.ok ? '#CFF0D9' : '#FFE0DC', color: note.ok ? '#0B4F2A' : '#8F1B14' }}>{note.text}</div>
}

export function Field({ label, ...props }) {
  return <label style={field}>{label}<input style={input} required {...props} /></label>
}
