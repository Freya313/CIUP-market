import { useState, useEffect, useCallback } from 'react'
import { sendFeedback, loadFeedback, loadStats } from './feedback.js'
import { loadHandles, saveHandles, cleanHandle, validHandle, saleForChat, sellTo, buyerPaid, sellerReceived, cancelSale, paypalLink, revolutLink } from './sales.js'
import { track } from './track.js'
import { TURQUOISE, INK, TEAL } from './filters.jsx'
import { card, input, primary, secondary, money, useAction, Note, Field } from './ui.jsx'

const MINT = '#DDF6EE'
const textarea = { ...input, height: 'auto', minHeight: 90, padding: 12, fontFamily: 'inherit', resize: 'vertical' }

// ===== Feedback survey (guests may answer too) =====
export function FeedbackPage({ t, onBack }) {
  const [rating, setRating] = useState(0)
  const [liked, setLiked] = useState('')
  const [improve, setImprove] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, note, run } = useAction()

  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      if (!rating && !liked.trim() && !improve.trim()) throw new Error(t.feedbackEmpty)
      await sendFeedback({ rating, liked: liked.trim(), improve: improve.trim() })
      track('feedback')
      setSent(true)
    })
  }
  const again = () => { setSent(false); setRating(0); setLiked(''); setImprove('') }

  return (
    <section aria-label={t.feedbackTitle} style={{ width: '100%', maxWidth: 560, alignSelf: 'center', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <button onClick={onBack} style={{ alignSelf: 'flex-start', minHeight: 44, padding: 0, border: 'none', background: 'none', color: TEAL, fontWeight: 700, fontSize: 15 }}>{t.backToMarket}</button>
      {sent ? (
        <div style={card}>
          <h1 style={{ margin: 0, fontSize: 24 }}>{t.feedbackThanks}</h1>
          <button style={secondary} onClick={again}>{t.feedbackAnother}</button>
        </div>
      ) : (
        <form onSubmit={submit} style={card}>
          <h1 style={{ margin: 0, fontSize: 24 }}>{t.feedbackTitle}</h1>
          <p style={{ margin: 0, fontSize: 15, color: '#4A4A48' }}>{t.feedbackIntro}</p>
          <div role="group" aria-label={t.feedbackRating} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{t.feedbackRating}</div>
            <div style={{ display: 'flex', gap: 4 }}>
              {[1, 2, 3, 4, 5].map(n => (
                <button type="button" key={n} onClick={() => setRating(r => r === n ? 0 : n)} aria-pressed={rating === n} aria-label={t.stars(n)}
                  style={{ width: 52, height: 52, border: 'none', background: 'none', fontSize: 38, lineHeight: 1, color: n <= rating ? '#E9A100' : '#C9C5B8' }}>★</button>
              ))}
            </div>
          </div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }}>{t.feedbackLiked}
            <textarea style={textarea} maxLength={1000} value={liked} onChange={e => setLiked(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }}>{t.feedbackImprove}
            <textarea style={textarea} maxLength={1000} value={improve} onChange={e => setImprove(e.target.value)} />
          </label>
          <Note note={note} />
          <button type="submit" disabled={busy} style={primary}>{t.feedbackSend}</button>
        </form>
      )}
    </section>
  )
}

// A speech bubble with a heart, for the feedback button in the header.
export function FeedbackIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M4 4h16v12H9l-5 4z" />
      <path d="M12 12.6s-3-1.9-3-3.9a1.7 1.7 0 0 1 3-1 1.7 1.7 0 0 1 3 1c0 2-3 3.9-3 3.9z" fill="currentColor" stroke="none" />
    </svg>
  )
}

// ===== Admin: feedback list =====
export function FeedbackList({ t }) {
  const [rows, setRows] = useState(null)
  const { note, run } = useAction()
  useEffect(() => { run(async () => setRows(await loadFeedback())) }, [])
  const rated = rows?.filter(r => r.rating) || []
  const avg = rated.length ? (rated.reduce((s, r) => s + r.rating, 0) / rated.length).toFixed(1) : null
  return (
    <section style={card}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t.feedbackListTitle}</h2>
      <Note note={note} />
      {avg && <div style={{ fontWeight: 700 }}>{t.feedbackAvg(avg, rated.length)}</div>}
      {rows?.length === 0 && <div style={{ fontSize: 15 }}>{t.feedbackNone}</div>}
      {rows?.map(r => (
        <div key={r.id} style={{ borderTop: '1px solid #EEECE4', paddingTop: 10, fontSize: 15, overflowWrap: 'anywhere' }}>
          <div style={{ fontSize: 13, color: '#6B6A64' }}>{r.rating ? '★'.repeat(r.rating) + ' · ' : ''}{new Date(r.at).toLocaleDateString(t.locale)}</div>
          {r.liked && <div>👍 {r.liked}</div>}
          {r.improve && <div>🔧 {r.improve}</div>}
        </div>
      ))}
    </section>
  )
}

