import { useState, useEffect, useCallback } from 'react'
import { loadListings, loadPublicListings, createListing, updateListing, deleteListing, setHeart } from './listings.js'
import { CONDITIONS, COLOURS, BRANDS, colourName, tidyBrand, catName, isIn, sizesFor, childrenOf, iconFor } from './categories.js'
import { search } from './search.js'
import { track } from './track.js'
import { CategoryPicker, Choices, MultiChoices, TURQUOISE, INK, TEAL } from './filters.jsx'
import { input, field, secondary, today, isoIn, daysUntil, fmtDate, money, useAction, Note } from './ui.jsx'

const MINT = '#DDF6EE'
const shortDate = (iso, t) => fmtDate(iso, t.locale, { weekday: 'short', day: 'numeric', month: 'short' })
const soldLabel = (iso, t) => iso ? t.soldAgo(-daysUntil(new Date(iso).toLocaleDateString('en-CA'))) : t.gone
const badge = (background, color) => ({ position: 'absolute', top: 8, left: 8, fontSize: 10, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '3px 8px', borderRadius: 999, background, color })
const group = { display: 'flex', flexDirection: 'column', gap: 6 }
const heading = { fontWeight: 600, fontSize: 14 }

function toForm(listing) {
  const l = listing || {}
  return {
    title: l.title || '', price: listing ? String(l.price_cents / 100) : '', cat: l.cat || '',
    condition: l.condition || '', color: l.color || '', brand: l.brand || '', size: l.size || '',
    description: l.description || '', sell_by: l.sell_by || '',
  }
}

