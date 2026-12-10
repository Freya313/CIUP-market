import { useState, useEffect, useCallback } from 'react'
import { supabase, unwrap } from './db.js'
import { sendReport, myBlocks, unblock, closeReport, removeReportedListing } from './safety.js'
import { Choices } from './filters.jsx'
import { card, field, input, primary, secondary, useAction, Note } from './ui.jsx'

const REASONS = ['scam', 'offensive', 'prohibited', 'harassment', 'other']
const row = { borderTop: '1px solid #EEECE4', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }

// target: { title, message | conversation | listing }
export function ReportForm({ target, onClose, onSent, t }) {
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [block, setBlock] = useState(false)
  const { busy, note, run } = useAction()

  const submit = (e) => {
    e.preventDefault()
    if (!reason) return
    run(async () => {
      await sendReport(target, reason, details.trim(), block)
      onSent(block)
    })
  }

  useEffect(() => {
    const close = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [onClose])

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 20, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-label={t.reportTitle} style={{ ...card, width: '100%', maxWidth: 440, maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box' }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>{t.reportTitle}</h2>
        <div style={{ fontSize: 14, color: '#4A4A48' }}>{target.title}</div>
        <Choices options={REASONS.map(r => [r, t.reasons[r]])} value={reason} onPick={setReason} />
        <label style={field}>{t.reportDetails}
          <textarea style={{ ...input, height: 80, padding: 12, fontFamily: 'inherit' }} maxLength={1000} value={details} onChange={e => setDetails(e.target.value)} />
        </label>
        <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44, fontWeight: 600, fontSize: 14 }}>
          <input type="checkbox" checked={block} onChange={e => setBlock(e.target.checked)} style={{ width: 20, height: 20 }} />
          {t.alsoBlock}
        </label>
        <p style={{ margin: 0, fontSize: 13, color: '#4A4A48' }}>{t.reportPrivacy}</p>
        <Note note={note} />
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="submit" disabled={busy || !reason} style={{ ...primary, opacity: reason ? 1 : 0.5 }}>{t.sendReport}</button>
          <button type="button" onClick={onClose} style={secondary}>{t.cancel}</button>
        </div>
      </form>
    </div>
  )
}

export function BlockedList({ onChanged, t }) {
  const [people, setPeople] = useState([])
  const { busy, note, run } = useAction()
  const load = useCallback(async () => setPeople(await myBlocks()), [])
  useEffect(() => { run(load) }, [load])

  if (!people.length && !note) return null
  return (
    <section style={card}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t.blockedPeople}</h2>
      <Note note={note} />
      {people.map(p => (
        <div key={p.id} style={{ ...row, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{p.full_name}</span>
          <button disabled={busy} style={secondary} onClick={() => run(async () => { await unblock(p.id); await load(); await onChanged() })}>{t.unblock}</button>
        </div>
      ))}
    </section>
  )
}

// Admin only.
export function Reports({ reports, onChanged, t }) {
  const { busy, note, run } = useAction()
  const act = (action) => run(async () => { await action(); await onChanged() })

  const ban = (r) => {
    const why = window.prompt(t.banReason(r.reported_name))
    if (why !== null) act(async () => unwrap(await supabase.rpc('set_ban', { p_user: r.reported_id, p_banned: true, p_reason: why })))
  }
  const remove = (r) => {
    if (window.confirm(t.confirmRemove(r.title))) act(() => removeReportedListing(r.listing_id))
  }

  return (
    <section style={card}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t.reportsTitle}</h2>
      <Note note={note} />
      {reports.length === 0 && <div style={{ fontSize: 15 }}>{t.noReports}</div>}
      {reports.map(r => (
        <div key={r.id} style={row}>
          <div style={{ fontWeight: 700 }}>{t.reasons[r.reason]} · {t.reportKinds[r.kind]}</div>
          <div style={{ fontSize: 14, color: '#4A4A48' }}>{t.reportedBy(r.reported_name, r.reporter_name)}{r.title && ' · ' + r.title}</div>
          {r.content && <blockquote style={{ margin: 0, padding: '8px 12px', background: '#F6F4EE', borderRadius: 10, fontSize: 14, overflowWrap: 'anywhere' }}>{r.content}</blockquote>}
          {r.details && <div style={{ fontSize: 14, overflowWrap: 'anywhere' }}>“{r.details}”</div>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {r.listing_id && <button disabled={busy} style={secondary} onClick={() => remove(r)}>{t.deleteListing}</button>}
            {!r.reported_banned && <button disabled={busy} style={secondary} onClick={() => ban(r)}>{t.ban}</button>}
            <button disabled={busy} style={primary} onClick={() => act(() => closeReport(r.id))}>{t.closeReport}</button>
          </div>
        </div>
      ))}
    </section>
  )
}