// ===== Admin: how the app is doing =====
const minutes = (s) => s == null ? '–' : s < 90 ? Math.round(s) + ' s' : (s / 60).toFixed(1).replace('.0', '') + ' min'
const pct = (n, of) => of ? Math.round(100 * n / of) + '%' : '–'

function Tile({ label, value, sub }) {
  return (
    <div style={{ flex: '1 1 120px', background: '#F6F4EE', borderRadius: 12, padding: '10px 12px' }}>
      <div style={{ fontSize: 24, fontWeight: 800, color: INK }}>{value}</div>
      <div style={{ fontSize: 13, color: '#4A4A48' }}>{label}</div>
      {sub && <div style={{ fontSize: 12, color: '#6B6A64' }}>{sub}</div>}
    </div>
  )
}

function Bars({ rows, label, empty }) {
  const top = Math.max(1, ...rows.map(r => r.n))
  if (!rows.length) return <div style={{ fontSize: 14, color: '#6B6A64' }}>{empty}</div>
  return rows.map(r => (
    <div key={r.key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
      <span style={{ flex: '0 0 150px', overflowWrap: 'anywhere' }}>{label(r)}</span>
      <span style={{ flex: 1, background: '#EEECE4', borderRadius: 6, height: 14 }}>
        <span style={{ display: 'block', width: Math.max(4, 100 * r.n / top) + '%', height: '100%', background: TURQUOISE, borderRadius: 6 }} />
      </span>
      <b style={{ flex: '0 0 34px', textAlign: 'right' }}>{r.n}</b>
    </div>
  ))
}

export function Stats({ t }) {
  const [days, setDays] = useState(7)
  const [s, setS] = useState(null)
  const { busy, note, run } = useAction()
  const load = useCallback(() => run(async () => setS(await loadStats(days))), [days])
  useEffect(() => { load() }, [load])
  const page = (p) => t.statsPage[p] || p || '–'
  const empty = s && s.sessions === 0
  return (
    <section style={card}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t.statsTitle}</h2>
      <p style={{ margin: 0, fontSize: 13, color: '#4A4A48' }}>{t.statsText}</p>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {[1, 7, 30].map(n => (
          <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}
            style={{ ...secondary, minHeight: 40, background: days === n ? TURQUOISE : '#fff', borderColor: days === n ? TEAL : '#BDB9AD' }}>{t.statsDays(n)}</button>
        ))}
        <button style={secondary} disabled={busy} onClick={load}>{t.refresh}</button>
      </div>
      <Note note={note} />
      {s && (
        <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Tile label={t.statsVisitors} value={s.visitors} />
            <Tile label={t.statsSessions} value={s.sessions} />
            <Tile label={t.statsBounce} value={pct(s.bounce_sessions, s.sessions)} />
            <Tile label={t.statsReturning} value={s.returning_visitors} sub={pct(s.returning_visitors, s.visitors)} />
            <Tile label={t.statsTime} value={minutes(s.avg_seconds)} />
          </div>
          <div style={{ fontSize: 14 }}><b>{t.statsAccounts}:</b> {t.statsAccountsLine(s.accounts)}</div>
          <div style={{ fontSize: 14 }}><b>{t.statsMarket}:</b> {t.statsMarketLine(s.market)}</div>
          {empty ? <div style={{ fontSize: 14 }}>{t.statsNone}</div> : (
            <>
              <h3 style={{ margin: '6px 0 0', fontSize: 15 }}>{t.statsDaily}</h3>
              <Bars rows={s.daily.map(d => ({ key: d.day, n: d.visitors, day: d.day }))} label={r => new Date(r.day + 'T00:00:00').toLocaleDateString(t.locale, { weekday: 'short', day: 'numeric', month: 'short' })} empty="" />
              <h3 style={{ margin: '6px 0 0', fontSize: 15 }}>{t.statsPages}</h3>
              <Bars rows={s.pages.map(p => ({ key: p.page, n: p.views, page: p.page }))} label={r => page(r.page)} empty="" />
              <h3 style={{ margin: '6px 0 0', fontSize: 15 }}>{t.statsExits}</h3>
              <Bars rows={s.exits.map(p => ({ key: p.page, n: p.n, page: p.page }))} label={r => page(r.page)} empty="" />
              <h3 style={{ margin: '6px 0 0', fontSize: 15 }}>{t.statsActions}</h3>
              <Bars rows={s.actions.map(a => ({ key: a.name + (a.page || ''), n: a.n, a }))}
                label={r => (t.statsAction[r.a.name] || r.a.name) + (r.a.page ? ' (' + r.a.page + ')' : '')} empty="" />
            </>
          )}
        </>
      )}
    </section>
  )
}