// One form for posting and editing. Photo, name, price and category are required.
function ListingForm({ listing, userId, onDone, onCancel, lang, t }) {
  const [values, setValues] = useState(() => toForm(listing))
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const set = (key, value) => setValues(v => ({ ...v, [key]: value }))
  const toggle = (key) => (value) => set(key, values[key] === value ? '' : value)
  const { busy, note, run } = useAction()

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const price = values.price.trim().replace(',', '.')
  const hint = !listing && !file ? t.addPhoto
    : !values.title.trim() ? t.addName
    : !price ? t.addPrice
    : !/^[0-9]{1,5}([.][0-9]{1,2})?$/.test(price) ? t.badPrice
    : !values.cat.includes('/') ? t.pickCategory
    : ''
  const sizes = sizesFor(values.cat)

  const submit = (e) => {
    e.preventDefault()
    if (hint) return
    run(async () => {
      const details = {
        title: values.title.trim(), cat: values.cat, price_cents: Math.round(Number(price) * 100),
        condition: values.condition || null, color: values.color || null, brand: tidyBrand(values.brand) || null,
        size: sizes.includes(values.size) ? values.size : null,
        description: values.description.trim() || null, sell_by: values.sell_by || null,
      }
      if (listing) await updateListing(listing.id, details)
      else { await createListing(userId, details, file); track('listing_posted') }
      await onDone(listing ? t.saved : t.posted)
    })
  }

  return (
    <form onSubmit={submit} aria-label={listing ? t.editListing : t.postItem} style={{ background: '#fff', border: '2px solid ' + TEAL, borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>{listing ? t.editListing : t.postItem}</h2>
        <button type="button" disabled={busy} onClick={onCancel} style={secondary}>{t.cancel}</button>
      </div>
      {!listing && (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {preview && <img src={preview} alt="" style={{ width: 90, height: 120, objectFit: 'cover', borderRadius: 10 }} />}
          <label style={{ ...secondary, display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', border: '2px dashed ' + TEAL, minHeight: 56, padding: '0 20px' }}>
            📷 {file ? t.changePhoto : t.choosePhoto}
            <input type="file" accept="image/*" onChange={e => setFile(e.target.files[0] || null)} style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} />
          </label>
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        <label style={{ ...field, flex: '2 1 240px' }}>{t.whatSelling}
          <input style={input} value={values.title} maxLength={120} placeholder={t.titleExample} onChange={e => set('title', e.target.value)} />
        </label>
        <label style={{ ...field, flex: '1 1 120px' }}>{t.priceLabel}
          <input style={input} inputMode="decimal" value={values.price} placeholder="10" onChange={e => set('price', e.target.value.replace(/[^0-9.,]/g, ''))} />
        </label>
        <label style={{ ...field, flex: '1 1 180px' }}>{t.goBy}
          <input style={input} type="date" min={listing ? undefined : today()} value={values.sell_by} onChange={e => set('sell_by', e.target.value)} />
        </label>
      </div>
      <div style={group}>
        <div style={heading}>{t.category}{values.cat && ': ' + catName(values.cat, lang)}</div>
        <CategoryPicker value={values.cat} onPick={path => set('cat', path)} t={t} lang={lang} />
      </div>
      <div style={group}>
        <div style={heading}>{t.conditionOptional}</div>
        <Choices options={CONDITIONS.map(c => [c, t.conditions[c]])} value={values.condition} onPick={toggle('condition')} />
      </div>
      <div style={group}>
        <div style={heading}>{t.colourOptional}</div>
        <MultiChoices options={Object.keys(COLOURS).map(id => [id, colourName(id, lang), COLOURS[id][2]])} values={[values.color]} onToggle={toggle('color')} />
      </div>
      <label style={{ ...field, maxWidth: 320 }}>{t.brandOptional}
        <input style={input} list="brand-list" maxLength={40} value={values.brand} onChange={e => set('brand', e.target.value)} />
        <datalist id="brand-list">{BRANDS.map(b => <option key={b} value={b} />)}</datalist>
      </label>
      {sizes.length > 0 && (
        <div style={group}>
          <div style={heading}>{t.sizeOptional}</div>
          <Choices options={sizes.map(s => [s, s])} value={values.size} onPick={toggle('size')} />
        </div>
      )}
      <label style={field}>{t.descriptionOptional}
        <textarea style={{ ...input, height: 90, padding: 12, fontFamily: 'inherit' }} maxLength={2000} value={values.description} onChange={e => set('description', e.target.value)} />
      </label>
      <Note note={note} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <button type="submit" disabled={busy}
          style={{ minHeight: 52, padding: '0 28px', border: 'none', borderRadius: 12, fontWeight: 800, fontSize: 17, color: hint ? '#fff' : INK, background: hint ? '#6B6A64' : TURQUOISE }}>
          {busy ? t.saving : listing ? t.saveChanges : t.postIt}
        </button>
        <span style={{ fontSize: 14, color: '#4A4A48' }}>{hint || (!listing && t.readyToPost)}</span>
      </div>
    </form>
  )
}

function ListingCard({ item, userId, guest, onWall, isAdmin, busy, act, onEdit, onMessage, onReport, chat, showReason, lang, t }) {
  const mine = !guest && item.seller_id === userId
  const liked = item.likers.includes(userId)
  const sold = item.status === 'sold'
  const hidden = item.status === 'withdrawn'
  const left = item.sell_by && item.status === 'active' ? daysUntil(item.sell_by) : null
  const meta = [item.brand, item.size && t.size + ' ' + item.size, t.conditions[item.condition], colourName(item.color, lang)].filter(Boolean).join(' · ')
  const action = { flex: '1 1 64px', minHeight: 38, padding: '0 6px', borderRadius: 8, border: '1.5px solid #BDB9AD', background: '#fff', fontWeight: 700, fontSize: 13, color: INK }

  const change = (status, message) => () => act(() => updateListing(item.id, { status }), message)
  const remove = () => {
    if (window.confirm(t.confirmRemove(item.title))) act(() => deleteListing(item), t.removed)
  }

  return (
    <article style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0, color: sold ? '#6B6A64' : undefined }}>
      <div style={{ position: 'relative', aspectRatio: '3 / 4', borderRadius: 12, overflow: 'hidden', background: '#EAE8E1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {item.photo
          ? <img src={item.photo} alt={item.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: sold || hidden ? 'grayscale(1)' : 'none', opacity: sold || hidden ? 0.6 : 1 }} />
          : <span aria-hidden="true" style={{ fontSize: 64 }}>{iconFor(item.cat)}</span>}
        <span style={badge(sold || hidden ? '#33332F' : MINT, sold || hidden ? '#fff' : '#08503F')}>{sold ? t.sold : hidden ? t.hidden : t.available}</span>
        {left !== null && (
          <span style={{ position: 'absolute', bottom: 8, left: 8, fontSize: 12, fontWeight: 800, padding: '5px 8px', borderRadius: 8, background: left <= 2 ? '#FFE0DC' : '#FFE8C2', color: left <= 2 ? '#8F1B14' : '#6B3A00' }}>
            {left < 0 ? t.pastDeadline : t.daysLeft(left)}
          </span>
        )}
        {!mine && (!sold || liked) && (
          <button disabled={busy} onClick={() => guest ? onWall('heart') : act(async () => { await setHeart(item.id, userId, !liked); if (!liked) track('heart') })} aria-pressed={liked} aria-label={(liked ? t.removeFavourite : t.addFavourite) + item.title}
            style={{ position: 'absolute', bottom: 6, right: 6, width: 40, height: 40, borderRadius: 999, border: 'none', background: '#fff', fontSize: 21, lineHeight: 1, color: liked ? '#C4271B' : '#6B6A64', boxShadow: '0 2px 6px rgba(0,0,0,0.12)' }}>
            {liked ? '♥' : '♡'}
          </button>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 12, lineHeight: 1.4, color: '#5C5B56', overflowWrap: 'anywhere' }}>
        <h3 style={{ margin: 0, fontSize: 14, lineHeight: 1.3, color: sold ? '#55544F' : INK }}>{item.title}</h3>
        <div style={{ fontSize: 15, fontWeight: 800, color: sold ? '#55544F' : TEAL }}>{money(item.price_cents, t)}</div>
        <div>{meta || catName(item.cat, lang)}</div>
        {item.description && <div title={item.description} style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', color: '#33332F' }}>{item.description}</div>}
        <div>
          {mine ? t.yourListing : guest ? <>{t.guestSeller} <span style={{ color: TEAL, fontWeight: 800 }}>✓</span></> : item.seller ? <>{item.seller.full_name} · {item.seller.house} <span style={{ color: TEAL, fontWeight: 800 }}>✓</span></> : t.sellerGone}
        </div>
        {sold && <div>{soldLabel(item.sold_at, t)}</div>}
        {mine && item.likers.length > 0 && <div style={{ fontWeight: 700 }}>♥ {item.likers.length}{item.likerNames.length > 0 && ': ' + item.likerNames.join(', ')}</div>}
        {!mine && <button onClick={() => guest ? onWall('report') : onReport({ listing: item.id, title: item.title })} aria-label={t.report + ': ' + item.title}
          style={{ alignSelf: 'flex-start', minHeight: 32, padding: 0, border: 'none', background: 'none', fontSize: 12, color: '#6B6A64', textDecoration: 'underline' }}>⚑ {t.report}</button>}
        {showReason && !mine && (chat?.i_wrote || liked) && <div style={{ fontWeight: 700 }}>{chat?.i_wrote ? t.youMessaged : t.youHearted}</div>}
      </div>
      {(mine || isAdmin || item.status === 'active' || chat) && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
          {!mine && (item.status === 'active' || chat) && (
            <button disabled={busy} style={{ ...action, border: '1.5px solid ' + TEAL, color: TEAL }} onClick={() => guest ? onWall('message') : act(() => onMessage(item))}>{chat ? t.openChat : t.message}</button>
          )}
          {mine && <button disabled={busy} style={action} onClick={() => onEdit(item)}>{t.edit}</button>}
          {mine && item.status === 'active' && <button disabled={busy} style={{ ...action, border: 'none', background: TURQUOISE }} onClick={change('sold', t.markedSold)}>{t.markSold}</button>}
          {mine && item.status === 'active' && <button disabled={busy} style={action} onClick={change('withdrawn', t.nowHidden)}>{t.hide}</button>}
          {mine && item.status !== 'active' && <button disabled={busy} style={action} onClick={change('active', t.listedAgain)}>{t.listAgain}</button>}
          {(mine || isAdmin) && <button disabled={busy} style={{ ...action, color: '#8F1B14' }} onClick={remove}>{t.remove}</button>}
        </div>
      )}
    </article>
  )
}

export default function Market({ userId, guest, onWall, isAdmin, editing, setEditing, chats, onMessage, onReport, visible, stamp, lang, t }) {
  const [items, setItems] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [view, setView] = useState('avail')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [soonOn, setSoonOn] = useState(false)
  const [panel, setPanel] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [condition, setCondition] = useState('')
  const [size, setSize] = useState('')
  const [sort, setSort] = useState('soon')
  const [goBy, setGoBy] = useState('')
  const [colours, setColours] = useState([])
  const [brands, setBrands] = useState([])
  const { busy, note, run } = useAction()

  // Count searches (never the words typed) once someone has paused typing.
  useEffect(() => {
    if (q.trim().length < 3) return
    const timer = setTimeout(() => track('search'), 1500)
    return () => clearTimeout(timer)
  }, [q])

  const refresh = useCallback(async () => {
    try {
      setItems(guest ? await loadPublicListings() : await loadListings())
      setLoadError('')
    } catch (e) {
      setLoadError(e.message)
    }
  }, [guest])

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 20000)
    return () => clearInterval(timer)
  }, [refresh])

  // Blocking or reporting elsewhere can change what may be seen.
  useEffect(() => { if (visible) refresh() }, [visible, stamp, refresh])

  const act = (action, message) => run(async () => { await action(); await refresh(); return message })
  const clearFilters = () => { setCat(''); setMaxPrice(''); setCondition(''); setSize(''); setGoBy(''); setColours([]); setBrands([]); setPanel('') }

  if (!items) return loadError ? <Note note={{ ok: false, text: t.loadListingsFailed + loadError }} /> : <div role="status">{t.loading}</div>

  // Past deadlines sort with the items that have none.
  const urgency = (it) => it.sell_by && daysUntil(it.sell_by) >= 0 ? daysUntil(it.sell_by) : 9999
  const available = items.filter(i => i.status === 'active').sort((a, b) => urgency(a) - urgency(b))
  const leavingSoon = available.filter(i => urgency(i) <= 2)
  // This person's own chats as a buyer, by listing.
  const myChats = new Map(chats.filter(c => !c.selling).map(c => [c.listing_id, c]))
  // Sold items show only to the seller and to people who hearted or wrote about them (the database enforces this too).
  const favourites = items.filter(i => i.likers.includes(userId) || myChats.get(i.id)?.i_wrote || (i.seller_id === userId && i.status === 'sold'))
    .sort((a, b) => (a.status === 'sold') - (b.status === 'sold'))
  const mine = items.filter(i => i.seller_id === userId)
  const base = view === 'fav' ? favourites : view === 'mine' ? mine : soonOn ? leavingSoon : available

  // A size only counts while a category that has sizes is chosen.
  const sizes = sizesFor(cat)
  const activeSize = sizes.includes(size) ? size : ''
  const filtered = base.filter(i => isIn(i.cat, cat)
    && (maxPrice === '' || i.price_cents <= Number(maxPrice) * 100)
    && (!condition || i.condition === condition)
    && (!activeSize || i.size === activeSize)
    && (!colours.length || colours.includes(i.color))
    && (!brands.length || brands.includes((i.brand || '').toLowerCase()))
    && (!goBy || (i.status === 'active' && urgency(i) <= daysUntil(goBy))))
  // Typos and similar words are handled in search.js; best matches come first.
  const { results: shown, corrected } = search(filtered, q, items)
  if (sort === 'soon' && goBy) shown.sort((a, b) => urgency(a) - urgency(b))
  if (sort === 'newest') shown.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
  if (sort === 'cheap') shown.sort((a, b) => a.price_cents - b.price_cents)
  if (sort === 'dear') shown.sort((a, b) => b.price_cents - a.price_cents)

  // Several colours or brands can be on at once.
  const toggle = (setList) => (value) => setList(list => list.includes(value) ? list.filter(x => x !== value) : [...list, value])
  // Offer the brands that are actually listed, plus any still selected.
  const brandNames = new Map(items.filter(i => i.brand).map(i => [i.brand.toLowerCase(), i.brand]))
  const brandOptions = [...brandNames].filter(([key]) => brands.includes(key) || base.some(i => (i.brand || '').toLowerCase() === key))
    .sort((a, b) => a[1].localeCompare(b[1]))
  const colourOptions = Object.keys(COLOURS).map(id => [id, colourName(id, lang), COLOURS[id][2]])
  // Choosing a date also puts the most urgent items first.
  const pickGoBy = (date) => { setGoBy(date); setSort('soon'); setPanel('') }
  const priceOptions = [['', t.anyPrice], ...['10', '20', '50'].map(n => [n, t.upTo(t.price(n))])]
  const conditionOptions = [['', t.anyCondition], ...CONDITIONS.map(c => [c, t.conditions[c]])]
  const sortOptions = ['soon', 'newest', 'cheap', 'dear'].map(s => [s, t.sorts[s]])
  const filterMenus = [
    ['category', t.category, cat],
    ['goby', t.mustGoBy, goBy],
    ['price', t.priceFilter, maxPrice],
    ['condition', t.condition, condition],
    ...(sizes.length ? [['size', t.size, activeSize]] : []),
    ['colour', t.colour, colours.length > 0],
    ['brand', t.brand, brands.length > 0],
    ['sort', t.sortBy, sort !== 'soon'],
  ]
  const activeFilters = [
    cat && [catName(cat, lang), () => { setCat(''); setPanel('') }],
    maxPrice && [t.upTo(t.price(maxPrice)), () => setMaxPrice('')],
    condition && [t.conditions[condition], () => setCondition('')],
    activeSize && [t.size + ' ' + activeSize, () => setSize('')],
    goBy && [t.byDate(shortDate(goBy, t)), () => setGoBy('')],
    ...colours.map(c => [colourName(c, lang), () => toggle(setColours)(c)]),
    ...brands.map(b => [brandNames.get(b) || b, () => toggle(setBrands)(b)]),
  ].filter(Boolean)

  const done = async (message) => {
    setEditing(null); setView('mine'); setSort('soon'); setSoonOn(false); setQ(''); clearFilters()
    await act(async () => {}, message)
  }

  return (
    <section aria-label={t.market} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {editing && <ListingForm key={editing === 'new' ? 'new' : editing.id} listing={editing === 'new' ? null : editing} userId={userId} onDone={done} onCancel={() => setEditing(null)} lang={lang} t={t} />}
      <Note note={loadError ? { ok: false, text: t.loadListingsFailed + loadError } : note} />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <label style={{ flex: '1 1 280px', display: 'flex' }}>
          <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>{t.searchLabel}</span>
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t.searchHint} style={{ ...input, width: '100%', borderRadius: 12 }} />
        </label>
        <div role="group" aria-label={t.status} style={{ display: 'flex', flexWrap: 'wrap', background: '#E7E4DA', borderRadius: 12, padding: 4, gap: 4 }}>
          {[['avail', t.tabAvailable], ['fav', t.tabFavourites], ['mine', t.tabMine]].filter(([v]) => !guest || v === 'avail').map(([v, label]) => (
            <button key={v} onClick={() => { setView(v); clearFilters(); setSoonOn(false); setSort('soon') }} aria-pressed={view === v}
              style={{ minHeight: 44, padding: '0 12px', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 15, background: view === v ? (v === 'avail' ? TEAL : '#33332F') : 'transparent', color: view === v ? '#fff' : '#33332F' }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === 'avail' && (
        <button onClick={() => { setSoonOn(on => !on); clearFilters() }} aria-pressed={soonOn}
          style={{ alignSelf: 'flex-start', minHeight: 48, padding: '0 18px', borderRadius: 12, border: '2px solid #8F1B14', fontWeight: 800, fontSize: 16, display: 'inline-flex', alignItems: 'center', gap: 10, background: soonOn ? '#8F1B14' : '#FFE0DC', color: soonOn ? '#fff' : '#8F1B14' }}>
          {t.leavingSoon}
          <span style={{ background: '#fff', color: '#8F1B14', borderRadius: 999, fontSize: 14, padding: '1px 9px' }}>{leavingSoon.length}</span>
          {soonOn && <span aria-hidden="true">✕</span>}
        </button>
      )}

      <div role="group" aria-label={t.filters} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {filterMenus.map(([key, label, active]) => (
          <button key={key} data-menu={key} onClick={() => setPanel(p => p === key ? '' : key)} aria-expanded={panel === key}
            style={{ minHeight: 44, padding: '0 14px', borderRadius: 999, fontWeight: 700, fontSize: 15, border: '1.5px solid ' + (active || panel === key ? TEAL : '#BDB9AD'), background: active ? TURQUOISE : '#fff', color: INK }}>
            {label} <span aria-hidden="true">{panel === key ? '▴' : '▾'}</span>
          </button>
        ))}
      </div>

      {panel && (
        <div id="filter-panel" style={{ background: '#fff', border: '1px solid #E1DED5', borderRadius: 16, padding: 14 }}>
          {panel === 'category' && (
            <CategoryPicker value={cat} t={t} lang={lang}
              countFor={path => base.filter(i => isIn(i.cat, path)).length}
              onPick={path => { setCat(path); if (path && !childrenOf(path).length) setPanel('') }} />
          )}
          {panel === 'goby' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Choices options={[['', t.anyDate], ...[7, 14, 30].map(n => [isoIn(n), t.withinDays(n)])]} value={goBy} onPick={pickGoBy} />
              <label style={{ ...field, maxWidth: 240 }}>{t.pickDate}
                <input type="date" defaultValue={goBy} min={today()} onChange={e => { if (e.target.value >= today()) pickGoBy(e.target.value) }} style={input} />
              </label>
            </div>
          )}
          {panel === 'price' && <Choices options={priceOptions} value={maxPrice} onPick={v => { setMaxPrice(v); setPanel('') }} />}
          {panel === 'condition' && <Choices options={conditionOptions} value={condition} onPick={v => { setCondition(v); setPanel('') }} />}
          {panel === 'size' && <Choices options={[['', t.anySize], ...sizes.map(s => [s, s])]} value={activeSize} onPick={v => { setSize(v); setPanel('') }} />}
          {panel === 'colour' && <MultiChoices options={colourOptions} values={colours} onToggle={toggle(setColours)} onDone={() => setPanel('')} doneLabel={t.done} />}
          {panel === 'brand' && <MultiChoices options={brandOptions} values={brands} onToggle={toggle(setBrands)} onDone={() => setPanel('')} doneLabel={t.done} />}
          {panel === 'sort' && <Choices options={sortOptions} value={sort} onPick={v => { setSort(v); setPanel('') }} />}
        </div>
      )}

      {activeFilters.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {activeFilters.map(([label, removeFilter]) => (
            <button key={label} onClick={removeFilter} aria-label={t.removeFilter + label}
              style={{ minHeight: 40, padding: '0 12px', borderRadius: 999, border: '1px solid #BDB9AD', background: '#E7E4DA', color: INK, fontWeight: 600, fontSize: 14 }}>
              {label} ✕
            </button>
          ))}
          <button onClick={clearFilters} style={{ minHeight: 40, border: 'none', background: 'none', color: TEAL, fontWeight: 700, fontSize: 14 }}>{t.clearFilters}</button>
        </div>
      )}

      <div style={{ fontSize: 14, color: '#4A4A48' }}>
        {t.itemCount(shown.length, cat ? catName(cat, lang) : '')}{' · '}
        {view === 'fav' ? t.aboutFavourites
          : view === 'mine' ? t.aboutMine
          : soonOn ? t.aboutSoon
          : sort === 'soon' && q.trim() && !goBy ? t.aboutSearch
          : sort === 'soon' ? t.aboutAvailable : t.sorts[sort].toLowerCase()}
      </div>

      {corrected && shown.length > 0 && <div role="status" style={{ fontSize: 15, fontWeight: 700 }}>{t.showingFor(corrected)}</div>}

      {shown.length === 0 && (
        <div style={{ background: '#fff', border: '1px dashed #BDB9AD', borderRadius: 16, padding: '40px 20px', textAlign: 'center', color: '#4A4A48' }}>
          <div style={{ fontWeight: 700, fontSize: 18, color: '#1B1B1A' }}>{t.nothing}</div>
          <div style={{ marginTop: 6 }}>{view === 'fav' && !favourites.length ? t.tapHeart : t.tryOther}</div>
        </div>
      )}

      <div className="listing-grid">
        {shown.map(item => (
          <ListingCard key={item.id} item={item} userId={userId} guest={guest} onWall={onWall} isAdmin={isAdmin} busy={busy} act={act} showReason={view === 'fav'} lang={lang} t={t} onMessage={onMessage} onReport={onReport} chat={myChats.get(item.id)}
            onEdit={(l) => { setEditing(l); window.scrollTo({ top: 0 }) }} />
        ))}
      </div>
    </section>
  )
}
