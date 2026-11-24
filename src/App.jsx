import { useState, useCallback } from 'react'

const TODAY = new Date('2026-11-24T00:00:00')
const CATS = ['Furniture', 'Electronics', 'Books', 'Kitchen', 'Clothing', 'Bikes & Sports', 'Other']
const NAMES = { lea: 'Léa', tomas: 'Tomás', aiko: 'Aiko' }
const TINT = {
  'Furniture':     ['#EBDDC6', '#4A3417'],
  'Electronics':   ['#D4E2F7', '#173A6B'],
  'Books':         ['#F2D9D9', '#6B1F1F'],
  'Kitchen':       ['#DCEBD3', '#25501A'],
  'Clothing':      ['#E6D9F0', '#40236B'],
  'Bikes & Sports':['#D2ECEA', '#14504B'],
  'Other':         ['#E4E2DC', '#33332F'],
}

const INITIAL_ITEMS = [
  { id: 1, title: 'Desk lamp',                    cat: 'Electronics',    price: 8,  seller: 'aiko',  status: 'avail', deadline: '2026-11-28', buyer: null },
  { id: 2, title: 'Mini fridge',                  cat: 'Kitchen',        price: 45, seller: 'tomas', status: 'avail', deadline: '2026-11-26', buyer: null },
  { id: 3, title: 'Intro to Economics textbook',  cat: 'Books',          price: 12, seller: 'lea',   status: 'avail', deadline: '',           buyer: null },
  { id: 4, title: 'City bike, 7 gears',           cat: 'Bikes & Sports', price: 70, seller: 'aiko',  status: 'avail', deadline: '2026-12-10', buyer: null },
  { id: 5, title: 'Winter coat, size M',          cat: 'Clothing',       price: 20, seller: 'tomas', status: 'avail', deadline: '',           buyer: null },
  { id: 6, title: 'Bookshelf',                    cat: 'Furniture',      price: 25, seller: 'aiko',  status: 'avail', deadline: '2026-12-01', buyer: null },
  { id: 7, title: 'Rice cooker',                  cat: 'Kitchen',        price: 10, seller: 'tomas', status: 'sold',  deadline: '',           buyer: 'lea' },
  { id: 8, title: 'Monitor 24 inch',              cat: 'Electronics',    price: 60, seller: 'aiko',  status: 'sold',  deadline: '',           buyer: 'tomas' },
  { id: 9, title: 'Desk chair',                   cat: 'Furniture',      price: 15, seller: 'lea',   status: 'avail', deadline: '2026-11-25', buyer: null },
]

const INITIAL_THREADS = [
  { id: 't1', itemId: 6, buyer: 'lea', msgs: [
    { from: 'lea',  text: 'Hi! Is the bookshelf still available?' },
    { from: 'aiko', text: 'Yes! I can drop it at your room tomorrow evening.' },
  ]},
  { id: 't2', itemId: 7, buyer: 'lea', msgs: [
    { from: 'lea',   text: 'I will take the rice cooker.' },
    { from: 'tomas', text: 'Great, it is yours. Come by room 214 anytime.' },
  ]},
]

function daysLeft(iso) {
  return Math.round((new Date(iso + 'T00:00:00') - TODAY) / 86400000)
}
function fmtDate(iso) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}
function chipStyle(on) {
  return { minHeight: 44, padding: '0 16px', borderRadius: 999, fontWeight: 600, fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 8, border: on ? '1.5px solid #1F4FD8' : '1.5px solid #BDB9AD', background: on ? '#1F4FD8' : '#fff', color: on ? '#fff' : '#1B1B1A', cursor: 'pointer' }
}
function statusBadge(sold) {
  return { fontSize: 13, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '5px 10px', borderRadius: 999, background: sold ? '#33332F' : '#CFF0D9', color: sold ? '#fff' : '#0B4F2A' }
}