// ===== Sign-up wall for guests =====
export function LoginWall({ reason, onSignUp, onLogIn, onClose, t }) {
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  return (
    <div role="dialog" aria-modal="true" aria-label={t.wallTitle} onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(29,29,27,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 50 }}>
      <div onClick={e => e.stopPropagation()} style={{ ...card, maxWidth: 420, width: '100%' }}>
        <h2 style={{ margin: 0, fontSize: 22 }}>{t.wallTitle}</h2>
        <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: TEAL }}>{t.wallReasons[reason]}</p>
        <p style={{ margin: 0, fontSize: 15, color: '#33332F' }}>{t.wallText}</p>
        <button autoFocus style={primary} onClick={onSignUp}>{t.guestSignUp}</button>
        <button style={secondary} onClick={onLogIn}>{t.wallLogin}</button>
        <button style={{ minHeight: 44, border: 'none', background: 'none', color: '#4A4A48', fontWeight: 600, textDecoration: 'underline' }} onClick={onClose}>{t.wallClose}</button>
      </div>
    </div>
  )
}

// ===== Seller: PayPal / Revolut names =====
export function PayoutSettings({ t }) {
  const [values, setValues] = useState({ paypal: '', revolut: '' })
  const { busy, note, run } = useAction()
  useEffect(() => { run(async () => setValues(await loadHandles())) }, [])
  const save = (e) => {
    e.preventDefault()
    run(async () => {
      const paypal = cleanHandle(values.paypal), revolut = cleanHandle(values.revolut)
      if (!validHandle(paypal) || !validHandle(revolut)) throw new Error(t.payBad)
      await saveHandles(paypal, revolut)
      setValues({ paypal, revolut })
      return t.paySaved
    })
  }
  return (
    <form style={card} onSubmit={save}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t.payTitle}</h2>
      <p style={{ margin: 0, fontSize: 14, color: '#4A4A48' }}>{t.payText}</p>
      <Field required={false} label={t.payPaypal + ' (paypal.me/…)'} value={values.paypal} onChange={e => setValues(v => ({ ...v, paypal: e.target.value }))} autoComplete="off" />
      <Field required={false} label={t.payRevolut + ' (revolut.me/…)'} value={values.revolut} onChange={e => setValues(v => ({ ...v, revolut: e.target.value }))} autoComplete="off" />
      <div style={{ fontSize: 13, color: '#6B6A64' }}>{t.payHint}</div>
      <Note note={note} />
      <button type="submit" disabled={busy} style={secondary}>{t.paySave}</button>
    </form>
  )
}

// ===== Chat: confirm the sale, pay, confirm receipt =====
// Loaded together with the messages; `sale` is null until the seller confirms.
export function SalePanel({ chat, sale, act, t }) {
  if (!sale) return null
  const price = money(sale.amount_cents, t)
  const box = { padding: '12px 16px', background: MINT, color: '#08503F', display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }
  const button = { ...primary, minHeight: 44, fontSize: 15 }
  const pay = (name, href) => (
    <a key={name} href={href} target="_blank" rel="noopener noreferrer" onClick={() => track('pay_click', name)}
      style={{ ...button, display: 'inline-flex', alignItems: 'center', textDecoration: 'none', background: INK, color: '#fff' }}>{t.methods[name]}</a>
  )

  if (sale.status === 'received') return <div style={{ ...box, fontWeight: 700 }}>✓ {t.saleDone}</div>

  if (sale.i_am_buyer) {
    return (
      <div style={box}>
        <b style={{ fontSize: 16 }}>{t.saleBuyerTitle(price)}</b>
        {sale.status === 'awaiting_payment' ? (
          <>
            {sale.paypal || sale.revolut ? (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span>{t.salePayWith}</span>
                {sale.paypal && pay('paypal', paypalLink(sale.paypal, sale.amount_cents))}
                {sale.revolut && pay('revolut', revolutLink(sale.revolut))}
              </div>
            ) : <div>{t.saleNoHandles}</div>}
            {sale.revolut && <div style={{ fontSize: 13 }}>{t.saleRevolutNote(price)}</div>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(sale.paypal || sale.revolut) && (
                <button style={button} onClick={() => act(() => buyerPaid(sale.id, sale.paypal ? 'paypal' : 'revolut'))}>{t.salePaid}</button>
              )}
              <button style={{ ...secondary, minHeight: 44 }} onClick={() => act(() => buyerPaid(sale.id, 'cash'))}>{t.saleCash}</button>
            </div>
          </>
        ) : <div>{t.saleBuyerWait}</div>}
        <div style={{ fontSize: 12 }}>{t.saleSafety}</div>
      </div>
    )
  }

  return (
    <div style={box}>
      <b style={{ fontSize: 16 }}>{t.saleSellerTitle(chat.other_name, price)}</b>
      <div>{sale.status === 'paid_claimed' ? t.saleClaimed(t.methods[sale.method]) : t.saleSellerWait}</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button style={button} onClick={() => act(() => sellerReceived(sale.id))}>{t.saleReceived}</button>
        <button style={{ ...secondary, minHeight: 44 }} onClick={() => { if (window.confirm(t.confirmCancel)) act(() => cancelSale(sale.id)) }}>{t.saleCancel}</button>
      </div>
    </div>
  )
}

export { saleForChat, sellTo }
