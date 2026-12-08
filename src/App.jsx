import { useState, useCallback, useEffect } from 'react'
import { isConfigured, loadMarket, postItem, buyItem, findOrCreateThread, sendMessage } from './db.js'
import { STRINGS, readLang, saveLang } from './i18n.js'
import { CONDITIONS, COLOURS, BRANDS, colourName, tidyBrand, catName, isIn, sizesFor, childrenOf } from './categories.js'
import { search } from './search.js'
import { HELP } from './help.js'
import Landing from './Landing.jsx'
import { CategoryPicker, Choices, MultiChoices, TURQUOISE, INK, TEAL } from './filters.jsx'

const MINT = '#DDF6EE'
const TODAY = new Date(new Date().setHours(0, 0, 0, 0))
const NAMES = { lea: 'Léa', tomas: 'Tomás', aiko: 'Aiko' }

function daysLeft(iso) {
  return Math.round((new Date(iso + 'T00:00:00') - TODAY) / 86400000)
}
// The date n days from today, as YYYY-MM-DD in the visitor's own time zone.
function isoIn(n) {
  const d = new Date(TODAY)
  d.setDate(d.getDate() + n)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-')
}
function fmtDate(iso, locale) {
  return new Date(iso + 'T00:00:00').toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })
}
function soldLabel(iso, t) {
  if (!iso) return t.gone
  const days = Math.round((TODAY - new Date(iso).setHours(0, 0, 0, 0)) / 86400000)
  return t.soldAgo(days)
}
const FAVOURITES_KEY = 'ciup-favourites'
function readHearts() {
  try { return JSON.parse(localStorage.getItem(FAVOURITES_KEY)) || { ids: [] } } catch { return { ids: [] } }
}
function statusBadge(sold) {
  return { fontSize: 13, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '5px 10px', borderRadius: 999, background: sold ? '#33332F' : MINT, color: sold ? '#fff' : '#08503F' }
}

// The welcome page shows until the visitor has gone into the market once.
const INTRO_KEY = 'ciup-seen-intro'
function seenIntro() {
  try { return localStorage.getItem(INTRO_KEY) === '1' } catch { return false }
}

// The test has no login: every visitor uses the same demo resident.
const me = 'lea'