export default function App() {
  const [me, setMe]               = useState('lea')
  const [tab, setTab]             = useState('market')
  const [cat, setCat]             = useState('All')
  const [view, setView]           = useState('avail')
  const [q, setQ]                 = useState('')
  const [sellOpen, setSellOpen]   = useState(false)
  const [confirmId, setConfirmId] = useState(null)
  const [toast, setToast]         = useState('')
  const [activeThread, setActiveThread] = useState('t1')
  const [chatDraft, setChatDraft] = useState('')
  const [dTitle, setDTitle]       = useState('')
  const [dPrice, setDPrice]       = useState('')
  const [dDeadline, setDDeadline] = useState('')
  const [dCat, setDCat]           = useState('')
  const [items, setItems]         = useState(INITIAL_ITEMS)
  const [threads, setThreads]     = useState(INITIAL_THREADS)

  const flash = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }, [])

  const visible = (it) => it.status === 'avail' || it.seller === me || it.buyer === me

  const myThreads = threads.filter(t => {
    const it = items.find(i => i.id === t.itemId)
    return it && (t.buyer === me || it.seller === me)
  })

  const openChat = (it) => {
    let t = threads.find(x => x.itemId === it.id && (x.buyer === me || it.seller === me))
    if (!t) {
      t = { id: 't' + Date.now(), itemId: it.id, buyer: me, msgs: [] }
      setThreads(prev => [...prev, t])
    }
    setActiveThread(t.id)
    setTab('messages')
  }

  const sendMsg = () => {
    const text = chatDraft.trim()
    if (!text || !at) return
    setThreads(prev => prev.map(t => t.id === at.id ? { ...t, msgs: [...t.msgs, { from: me, text }] } : t))
    setChatDraft('')
  }

  const base = items.filter(it => visible(it) && (view === 'avail' ? it.status === 'avail' : it.status === 'sold'))
  const allCats = ['All', ...CATS].map(name => ({
    name, on: cat === name,
    count: name === 'All' ? base.length : base.filter(i => i.cat === name).length,
  }))
  const qLow = q.trim().toLowerCase()
  const shown = base
    .filter(i => (cat === 'All' || i.cat === cat) && (!qLow || (i.title + ' ' + i.cat).toLowerCase().includes(qLow)))
    .sort((a, b) => (a.deadline ? daysLeft(a.deadline) : 9999) - (b.deadline ? daysLeft(b.deadline) : 9999))

  const ready = dTitle.trim() && dPrice.trim() && dCat
  const postHint = !dTitle.trim() ? 'Add a name' : !dPrice.trim() ? 'Add a price' : !dCat ? 'Pick a category' : 'Ready to post'

  const at = myThreads.find(t => t.id === activeThread)

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#F6F4EE' }}>

      {/* Demo bar */}
      <div style={{ background: '#1B1B1A', color: '#F6F4EE', padding: '8px 20px', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', fontSize: 13 }}>
        <span style={{ opacity: 0.85 }}>Prototype · verified campus resident, no login yet. Viewing as:</span>
        {Object.keys(NAMES).map(k => (
          <button key={k} onClick={() => { setMe(k); setActiveThread(null); setConfirmId(null); setTab('market') }}
            aria-pressed={me === k}
            style={{ minHeight: 32, padding: '0 12px', borderRadius: 999, fontSize: 13, fontWeight: 600, border: '1px solid #F6F4EE', background: me === k ? '#F6F4EE' : 'transparent', color: me === k ? '#1B1B1A' : '#F6F4EE' }}>
            {NAMES[k]}
          </button>
        ))}
      </div>

      {/* Header */}
      <header style={{ background: '#fff', borderBottom: '1px solid #E1DED5', padding: '12px 20px', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: '#1F4FD8', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }} aria-hidden="true">C</div>
          <div style={{ fontWeight: 800, fontSize: 20, letterSpacing: '-0.02em' }}>CIUP market</div>
        </div>
        <nav style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} aria-label="Sections">
          {[['market', 'Market'], ['messages', 'Messages']].map(([t, label]) => (
            <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t}
              style={{ minHeight: 44, padding: '0 18px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 8, background: tab === t ? '#E4ECFD' : 'transparent', color: tab === t ? '#16389C' : '#33332F' }}>
              {label}
              {t === 'messages' && (
                <span style={{ background: '#1F4FD8', color: '#fff', borderRadius: 999, fontSize: 13, padding: '1px 8px', minWidth: 12, textAlign: 'center' }}>{myThreads.length}</span>
              )}
            </button>
          ))}
        </nav>
        <button onClick={() => { setSellOpen(o => !o); setTab('market') }}
          style={{ minHeight: 48, padding: '0 22px', border: 'none', borderRadius: 12, background: '#1F4FD8', color: '#fff', fontWeight: 700, fontSize: 16 }}>
          + Sell something
        </button>
      </header>

      <main style={{ flex: 1, width: '100%', maxWidth: 1180, margin: '0 auto', boxSizing: 'border-box', padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>

        {toast && (
          <div role="status" style={{ background: '#0B4F2A', color: '#fff', padding: '12px 16px', borderRadius: 12, fontWeight: 600, fontSize: 15 }}>{toast}</div>
        )}

        {/* Sell panel */}
        {sellOpen && (
          <section aria-label="Post an item" style={{ background: '#fff', border: '2px solid #1F4FD8', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>Post an item</h2>
              <button onClick={() => setSellOpen(false)} style={{ minHeight: 44, padding: '0 14px', border: '1px solid #BDB9AD', borderRadius: 10, background: '#fff', fontWeight: 600, color: '#1B1B1A' }}>Cancel</button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
              <label style={{ flex: '2 1 240px', display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }}>
                What are you selling?
                <input type="text" value={dTitle} onChange={e => setDTitle(e.target.value)} placeholder="e.g. Desk lamp"
                  style={{ height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16 }} />
              </label>
              <label style={{ flex: '1 1 120px', display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }}>
                Price (€)
                <input type="text" inputMode="numeric" value={dPrice} onChange={e => setDPrice(e.target.value.replace(/[^0-9]/g, ''))} placeholder="10"
                  style={{ height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16 }} />
              </label>
              <label style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }}>
                Needs to go by (optional)
                <input type="date" value={dDeadline} onChange={e => setDDeadline(e.target.value)}
                  style={{ height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16 }} />
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Category</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {CATS.map(name => (
                  <button key={name} onClick={() => setDCat(name)} aria-pressed={dCat === name} style={chipStyle(dCat === name)}>{name}</button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <button
                onClick={() => {
                  if (!ready) return
                  setItems(prev => [{ id: Date.now(), title: dTitle.trim(), cat: dCat, price: Number(dPrice), seller: me, status: 'avail', deadline: dDeadline, buyer: null }, ...prev])
                  setSellOpen(false); setDTitle(''); setDPrice(''); setDDeadline(''); setDCat(''); setCat('All'); setView('avail')
                  flash('Your item is live for all residents.')
                }}
                style={{ minHeight: 52, padding: '0 28px', border: 'none', borderRadius: 12, fontWeight: 800, fontSize: 17, color: '#fff', background: ready ? '#0B6B3A' : '#6B6A64', cursor: ready ? 'pointer' : 'default' }}>
                Post it
              </button>
              <span style={{ fontSize: 14, color: '#4A4A48' }}>{postHint}</span>
            </div>
          </section>
        )}

        {/* Market */}
        {tab === 'market' && (
          <section aria-label="Market" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <label style={{ flex: '1 1 280px', display: 'flex' }}>
                <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>Search items</span>
                <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search for anything…"
                  style={{ width: '100%', height: 48, border: '1px solid #8C887B', borderRadius: 12, padding: '0 14px', fontSize: 16, background: '#fff' }} />
              </label>
              <div role="group" aria-label="Status" style={{ display: 'flex', background: '#E7E4DA', borderRadius: 12, padding: 4, gap: 4 }}>
                {[['avail', 'Available'], ['sold', 'My sold & bought']].map(([v, label]) => (
                  <button key={v} onClick={() => { setView(v); setCat('All') }} aria-pressed={view === v}
                    style={{ minHeight: 40, padding: '0 16px', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 15, background: view === v ? (v === 'avail' ? '#0B4F2A' : '#33332F') : 'transparent', color: view === v ? '#fff' : '#33332F' }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div role="group" aria-label="Category" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {allCats.map(({ name, count, on }) => (
                <button key={name} onClick={() => setCat(name)} aria-pressed={on} style={chipStyle(on)}>
                  {name}
                  <span style={{ fontSize: 13, fontWeight: 700, padding: '1px 8px', borderRadius: 999, background: on ? '#fff' : '#E7E4DA', color: on ? '#16389C' : '#33332F' }}>{count}</span>
                </button>
              ))}
            </div>

            <div style={{ fontSize: 14, color: '#4A4A48' }}>
              {shown.length} {shown.length === 1 ? 'item' : 'items'} {view === 'avail' ? 'available' : 'sold, visible only to you and the other person'}{cat !== 'All' ? ' in ' + cat : ''}{view === 'avail' ? ' · soonest deadline first' : ''}
            </div>

            {shown.length === 0 && (
              <div style={{ background: '#fff', border: '1px dashed #BDB9AD', borderRadius: 16, padding: '40px 20px', textAlign: 'center', color: '#4A4A48' }}>
                <div style={{ fontWeight: 700, fontSize: 18, color: '#1B1B1A' }}>Nothing here yet</div>
                <div style={{ marginTop: 6 }}>Try another category, or be the first to post one.</div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
              {shown.map(it => {
                const sold = it.status === 'sold'
                const mine = it.seller === me
                const tint = TINT[it.cat] || TINT['Other']
                const confirming = confirmId === it.id
                let hasDeadline = !!it.deadline && !sold
                let deadlineLabel = '', deadlineStyle = {}
                if (hasDeadline) {
                  const d = daysLeft(it.deadline)
                  deadlineLabel = (d < 0 ? 'Past deadline · ' : 'Must sell by ') + fmtDate(it.deadline) + (d >= 0 ? ' · ' + (d === 0 ? 'today' : d === 1 ? '1 day left' : d + ' days left') : '')
                  deadlineStyle = { fontSize: 14, fontWeight: 700, padding: '8px 10px', borderRadius: 8, background: d <= 3 ? '#FFE0DC' : '#FFE8C2', color: d <= 3 ? '#8F1B14' : '#6B3A00' }
                }
                return (
                  <article key={it.id} style={{ background: '#fff', borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid #E1DED5', opacity: sold ? 0.92 : 1 }}>
                    <div style={{ height: 110, boxSizing: 'border-box', padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', background: sold ? '#D9D7CF' : tint[0], color: sold ? '#33332F' : tint[1] }}>
                      <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.02em', opacity: 0.9 }}>{it.cat}</span>
                      <span style={statusBadge(sold)}>{sold ? 'Sold' : 'Available'}</span>
                    </div>
                    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
                        <h3 style={{ margin: 0, fontSize: 18, lineHeight: 1.25 }}>{it.title}</h3>
                        <div style={{ fontWeight: 800, fontSize: 20, whiteSpace: 'nowrap' }}>€{it.price}</div>
                      </div>
                      <div style={{ fontSize: 14, color: '#4A4A48' }}>
                        {sold
                          ? (mine ? 'You sold this to ' + NAMES[it.buyer] : 'You bought this from ' + NAMES[it.seller])
                          : (mine ? 'Listed by you' : 'Sold by ' + NAMES[it.seller])}
                      </div>
                      {hasDeadline && <div style={deadlineStyle}>{deadlineLabel}</div>}
                      <div style={{ flex: 1 }} />
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {!sold && !mine && (
                          <>
                            <button onClick={() => openChat(it)} style={{ flex: '1 1 110px', minHeight: 46, border: '1.5px solid #1F4FD8', borderRadius: 10, background: '#fff', color: '#1F4FD8', fontWeight: 700, fontSize: 15 }}>Message</button>
                            <button
                              onClick={() => {
                                if (confirming) {
                                  setItems(prev => prev.map(x => x.id === it.id ? { ...x, status: 'sold', buyer: me } : x))
                                  setConfirmId(null)
                                  flash('Bought "' + it.title + '". Message ' + NAMES[it.seller] + ' to arrange pickup.')
                                } else setConfirmId(it.id)
                              }}
                              style={{ flex: '1 1 110px', minHeight: 46, border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 15, color: '#fff', background: confirming ? '#0B4F2A' : '#1F4FD8' }}>
                              {confirming ? 'Confirm: buy for €' + it.price : 'Buy'}
                            </button>
                          </>
                        )}
                        {!sold && mine && (
                          <div style={{ flex: 1, minHeight: 46, display: 'flex', alignItems: 'center', fontSize: 14, fontWeight: 600, color: '#4A4A48' }}>This is your listing</div>
                        )}
                        {sold && (
                          <button onClick={() => openChat(it)} style={{ flex: 1, minHeight: 46, border: '1.5px solid #6B6A64', borderRadius: 10, background: '#fff', color: '#33332F', fontWeight: 700, fontSize: 15 }}>Open chat</button>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )}

        {/* Messages */}
        {tab === 'messages' && (
          <section aria-label="Messages" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ flex: '1 1 280px', maxWidth: '100%', background: '#fff', border: '1px solid #E1DED5', borderRadius: 16, overflow: 'hidden' }}>
              <h2 style={{ margin: 0, padding: '14px 16px', fontSize: 18, borderBottom: '1px solid #E1DED5' }}>Your chats</h2>
              {myThreads.length === 0 && (
                <div style={{ padding: '24px 16px', color: '#4A4A48', fontSize: 15 }}>No chats yet. Tap "Message" on any item to start one.</div>
              )}
              {myThreads.map(t => {
                const it = items.find(i => i.id === t.itemId)
                const otherK = t.buyer === me ? it.seller : t.buyer
                const last = t.msgs.length ? t.msgs[t.msgs.length - 1].text : 'No messages yet'
                const on = activeThread === t.id
                return (
                  <button key={t.id} onClick={() => setActiveThread(t.id)} aria-pressed={on}
                    style={{ width: '100%', boxSizing: 'border-box', textAlign: 'left', border: 'none', borderBottom: '1px solid #EEECE4', padding: '12px 16px', minHeight: 64, display: 'flex', flexDirection: 'column', gap: 2, color: '#1B1B1A', background: on ? '#E4ECFD' : '#fff' }}>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{it.title}</span>
                    <span style={{ fontSize: 13, color: '#4A4A48' }}>with {NAMES[otherK]} · {t.buyer === me ? 'you are buying' : 'you are selling'}</span>
                    <span style={{ fontSize: 14, color: '#33332F', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{last}</span>
                  </button>
                )
              })}
            </div>

            <div style={{ flex: '2 1 420px', minWidth: 0, background: '#fff', border: '1px solid #E1DED5', borderRadius: 16, display: 'flex', flexDirection: 'column', minHeight: 420 }}>
              {!at && (
                <div style={{ padding: '40px 20px', color: '#4A4A48', textAlign: 'center', margin: 'auto' }}>Pick a chat to read it.</div>
              )}
              {at && (() => {
                const it = items.find(i => i.id === at.itemId)
                const otherK = at.buyer === me ? it.seller : at.buyer
                const sold = it.status === 'sold'
                return (
                  <>
                    <div style={{ padding: '14px 16px', borderBottom: '1px solid #E1DED5', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 17 }}>{it.title}</div>
                        <div style={{ fontSize: 13, color: '#4A4A48' }}>Chat with {NAMES[otherK]} · €{it.price}</div>
                      </div>
                      <span style={statusBadge(sold)}>{sold ? 'Sold' : 'Available'}</span>
                    </div>
                    <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 8, background: '#FAF9F5' }}>
                      {at.msgs.length === 0
                        ? <div style={{ display: 'flex', justifyContent: 'center' }}><div style={{ fontSize: 14, color: '#4A4A48' }}>Say hi to {NAMES[otherK]} about this item.</div></div>
                        : at.msgs.map((m, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: m.from === me ? 'flex-end' : 'flex-start' }}>
                            <div style={{ maxWidth: '78%', padding: '10px 14px', borderRadius: 14, fontSize: 15, lineHeight: 1.4, background: m.from === me ? '#1F4FD8' : '#fff', color: m.from === me ? '#fff' : '#1B1B1A', border: m.from === me ? 'none' : '1px solid #E1DED5' }}>{m.text}</div>
                          </div>
                        ))
                      }
                    </div>
                    <div style={{ padding: 12, borderTop: '1px solid #E1DED5', display: 'flex', gap: 8 }}>
                      <label style={{ flex: 1, display: 'flex' }}>
                        <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>Message</span>
                        <input type="text" value={chatDraft} onChange={e => setChatDraft(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') sendMsg() }}
                          placeholder="Write a message…"
                          style={{ width: '100%', height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16 }} />
                      </label>
                      <button onClick={sendMsg} style={{ minHeight: 48, padding: '0 20px', border: 'none', borderRadius: 10, background: '#1F4FD8', color: '#fff', fontWeight: 700, fontSize: 15 }}>Send</button>
                    </div>
                  </>
                )
              })()}
            </div>
          </section>
        )}

      </main>

      <footer style={{ padding: '16px 20px', textAlign: 'center', fontSize: 13, color: '#4A4A48' }}>
        Only current CIUP Paris residents · Sold items disappear for everyone except buyer and seller
      </footer>
    </div>
  )
}
