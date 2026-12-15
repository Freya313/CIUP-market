import { useState, useEffect, useCallback, useRef } from 'react'
import { loadMessages, sendMessage, respondOffer, markRead } from './chats.js'
import { blockChat } from './safety.js'
import { SalePanel, saleForChat, sellTo } from './Launch.jsx'
import { track } from './track.js'
import { TURQUOISE, INK, TEAL } from './filters.jsx'
import { input, primary, secondary, money, useAction, Note } from './ui.jsx'

const MINT = '#DDF6EE'
const box = { background: '#fff', border: '1px solid #E1DED5', borderRadius: 16 }

function statusPill(status, t) {
  const sold = status !== 'active'
  return <span style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', padding: '5px 10px', borderRadius: 999, background: sold ? '#33332F' : MINT, color: sold ? '#fff' : '#08503F' }}>
    {status === 'sold' ? t.sold : sold ? t.hidden : t.available}
  </span>
}

function Thread({ chat, userId, onChanged, onReport, t }) {
  const [messages, setMessages] = useState(null)
  const [draft, setDraft] = useState('')
  const [offering, setOffering] = useState(false)
  const [offer, setOffer] = useState('')
  const [sale, setSale] = useState(null)
  const { busy, note, run } = useAction()
  const scroller = useRef(null)
  const top = useRef(null)
  const read = useRef(0)

  const refresh = useCallback(async () => {
    const [list, saleNow] = await Promise.all([loadMessages(chat.id), saleForChat(chat.id)])
    setMessages(list)
    setSale(saleNow)
    const newest = list.filter(m => m.sender_id !== userId).at(-1)?.id || 0
    if (newest > read.current && !document.hidden) {
      await markRead(chat.id)
      read.current = newest
      await onChanged()
    }
  }, [chat.id, userId, onChanged])

  useEffect(() => {
    // on a phone the thread sits below the list
    top.current?.scrollIntoView({ block: 'nearest' })
    const load = () => refresh().catch(() => {})
    load()
    const timer = setInterval(load, 4000)
    return () => clearInterval(timer)
  }, [refresh])

  const lastId = messages?.at(-1)?.id
  useEffect(() => { if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight }, [lastId])

  const act = (action) => run(async () => { await action(); await refresh(); await onChanged() })
  const price = offer.trim().replace(',', '.')
  const active = chat.listing_status === 'active'

  const send = (e) => {
    e.preventDefault()
    const body = draft.trim()
    const withOffer = offering && active && price !== ''
    if (withOffer && !/^[0-9]{1,5}([.][0-9]{1,2})?$/.test(price)) return run(async () => { throw new Error(t.badPrice) })
    if (!body && !withOffer) return
    act(async () => {
      await sendMessage(chat.id, body, withOffer ? Math.round(Number(price) * 100) : null)
      setDraft(''); setOffer(''); setOffering(false)
    })
  }

  const block = () => {
    if (window.confirm(t.confirmBlock(chat.other_name))) act(() => blockChat(chat.id))
  }
  const quiet = { minHeight: 40, border: 'none', background: 'none', padding: '0 4px', fontSize: 13, color: '#6B6A64', textDecoration: 'underline' }

  const agreed = messages?.filter(m => m.offer_status === 'accepted').at(-1)

  return (
    <div ref={top} style={{ ...box, flex: '2 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '14px 16px', borderBottom: '1px solid #E1DED5', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 17 }}>{chat.title}</div>
          <div style={{ fontSize: 13, color: '#4A4A48' }}>{t.chatWith(chat.other_name)}{chat.other_house && ' · ' + chat.other_house} · {money(chat.price_cents, t)}</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button style={quiet} onClick={() => onReport({ conversation: chat.id, title: chat.other_name })}>⚑ {t.report}</button>
          {!chat.i_blocked && <button disabled={busy} style={quiet} onClick={block}>{t.block}</button>}
          {statusPill(chat.listing_status, t)}
          {chat.selling && active && <button disabled={busy} style={secondary} onClick={() => { if (window.confirm(t.confirmSellTo(chat.other_name, money(agreed ? agreed.offer_cents : chat.price_cents, t)))) act(async () => { await sellTo(chat.id); track('sold', 'messages') }) }}>{t.sellTo(chat.other_name)}</button>}
        </div>
      </div>

      <SalePanel chat={chat} sale={sale} act={act} t={t} />
      {agreed && !sale && <div style={{ background: MINT, color: '#08503F', padding: '10px 16px', fontWeight: 700, fontSize: 14 }}>{t.priceAgreed(money(agreed.offer_cents, t), chat.selling)}</div>}

      <div ref={scroller} style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, background: '#FAF9F5', minHeight: 220, maxHeight: '50vh', overflowY: 'auto' }}>
        {!messages && <div role="status">{t.loading}</div>}
        {messages?.length === 0 && (
          <div style={{ margin: 'auto', textAlign: 'center', fontSize: 14, color: '#4A4A48' }}>
            <div style={{ fontWeight: 700 }}>{t.sayHi(chat.other_name)}</div>
            <div style={{ marginTop: 6 }}>{t.meetHint}</div>
          </div>
        )}
        {messages?.map(m => {
          const mine = m.sender_id === userId
          return (
            <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: mine ? 'flex-end' : 'flex-start' }}>
              <div style={{ maxWidth: '82%', padding: '10px 14px', borderRadius: 14, fontSize: 15, lineHeight: 1.4, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap', background: mine ? TURQUOISE : '#fff', color: INK, border: mine ? 'none' : '1px solid #E1DED5' }}>
                {m.offer_cents !== null && (
                  <div style={{ opacity: m.offer_status === 'replaced' ? 0.6 : 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 17 }}>{t.offerOf(money(m.offer_cents, t))}</div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{t.offerStatus[m.offer_status]}</div>
                    {!mine && m.offer_status === 'pending' && active && chat.other_active && (
                      <div style={{ display: 'flex', gap: 8, margin: '8px 0 2px' }}>
                        <button disabled={busy} style={{ ...primary, minHeight: 44 }} onClick={() => act(() => respondOffer(m.id, true))}>{t.accept}</button>
                        <button disabled={busy} style={secondary} onClick={() => act(() => respondOffer(m.id, false))}>{t.decline}</button>
                      </div>
                    )}
                  </div>
                )}
                {m.body}
              </div>
              {!mine && (
                <button onClick={() => onReport({ message: m.id, title: m.body || t.offerOf(money(m.offer_cents, t)) })} aria-label={t.reportMessage} title={t.reportMessage}
                  style={{ flex: 'none', width: 36, height: 36, border: 'none', background: 'none', color: '#8C887B', fontSize: 15 }}>⚑</button>
              )}
            </div>
          )
        })}
      </div>

      {note && <div style={{ padding: '8px 12px 0' }}><Note note={note} /></div>}
      {!chat.other_active ? <div style={{ padding: 16, fontSize: 14, color: '#4A4A48' }}>{chat.i_blocked ? t.youBlocked : t.cantSend}</div> : (
        <form onSubmit={send} style={{ padding: 12, borderTop: '1px solid #E1DED5', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {offering && active && (
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700, fontSize: 14 }}>
              {t.yourOffer}
              <input autoFocus inputMode="decimal" value={offer} onChange={e => setOffer(e.target.value.replace(/[^0-9.,]/g, ''))} style={{ ...input, width: 110 }} />
            </label>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input aria-label={t.writeMessage} placeholder={t.writeMessage} maxLength={2000} value={draft} onChange={e => setDraft(e.target.value)} style={{ ...input, flex: '1 1 90px', width: 90, minWidth: 0 }} />
            {active && (
              <button type="button" aria-pressed={offering} onClick={() => { setOffering(o => !o); setOffer('') }}
                style={{ ...secondary, minHeight: 48, borderColor: offering ? TEAL : '#BDB9AD', background: offering ? MINT : '#fff' }}>
                {t.makeOffer}
              </button>
            )}
            <button type="submit" disabled={busy} style={primary}>{t.send}</button>
          </div>
        </form>
      )}
    </div>
  )
}

export default function Chat({ chats, error, userId, activeId, onPick, onChanged, onReport, t }) {
  const active = chats.find(c => c.id === activeId)
  return (
    <section aria-label={t.messages} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Note note={error ? { ok: false, text: t.chatsFailed + error } : null} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
        <div style={{ ...box, flex: '1 1 280px', maxWidth: '100%', overflow: 'hidden' }}>
          <h2 style={{ margin: 0, padding: '14px 16px', fontSize: 18, borderBottom: '1px solid #E1DED5' }}>{t.yourChats}</h2>
          {chats.length === 0 && <div style={{ padding: '24px 16px', color: '#4A4A48', fontSize: 15 }}>{t.noChats}</div>}
          {chats.map(c => (
            <button key={c.id} onClick={() => onPick(c.id)} aria-pressed={activeId === c.id}
              style={{ width: '100%', boxSizing: 'border-box', textAlign: 'left', border: 'none', borderBottom: '1px solid #EEECE4', padding: '12px 16px', minHeight: 64, display: 'flex', flexDirection: 'column', gap: 2, color: '#1B1B1A', background: activeId === c.id ? MINT : '#fff' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: 700, fontSize: 15 }}>
                {c.title}
                {c.unread > 0 && <span style={{ background: '#C4271B', color: '#fff', borderRadius: 999, fontSize: 13, padding: '1px 8px' }}>{c.unread}</span>}
              </span>
              <span style={{ fontSize: 13, color: '#4A4A48' }}>{t.chatRole(c.other_name, !c.selling)}</span>
              <span style={{ fontSize: 14, color: '#33332F', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                {c.last_offer_cents !== null ? t.offerOf(money(c.last_offer_cents, t)) : c.last_body || t.noMessages}
              </span>
            </button>
          ))}
        </div>
        {active
          ? <Thread key={active.id} chat={active} userId={userId} onChanged={onChanged} onReport={onReport} t={t} />
          : <div style={{ ...box, flex: '2 1 420px', padding: '40px 20px', textAlign: 'center', color: '#4A4A48' }}>{t.pickChat}</div>}
      </div>
    </section>
  )
}