export default function App() {
  const [tab, setTab]             = useState(() => seenIntro() ? 'market' : 'home')
  const [cat, setCat]             = useState('')
  const [view, setView]           = useState('avail')
  const [q, setQ]                 = useState('')
  const [sellOpen, setSellOpen]   = useState(false)
  const [confirmId, setConfirmId] = useState(null)
  const [toast, setToast]         = useState(null)
  const [activeThread, setActiveThread] = useState(null)
  const [chatDraft, setChatDraft] = useState('')
  const [dTitle, setDTitle]       = useState('')
  const [dPrice, setDPrice]       = useState('')
  const [dDeadline, setDDeadline] = useState('')
  const [dCat, setDCat]           = useState('')
  const [items, setItems]         = useState([])
  const [threads, setThreads]     = useState([])
  const [loading, setLoading]     = useState(isConfigured)
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy]           = useState(false)
  const [soonOn, setSoonOn]       = useState(false)
  const [panel, setPanel]         = useState('')
  const [maxPrice, setMaxPrice]   = useState('')
  const [condition, setCondition] = useState('')
  const [size, setSize]           = useState('')
  const [sort, setSort]           = useState('soon')
  const [goBy, setGoBy]           = useState('')
  const [colours, setColours]     = useState([])
  const [brands, setBrands]       = useState([])
  const [dColour, setDColour]     = useState('')
  const [dBrand, setDBrand]       = useState('')
  const [dCondition, setDCondition] = useState('')
  const [dSize, setDSize]         = useState('')
  const [hearts, setHearts]       = useState(readHearts)
  const [lang, setLang]           = useState(readLang)
  const t = STRINGS[lang]
  const help = HELP[lang]

  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const chooseLang = (next) => { setLang(next); saveLang(next) }
  const enter = (selling) => {
    try { localStorage.setItem(INTRO_KEY, '1') } catch { /* storage blocked */ }
    setSellOpen(selling)
    setTab('market')
    window.scrollTo(0, 0)
  }

  const flash = useCallback((text) => {
    setToast({ text })
    setTimeout(() => setToast(null), 3500)
  }, [])

  const refresh = useCallback(async () => {
    try {
      const data = await loadMarket()
      setItems(data.items)
      setThreads(data.threads)
      setLoadError('')
    } catch (e) {
      console.error(e)
      setLoadError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  // Poll so other people's listings and messages show up without a reload.
  useEffect(() => {
    if (!isConfigured) return
    refresh()
    const timer = setInterval(refresh, 5000)
    return () => clearInterval(timer)
  }, [refresh])

  const run = async (action) => {
    if (busy) return
    setBusy(true)
    try {
      await action()
      await refresh()
    } catch (e) {
      console.error(e)
      flash(t => t.failed + e.message)
    } finally {
      setBusy(false)
    }
  }

  const myThreads = threads.filter(th => {
    const it = items.find(i => i.id === th.itemId)
    return it && (th.buyer === me || it.seller === me)
  })

  const openChat = (it) => run(async () => {
    const buyer = it.seller === me ? it.buyer : me
    const id = await findOrCreateThread(it.id, buyer)
    setActiveThread(id)
    setTab('messages')
  })

  const sendMsg = () => {
    const text = chatDraft.trim()
    if (!text || !at) return
    run(async () => {
      await sendMessage(at.id, me, text)
      setChatDraft('')
    })
  }

  const post = () => {
    if (!ready) return
    run(async () => {
      await postItem({ title: dTitle.trim(), cat: dCat, price: Number(dPrice), seller: me, deadline: dDeadline, condition: dCondition, size: sizesFor(dCat).includes(dSize) ? dSize : '', color: dColour, brand: tidyBrand(dBrand) })
      setSellOpen(false); setDTitle(''); setDPrice(''); setDDeadline(''); setDCat(''); setDCondition(''); setDSize(''); setDColour(''); setDBrand(''); clearFilters(); setView('avail'); setSoonOn(false)
      flash(t => t.posted)
    })
  }

  const buy = (it) => run(async () => {
    const bought = await buyItem(it.id, me)
    setConfirmId(null)
    flash(t => bought
      ? t.bought(it.title, NAMES[it.seller])
      : t.justTaken(it.title))
  })

  // Hearts are kept in this browser. Resetting the demo data changes "round" and clears them.
  const round = items.reduce((first, i) => !first || i.created_at < first ? i.created_at : first, '')
  const likedIds = hearts.round === round ? hearts.ids : []
  const toggleHeart = (id) => {
    const next = { round, ids: likedIds.includes(id) ? likedIds.filter(x => x !== id) : [...likedIds, id] }
    setHearts(next)
    try { localStorage.setItem(FAVOURITES_KEY, JSON.stringify(next)) } catch { /* storage blocked */ }
  }
  const contacted = (it) => myThreads.some(th => th.itemId === it.id && th.msgs.some(m => m.from === me))
  // Sold items show only to people involved: own listings, hearted, messaged about or bought.
  const isFavourite = (it) => likedIds.includes(it.id) || contacted(it) || it.buyer === me || (it.seller === me && it.status === 'sold')

  // Past deadlines sort with the items that have none.
  const urgency = (it) => it.deadline && daysLeft(it.deadline) >= 0 ? daysLeft(it.deadline) : 9999
  const available = items.filter(i => i.status === 'avail').sort((a, b) => urgency(a) - urgency(b))
  const leavingSoon = available.filter(i => urgency(i) <= 2)
  const favourites = items.filter(isFavourite).sort((a, b) => (a.status === 'sold') - (b.status === 'sold'))
  const base = view === 'fav' ? favourites : soonOn ? leavingSoon : available
  // A size only counts while a category that has sizes is chosen.
  const sizes = sizesFor(cat)
  const activeSize = sizes.includes(size) ? size : ''
  const filtered = base.filter(i => isIn(i.cat, cat)
    && (maxPrice === '' || i.price <= Number(maxPrice))
    && (!condition || i.condition === condition)
    && (!activeSize || i.size === activeSize)
    && (!colours.length || colours.includes(i.color))
    && (!brands.length || brands.includes((i.brand || '').toLowerCase()))
    && (!goBy || (i.status === 'avail' && urgency(i) <= daysLeft(goBy))))
  // Typos and similar words are handled in search.js; best matches come first.
  const { results: shown, corrected } = search(filtered, q, items)
  if (sort === 'soon' && goBy) shown.sort((a, b) => urgency(a) - urgency(b))
  if (sort === 'newest') shown.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
  if (sort === 'cheap') shown.sort((a, b) => a.price - b.price)
  if (sort === 'dear') shown.sort((a, b) => b.price - a.price)

  const clearFilters = () => { setCat(''); setMaxPrice(''); setCondition(''); setSize(''); setGoBy(''); setColours([]); setBrands([]); setPanel('') }
  // Several colours or brands can be on at once.
  const toggle = (setList) => (value) => setList(list => list.includes(value) ? list.filter(x => x !== value) : [...list, value])
  // Offer the brands that are actually listed, plus any still selected.
  const brandNames = new Map(items.filter(i => i.brand).map(i => [i.brand.toLowerCase(), i.brand]))
  const brandOptions = [...brandNames].filter(([key]) => brands.includes(key) || base.some(i => (i.brand || '').toLowerCase() === key))
    .sort((a, b) => a[1].localeCompare(b[1]))
  const colourOptions = Object.keys(COLOURS).map(id => [id, colourName(id, lang), COLOURS[id][2]])
  // Choosing a date also puts the most urgent items first.
  const pickGoBy = (date) => { setGoBy(date); setSort('soon'); setPanel('') }
  const byLabel = goBy && t.byDate(fmtDate(goBy, t.locale))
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
    goBy && [byLabel, () => setGoBy('')],
    ...colours.map(c => [colourName(c, lang), () => toggle(setColours)(c)]),
    ...brands.map(b => [brandNames.get(b) || b, () => toggle(setBrands)(b)]),
  ].filter(Boolean)

  const dCatOk = dCat.includes('/')
  const ready = dTitle.trim() && dPrice.trim() && dCatOk
  const postHint = !dTitle.trim() ? t.addName : !dPrice.trim() ? t.addPrice : !dCatOk ? t.pickCategory : t.readyToPost

  const at = myThreads.find(th => th.id === activeThread)

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#F6F4EE' }}>

      <div style={{ background: INK, color: '#fff', padding: '4px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontSize: 13 }}>
        <span>{t.testBanner}</span>
        <div role="group" aria-label={t.language} style={{ display: 'flex', gap: 4 }}>
          {[['en', 'EN', 'English'], ['fr', 'FR', 'Français']].map(([code, short, full]) => (
            <button key={code} onClick={() => chooseLang(code)} aria-pressed={lang === code} aria-label={full} lang={code}
              style={{ minWidth: 48, minHeight: 40, border: '1.5px solid ' + (lang === code ? TURQUOISE : '#6B6A64'), borderRadius: 8, fontWeight: 800, fontSize: 14, background: lang === code ? TURQUOISE : 'transparent', color: lang === code ? INK : '#fff' }}>
              {short}
            </button>
          ))}
        </div>
      </div>

      {tab === 'home' && <Landing lang={lang} onBrowse={() => enter(false)} onSell={() => enter(true)} />}

      {tab !== 'home' && (<>
      {/* Header */}
      <header style={{ background: TURQUOISE, padding: '12px 20px', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <button onClick={() => { setTab('home'); setSellOpen(false); window.scrollTo(0, 0) }} style={{ border: 'none', background: '#fff', borderRadius: 14, padding: '4px 10px' }}>
          <img src="/logo.svg" alt="Csifacile" width="141" height="72" style={{ display: 'block' }} />
        </button>
        <nav style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} aria-label={t.sections}>
          {[['market', t.market], ['messages', t.messages]].map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} aria-pressed={tab === key}
              style={{ minHeight: 44, padding: '0 18px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 8, background: tab === key ? '#fff' : 'transparent', color: INK }}>
              {label}
              {key === 'messages' && (
                <span style={{ background: INK, color: '#fff', borderRadius: 999, fontSize: 13, padding: '1px 8px', minWidth: 12, textAlign: 'center' }}>{myThreads.length}</span>
              )}
            </button>
          ))}
          <button onClick={() => { setTab('help'); setSellOpen(false) }} aria-pressed={tab === 'help'} aria-label={help.button} title={help.button}
            style={{ width: 44, height: 44, borderRadius: 999, border: '2px solid ' + INK, fontWeight: 800, fontSize: 20, background: tab === 'help' ? INK : 'transparent', color: tab === 'help' ? '#fff' : INK }}>
            ?
          </button>
        </nav>
        <button onClick={() => { setSellOpen(o => !o); setTab('market') }}
          style={{ minHeight: 48, padding: '0 22px', border: 'none', borderRadius: 12, background: INK, color: '#fff', fontWeight: 700, fontSize: 16 }}>
          {t.sell}
        </button>
      </header>

      <main style={{ flex: 1, width: '100%', maxWidth: 1180, margin: '0 auto', boxSizing: 'border-box', padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>

        {toast && (
          <div role="status" style={{ background: TEAL, color: '#fff', padding: '12px 16px', borderRadius: 12, fontWeight: 600, fontSize: 15 }}>{toast.text(t)}</div>
        )}

        {(!isConfigured || loadError) && (
          <div role="alert" style={{ background: '#FFE0DC', color: '#8F1B14', padding: '12px 16px', borderRadius: 12, fontWeight: 600, fontSize: 15 }}>
            {isConfigured ? t.loadFailed + loadError : t.notConfigured}
          </div>
        )}

        {loading && <div role="status" style={{ fontSize: 15, color: '#4A4A48' }}>{t.loading}</div>}

        {/* Sell panel */}
        {sellOpen && (
          <section aria-label={t.postItem} style={{ background: '#fff', border: '2px solid ' + TEAL, borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>{t.postItem}</h2>
              <button onClick={() => setSellOpen(false)} style={{ minHeight: 44, padding: '0 14px', border: '1px solid #BDB9AD', borderRadius: 10, background: '#fff', fontWeight: 600, color: '#1B1B1A' }}>{t.cancel}</button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
              <label style={{ flex: '2 1 240px', display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }}>
                {t.whatSelling}
                <input type="text" value={dTitle} onChange={e => setDTitle(e.target.value)} placeholder={t.titleExample}
                  style={{ height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16 }} />
              </label>
              <label style={{ flex: '1 1 120px', display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }}>
                {t.priceLabel}
                <input type="text" inputMode="numeric" value={dPrice} onChange={e => setDPrice(e.target.value.replace(/[^0-9]/g, ''))} placeholder="10"
                  style={{ height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16 }} />
              </label>
              <label style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }}>
                {t.goBy}
                <input type="date" value={dDeadline} onChange={e => setDDeadline(e.target.value)}
                  style={{ height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16 }} />
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{t.category}{dCat && ': ' + catName(dCat, lang)}</div>
              <CategoryPicker value={dCat} onPick={setDCat} t={t} lang={lang} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{t.conditionOptional}</div>
              <Choices options={CONDITIONS.map(c => [c, t.conditions[c]])} value={dCondition} onPick={c => setDCondition(c === dCondition ? '' : c)} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{t.colourOptional}</div>
              <MultiChoices options={colourOptions} values={[dColour]} onToggle={c => setDColour(c === dColour ? '' : c)} />
            </div>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14, maxWidth: 320 }}>
              {t.brandOptional}
              <input type="text" list="brand-list" maxLength={40} value={dBrand} onChange={e => setDBrand(e.target.value)}
                style={{ height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16 }} />
              <datalist id="brand-list">{BRANDS.map(b => <option key={b} value={b} />)}</datalist>
            </label>
            {sizesFor(dCat).length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{t.sizeOptional}</div>
                <Choices options={sizesFor(dCat).map(s => [s, s])} value={dSize} onPick={s => setDSize(s === dSize ? '' : s)} />
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <button
                onClick={post}
                disabled={busy}
                style={{ minHeight: 52, padding: '0 28px', border: 'none', borderRadius: 12, fontWeight: 800, fontSize: 17, color: ready ? INK : '#fff', background: ready ? TURQUOISE : '#6B6A64', cursor: ready ? 'pointer' : 'default' }}>
                {t.postIt}
              </button>
              <span style={{ fontSize: 14, color: '#4A4A48' }}>{postHint}</span>
            </div>
          </section>
        )}

        {/* Market */}
        {tab === 'market' && (
          <section aria-label={t.market} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <label style={{ flex: '1 1 280px', display: 'flex' }}>
                <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>{t.searchLabel}</span>
                <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t.searchHint}
                  style={{ width: '100%', height: 48, border: '1px solid #8C887B', borderRadius: 12, padding: '0 14px', fontSize: 16, background: '#fff' }} />
              </label>
              <div role="group" aria-label={t.status} style={{ display: 'flex', flexWrap: 'wrap', background: '#E7E4DA', borderRadius: 12, padding: 4, gap: 4 }}>
                {[['avail', t.tabAvailable], ['fav', t.tabFavourites]].map(([v, label]) => (
                  <button key={v} onClick={() => { setView(v); clearFilters(); setSoonOn(false) }} aria-pressed={view === v}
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
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14, maxWidth: 240 }}>
                      {t.pickDate}
                      <input type="date" defaultValue={goBy} min={isoIn(0)} onChange={e => { if (e.target.value >= isoIn(0)) pickGoBy(e.target.value) }}
                        style={{ height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16 }} />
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
                {activeFilters.map(([label, remove]) => (
                  <button key={label} onClick={remove} aria-label={t.removeFilter + label}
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
                : soonOn ? t.aboutSoon
                : sort === 'soon' && q.trim() && !goBy ? t.aboutSearch
                : sort === 'soon' ? t.aboutAvailable : t.sorts[sort].toLowerCase()}
            </div>

            {corrected && shown.length > 0 && (
              <div role="status" style={{ fontSize: 15, fontWeight: 700 }}>{t.showingFor(corrected)}</div>
            )}

            {shown.length === 0 && (
              <div style={{ background: '#fff', border: '1px dashed #BDB9AD', borderRadius: 16, padding: '40px 20px', textAlign: 'center', color: '#4A4A48' }}>
                <div style={{ fontWeight: 700, fontSize: 18, color: '#1B1B1A' }}>{t.nothing}</div>
                <div style={{ marginTop: 6 }}>{view === 'fav' && !favourites.length ? t.tapHeart : t.tryOther}</div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
              {shown.map(it => {
                const sold = it.status === 'sold'
                const mine = it.seller === me
                const confirming = confirmId === it.id
                const liked = likedIds.includes(it.id)
                const hasChat = myThreads.some(th => th.itemId === it.id)
                const reason = view !== 'fav' || mine || it.buyer === me ? '' : contacted(it) ? t.youMessaged : t.youHearted
                let hasDeadline = !!it.deadline && !sold
                let deadlineLabel = '', deadlineStyle = {}
                if (hasDeadline) {
                  const d = daysLeft(it.deadline)
                  deadlineLabel = d < 0 ? t.pastDeadline : t.daysLeft(d)
                  deadlineStyle = { fontSize: 14, fontWeight: 700, padding: '8px 10px', borderRadius: 8, background: d <= 2 ? '#FFE0DC' : '#FFE8C2', color: d <= 2 ? '#8F1B14' : '#6B3A00' }
                }
                return (
                  <article key={it.id} style={{ background: sold ? '#ECEBE6' : '#fff', borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid #E1DED5', color: sold ? '#55544F' : undefined }}>
                    <div style={{ height: 110, boxSizing: 'border-box', padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', background: sold ? '#D9D7CF' : '#EFEFEC', color: sold ? '#33332F' : INK }}>
                      <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.02em', opacity: 0.9 }}>{catName(it.cat, lang)}</span>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                        <span style={statusBadge(sold)}>{sold ? t.sold : t.available}</span>
                        {!mine && (!sold || liked) && (
                          <button onClick={() => toggleHeart(it.id)} aria-pressed={liked} aria-label={(liked ? t.removeFavourite : t.addFavourite) + it.title}
                            style={{ width: 46, height: 46, borderRadius: 999, border: 'none', background: '#fff', fontSize: 24, lineHeight: 1, color: liked ? '#C4271B' : '#6B6A64' }}>
                            {liked ? '♥' : '♡'}
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
                        <h3 style={{ margin: 0, fontSize: 18, lineHeight: 1.25 }}>{it.title}</h3>
                        <div style={{ fontWeight: 800, fontSize: 20, whiteSpace: 'nowrap' }}>{t.price(it.price)}</div>
                      </div>
                      <div style={{ fontSize: 14, color: '#4A4A48' }}>
                        {sold
                          ? (mine ? t.youSoldTo(NAMES[it.buyer]) : it.buyer === me ? t.youBoughtFrom(NAMES[it.seller]) : soldLabel(it.sold_at, t))
                          : (mine ? t.yourListing : t.seller(NAMES[it.seller]))}
                      </div>
                      {(it.size || it.condition || it.color || it.brand) && (
                        <div style={{ fontSize: 14, color: '#4A4A48' }}>{[it.brand, colourName(it.color, lang), it.size && t.size + ' ' + it.size, t.conditions[it.condition]].filter(Boolean).join(' · ')}</div>
                      )}
                      {reason && <div style={{ fontSize: 13, fontWeight: 700 }}>{reason}</div>}
                      {hasDeadline && <div style={deadlineStyle}>{deadlineLabel}</div>}
                      <div style={{ flex: 1 }} />
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {!sold && !mine && (
                          <>
                            <button onClick={() => openChat(it)} style={{ flex: '1 1 110px', minHeight: 46, border: '1.5px solid ' + TEAL, borderRadius: 10, background: '#fff', color: TEAL, fontWeight: 700, fontSize: 15 }}>{t.message}</button>
                            <button
                              onClick={() => confirming ? buy(it) : setConfirmId(it.id)}
                              disabled={busy}
                              style={{ flex: '1 1 110px', minHeight: 46, border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 15, color: confirming ? '#fff' : INK, background: confirming ? TEAL : TURQUOISE }}>
                              {confirming ? t.confirmBuy(t.price(it.price)) : t.buy}
                            </button>
                          </>
                        )}
                        {!sold && mine && (
                          <div style={{ flex: 1, minHeight: 46, display: 'flex', alignItems: 'center', fontSize: 14, fontWeight: 600, color: '#4A4A48' }}>{t.thisIsYours}</div>
                        )}
                        {sold && hasChat && (
                          <button onClick={() => openChat(it)} style={{ flex: 1, minHeight: 46, border: '1.5px solid #6B6A64', borderRadius: 10, background: '#fff', color: '#33332F', fontWeight: 700, fontSize: 15 }}>{t.openChat}</button>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )}

        {/* Questions and answers */}
        {tab === 'help' && (
          <section aria-label={help.title} style={{ width: '100%', maxWidth: 720, alignSelf: 'center', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button onClick={() => setTab('market')} style={{ alignSelf: 'flex-start', minHeight: 44, padding: 0, border: 'none', background: 'none', color: TEAL, fontWeight: 700, fontSize: 15 }}>{help.back}</button>
            <h1 style={{ margin: '0 0 6px', fontSize: 26 }}>{help.title}</h1>
            {help.questions.map(([question, answer], i) => (
              <details key={question} open={i < 2} style={{ background: '#fff', border: '1px solid #E1DED5', borderRadius: 12, padding: '0 16px' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 16, padding: '14px 0' }}>{question}</summary>
                <p style={{ margin: '0 0 14px', fontSize: 15, lineHeight: 1.55, color: '#33332F' }}>{answer}</p>
              </details>
            ))}
          </section>
        )}

        {/* Messages */}
        {tab === 'messages' && (
          <section aria-label={t.messages} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ flex: '1 1 280px', maxWidth: '100%', background: '#fff', border: '1px solid #E1DED5', borderRadius: 16, overflow: 'hidden' }}>
              <h2 style={{ margin: 0, padding: '14px 16px', fontSize: 18, borderBottom: '1px solid #E1DED5' }}>{t.yourChats}</h2>
              {myThreads.length === 0 && (
                <div style={{ padding: '24px 16px', color: '#4A4A48', fontSize: 15 }}>{t.noChats}</div>
              )}
              {myThreads.map(th => {
                const it = items.find(i => i.id === th.itemId)
                const otherK = th.buyer === me ? it.seller : th.buyer
                const last = th.msgs.length ? th.msgs[th.msgs.length - 1].text : t.noMessages
                const on = activeThread === th.id
                return (
                  <button key={th.id} onClick={() => setActiveThread(th.id)} aria-pressed={on}
                    style={{ width: '100%', boxSizing: 'border-box', textAlign: 'left', border: 'none', borderBottom: '1px solid #EEECE4', padding: '12px 16px', minHeight: 64, display: 'flex', flexDirection: 'column', gap: 2, color: '#1B1B1A', background: on ? MINT : '#fff' }}>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{it.title}</span>
                    <span style={{ fontSize: 13, color: '#4A4A48' }}>{t.chatRole(NAMES[otherK], th.buyer === me)}</span>
                    <span style={{ fontSize: 14, color: '#33332F', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{last}</span>
                  </button>
                )
              })}
            </div>

            <div style={{ flex: '2 1 420px', minWidth: 0, background: '#fff', border: '1px solid #E1DED5', borderRadius: 16, display: 'flex', flexDirection: 'column', minHeight: 420 }}>
              {!at && (
                <div style={{ padding: '40px 20px', color: '#4A4A48', textAlign: 'center', margin: 'auto' }}>{t.pickChat}</div>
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
                        <div style={{ fontSize: 13, color: '#4A4A48' }}>{t.chatWith(NAMES[otherK])} · {t.price(it.price)}</div>
                      </div>
                      <span style={statusBadge(sold)}>{sold ? t.sold : t.available}</span>
                    </div>
                    <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 8, background: '#FAF9F5' }}>
                      {at.msgs.length === 0
                        ? <div style={{ display: 'flex', justifyContent: 'center' }}><div style={{ fontSize: 14, color: '#4A4A48' }}>{t.sayHi(NAMES[otherK])}</div></div>
                        : at.msgs.map((m, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: m.from === me ? 'flex-end' : 'flex-start' }}>
                            <div style={{ maxWidth: '78%', padding: '10px 14px', borderRadius: 14, fontSize: 15, lineHeight: 1.4, background: m.from === me ? TURQUOISE : '#fff', color: INK, border: m.from === me ? 'none' : '1px solid #E1DED5' }}>{m.text}</div>
                          </div>
                        ))
                      }
                    </div>
                    <div style={{ padding: 12, borderTop: '1px solid #E1DED5', display: 'flex', gap: 8 }}>
                      <label style={{ flex: 1, display: 'flex' }}>
                        <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>{t.message}</span>
                        <input type="text" value={chatDraft} onChange={e => setChatDraft(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') sendMsg() }}
                          placeholder={t.writeMessage}
                          style={{ width: '100%', height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16 }} />
                      </label>
                      <button onClick={sendMsg} style={{ minHeight: 48, padding: '0 20px', border: 'none', borderRadius: 10, background: TURQUOISE, color: INK, fontWeight: 700, fontSize: 15 }}>{t.send}</button>
                    </div>
                  </>
                )
              })()}
            </div>
          </section>
        )}

      </main>
      </>)}

      <footer style={{ padding: '16px 20px', textAlign: 'center', fontSize: 13, color: '#4A4A48' }}>
        {t.footer}
      </footer>
    </div>
  )
}
