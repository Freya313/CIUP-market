import { useState, useEffect, useCallback } from 'react'
import { loadListings, createListing, updateListing, deleteListing, setHeart } from './listings.js'
import { card, field, input, primary, secondary, today, fmtDate, useAction, Note, Field } from './ui.jsx'

const CONDITIONS = { new: 'New', like_new: 'Like new', good: 'Good', fair: 'Fair', for_parts: 'For parts' }
const EMPTY = { title: '', price: '', category_id: '', condition: '', description: '', brand: '', size: '', color: '', sell_by: '' }

const euros = (cents) => '€' + (cents / 100).toFixed(cents % 100 ? 2 : 0)
const daysLeft = (iso) => Math.round((new Date(iso + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000)
const chip = (on) => ({ minHeight: 44, padding: '0 16px', borderRadius: 999, fontWeight: 600, fontSize: 15, border: '1.5px solid ' + (on ? '#1F4FD8' : '#BDB9AD'), background: on ? '#1F4FD8' : '#fff', color: on ? '#fff' : '#1B1B1A' })

function toForm(listing) {
  if (!listing) return EMPTY
  const values = Object.fromEntries(Object.keys(EMPTY).map(k => [k, listing[k] ?? '']))
  return { ...values, price: String(listing.price_cents / 100) }
}

// One form for posting and editing. Only photo, title, price and category are required.
function ListingForm({ listing, categories, userId, onDone, onCancel }) {
  const [values, setValues] = useState(() => toForm(listing))
  const [file, setFile] = useState(null)
  const set = (key) => (e) => setValues(v => ({ ...v, [key]: e.target.value }))
  const { busy, note, run } = useAction()

  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      const price = values.price.trim().replace(',', '.')
      if (!/^\d+(\.\d{1,2})?$/.test(price)) throw new Error('Enter the price as a number, for example 8 or 8,50.')
      if (!values.category_id) throw new Error('Pick a category.')
      const details = {
        title: values.title.trim(), category_id: Number(values.category_id), price_cents: Math.round(Number(price) * 100),
        condition: values.condition || null, description: values.description.trim() || null,
        brand: values.brand.trim() || null, size: values.size.trim() || null, color: values.color.trim() || null,
        sell_by: values.sell_by || null,
      }
      if (listing) await updateListing(listing.id, details)
      else await createListing(userId, details, file)
      await onDone(listing ? 'Saved.' : 'Your item is live for verified residents.')
    })
  }

  return (
    <form onSubmit={submit} style={{ ...card, border: '2px solid #1F4FD8' }}>
      <h2 style={{ margin: 0, fontSize: 20 }}>{listing ? 'Edit listing' : 'Post an item'}</h2>
      {!listing && <Field label="Photo" type="file" accept="image/*" onChange={e => setFile(e.target.files[0])} />}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ flex: '2 1 240px' }}><Field label="What are you selling?" value={values.title} onChange={set('title')} maxLength={120} /></div>
        <div style={{ flex: '1 1 120px' }}><Field label="Price (€)" inputMode="decimal" value={values.price} onChange={set('price')} /></div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Category">
        {categories.map(c => {
          const on = Number(values.category_id) === c.id
          return <button key={c.id} type="button" aria-pressed={on} style={chip(on)} onClick={() => setValues(v => ({ ...v, category_id: c.id }))}>{c.name}</button>
        })}
      </div>
      <details>
        <summary style={{ cursor: 'pointer', fontWeight: 600, minHeight: 32 }}>More details (optional)</summary>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 10 }}>
          <label style={field}>Condition
            <select style={input} value={values.condition} onChange={set('condition')}>
              <option value="">Not specified</option>
              {Object.entries(CONDITIONS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label style={field}>Description
            <textarea style={{ ...input, height: 96, padding: 12 }} value={values.description} onChange={set('description')} maxLength={2000} />
          </label>
          <Field label="Brand" required={false} value={values.brand} onChange={set('brand')} maxLength={80} />
          <Field label="Size" required={false} value={values.size} onChange={set('size')} maxLength={40} />
          <Field label="Colour" required={false} value={values.color} onChange={set('color')} maxLength={40} />
          <Field label="Needs to go by" required={false} type="date" min={listing ? undefined : today()} value={values.sell_by} onChange={set('sell_by')} />
        </div>
      </details>
      <Note note={note} />
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="submit" disabled={busy} style={primary}>{busy ? 'Saving…' : listing ? 'Save changes' : 'Post it'}</button>
        <button type="button" disabled={busy} style={secondary} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

function ListingCard({ item, categoryName, userId, isAdmin, busy, act, onEdit }) {
  const mine = item.seller_id === userId
  const liked = item.likers.includes(userId)
  const extras = [item.condition && CONDITIONS[item.condition], item.brand, item.size && 'Size ' + item.size, item.color].filter(Boolean)
  const left = item.sell_by && item.status === 'active' ? daysLeft(item.sell_by) : null

  const remove = () => {
    if (window.confirm('Delete "' + item.title + '" permanently?')) act(() => deleteListing(item), 'Listing deleted.')
  }

  return (
    <article style={{ ...card, padding: 0, gap: 0, overflow: 'hidden' }}>
      <div style={{ position: 'relative', aspectRatio: '4 / 3', background: '#E7E4DA' }}>
        {item.photo && <img src={item.photo} alt={item.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        {item.status !== 'active' && <span style={{ position: 'absolute', top: 10, left: 10, background: '#33332F', color: '#fff', fontWeight: 800, fontSize: 13, padding: '5px 10px', borderRadius: 999 }}>{item.status.toUpperCase()}</span>}
        {!mine && (
          <button disabled={busy} aria-pressed={liked} aria-label={liked ? 'Remove heart' : 'I am interested'}
            onClick={() => act(() => setHeart(item.id, userId, !liked))}
            style={{ position: 'absolute', top: 10, right: 10, width: 48, height: 48, borderRadius: 999, border: 'none', background: '#fff', fontSize: 24, color: liked ? '#C4271B' : '#6B6A64' }}>
            {liked ? '♥' : '♡'}
          </button>
        )}
      </div>
      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
          <h3 style={{ margin: 0, fontSize: 18 }}>{item.title}</h3>
          <strong style={{ fontSize: 20, whiteSpace: 'nowrap' }}>{euros(item.price_cents)}</strong>
        </div>
        <div style={{ fontSize: 14, color: '#4A4A48' }}>{[categoryName, ...extras].join(' · ')}</div>
        {item.description && <div style={{ fontSize: 14 }}>{item.description}</div>}
        <div style={{ fontSize: 14, color: '#4A4A48' }}>
          {mine ? 'Listed by you' : item.seller ? <>{item.seller.full_name} · {item.seller.house} · <span style={{ color: '#0B4F2A', fontWeight: 700 }}>✓ Verified</span></> : 'Seller unavailable'}
        </div>
        {left !== null && <div style={{ fontSize: 14, fontWeight: 700, padding: '8px 10px', borderRadius: 8, background: left <= 3 ? '#FFE0DC' : '#FFE8C2', color: left <= 3 ? '#8F1B14' : '#6B3A00' }}>{left < 0 ? 'Past deadline: ' : 'Must sell by '}{fmtDate(item.sell_by)}</div>}
        {mine && <div style={{ fontSize: 14, fontWeight: 600 }}>♥ {item.likers.length}{item.likerNames.length > 0 && ': ' + item.likerNames.join(', ')}</div>}
        <div style={{ flex: 1 }} />
        {(mine || isAdmin) && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {mine && <button disabled={busy} style={secondary} onClick={() => onEdit(item)}>Edit</button>}
            {mine && item.status === 'active' && <button disabled={busy} style={secondary} onClick={() => act(() => updateListing(item.id, { status: 'sold' }), 'Marked as sold.')}>Mark sold</button>}
            {mine && item.status === 'active' && <button disabled={busy} style={secondary} onClick={() => act(() => updateListing(item.id, { status: 'withdrawn' }), 'Hidden from others.')}>Hide</button>}
            {mine && item.status !== 'active' && <button disabled={busy} style={secondary} onClick={() => act(() => updateListing(item.id, { status: 'active' }), 'Listed again.')}>List again</button>}
            <button disabled={busy} style={{ ...secondary, color: '#8F1B14' }} onClick={remove}>Delete</button>
          </div>
        )}
      </div>
    </article>
  )
}

export default function Market({ userId, isAdmin }) {
  const [data, setData] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [view, setView] = useState('all')
  const [category, setCategory] = useState(null)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null) // null: closed, 'new', or a listing
  const { busy, note, run } = useAction()

  const refresh = useCallback(async () => {
    try {
      setData(await loadListings())
      setLoadError('')
    } catch (e) {
      setLoadError('Could not load listings: ' + e.message)
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 20000)
    return () => clearInterval(timer)
  }, [refresh])

  const act = (action, message) => run(async () => { await action(); await refresh(); return message })

  if (!data) return loadError ? <Note note={{ ok: false, text: loadError }} /> : <div role="status">Loading…</div>

  const inView = data.listings.filter(l =>
    view === 'mine' ? l.seller_id === userId
      : l.status === 'active' && (view === 'all' || l.likers.includes(userId)))
  const q = query.trim().toLowerCase()
  const names = new Map(data.categories.map(c => [c.id, c.name]))
  const shown = inView
    .filter(l => (!category || l.category_id === category)
      && (!q || [l.title, l.description, l.brand, names.get(l.category_id)].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => (a.sell_by || '9999').localeCompare(b.sell_by || '9999'))

  const done = async (message) => {
    setEditing(null); setView('mine'); setCategory(null)
    await act(async () => {}, message)
  }

  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <input type="search" aria-label="Search items" placeholder="Search for anything…" value={query} onChange={e => setQuery(e.target.value)} style={{ ...input, flex: '1 1 260px' }} />
        <button style={primary} onClick={() => setEditing('new')}>+ Sell something</button>
      </div>
      {editing && <ListingForm key={editing === 'new' ? 'new' : editing.id} listing={editing === 'new' ? null : editing} categories={data.categories} userId={userId} onDone={done} onCancel={() => setEditing(null)} />}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Show">
        {[['all', 'Available'], ['saved', '♥ Saved'], ['mine', 'My listings']].map(([key, label]) => (
          <button key={key} aria-pressed={view === key} style={chip(view === key)} onClick={() => setView(key)}>{label}</button>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Category">
        {[{ id: null, name: 'All' }, ...data.categories].map(c => (
          <button key={c.id ?? 'all'} aria-pressed={category === c.id} style={chip(category === c.id)} onClick={() => setCategory(c.id)}>
            {c.name} ({c.id ? inView.filter(l => l.category_id === c.id).length : inView.length})
          </button>
        ))}
      </div>
      <Note note={loadError ? { ok: false, text: loadError } : note} />
      {shown.length === 0 && <div style={{ ...card, alignItems: 'center', color: '#4A4A48' }}>Nothing here yet.</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
        {shown.map(item => <ListingCard key={item.id} item={item} categoryName={names.get(item.category_id)} userId={userId} isAdmin={isAdmin} busy={busy} act={act} onEdit={(l) => { setEditing(l); window.scrollTo({ top: 0 }) }} />)}
      </div>
    </>
  )
}
