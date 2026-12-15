import { useState, useEffect, useCallback } from 'react'
import { supabase, isConfigured, unwrap } from './db.js'
import { STRINGS, readLang, saveLang } from './i18n.js'
import { HELP } from './help.js'
import { TURQUOISE, INK, TEAL } from './filters.jsx'
import Landing from './Landing.jsx'
import Market from './Market.jsx'
import Privacy from './Privacy.jsx'
import Chat from './Chat.jsx'
import { ReportForm, BlockedList, Reports } from './Safety.jsx'
import { openReports } from './safety.js'
import { loadChats, openChat } from './chats.js'
import { track, trackView } from './track.js'
import { FeedbackPage, FeedbackIcon, FeedbackList, Stats, LoginWall, PayoutSettings } from './Launch.jsx'
import { card, field, input, primary, secondary, today, fmtDate, useAction, Note, Field } from './ui.jsx'

// Anyone can sign up; the admin's approval is what lets them in. Email sending is not set
// up, so "Confirm email" is off in Supabase and password reset is hidden until it works.
const EMAIL_WORKS = false

const narrow = { width: '100%', maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }
const title = { margin: 0, fontSize: 22 }

function useHouses(t) {
  const [houses, setHouses] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    supabase.from('houses').select('id, name').order('name').then(unwrap).then(setHouses)
      .catch(e => setError(e.message))
  }, [])
  return { houses, error: error && t.housesFailed + error }
}

function ResidentFields({ values, set, t }) {
  const { houses, error } = useHouses(t)
  return (
    <>
      <Field label={t.fullName} value={values.full_name} onChange={e => set('full_name', e.target.value)} maxLength={100} autoComplete="name" />
      <label style={field}>{t.yourHouse}
        <select style={input} required value={values.house_id} onChange={e => set('house_id', e.target.value)}>
          <option value="">{t.chooseHouse}</option>
          {houses.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
        </select>
      </label>
      <Note note={error && { ok: false, text: error }} />
      <Field label={t.residencyEnd} type="date" min={today()} value={values.residency_ends_on} onChange={e => set('residency_ends_on', e.target.value)} />
    </>
  )
}

function SignedOut({ start, onPrivacy, t }) {
  const [mode, setMode] = useState(start)
  const [values, setValues] = useState({ email: '', password: '', full_name: '', house_id: '', residency_ends_on: '' })
  const set = (key, value) => setValues(v => ({ ...v, [key]: value }))
  const { busy, note, run } = useAction()
  useEffect(() => { trackView(mode === 'signup' ? 'signup' : 'signin'); if (mode === 'signup') track('signup_started') }, [mode])

  const submit = (e) => {
    e.preventDefault()
    const { email, password, ...details } = values
    run(async () => {
      if (mode === 'signin') {
        unwrap(await supabase.auth.signInWithPassword({ email, password }))
      } else if (mode === 'signup') {
        const { session } = unwrap(await supabase.auth.signUp({ email, password, options: { data: details, emailRedirectTo: window.location.origin } }))
        track('signup_done')
        // With email confirmation on, there is no session until the link is clicked.
        if (!session) return t.checkEmail
      } else {
        unwrap(await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin }))
        return t.resetSent
      }
    })
  }

  return (
    <form key={mode} onSubmit={submit} style={card}>
      <h1 style={title}>{{ signin: t.signInTitle, signup: t.signUpTitle, reset: t.resetTitle }[mode]}</h1>
      <Field label={t.email} type="email" value={values.email} onChange={e => set('email', e.target.value)} autoComplete="email" />
      {mode !== 'reset' && (
        <Field label={mode === 'signup' ? t.passwordNew : t.password} type="password" value={values.password} onChange={e => set('password', e.target.value)}
          minLength={mode === 'signup' ? 8 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
      )}
      {mode === 'signup' && (
        <>
          <ResidentFields values={values} set={set} t={t} />
          <p style={{ margin: 0, fontSize: 13, color: '#4A4A48' }}>{t.privacyNote}{' '}
            <button type="button" onClick={onPrivacy} style={{ border: 'none', background: 'none', padding: 0, color: TEAL, fontWeight: 700, fontSize: 13, textDecoration: 'underline' }}>{t.privacyLink}</button>
          </p>
        </>
      )}
      <Note note={note} />
      <button type="submit" disabled={busy} style={primary}>{{ signin: t.signIn, signup: t.signUp, reset: t.sendReset }[mode]}</button>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {mode !== 'signin' && <button type="button" style={secondary} onClick={() => setMode('signin')}>{t.backToSignIn}</button>}
        {mode === 'signin' && <button type="button" style={secondary} onClick={() => setMode('signup')}>{t.createAccount}</button>}
        {EMAIL_WORKS && mode === 'signin' && <button type="button" style={secondary} onClick={() => setMode('reset')}>{t.forgot}</button>}
        {!EMAIL_WORKS && mode === 'signin' && <p style={{ margin: 0, fontSize: 14, color: '#4A4A48', overflowWrap: 'anywhere' }}>{t.forgotHelp}</p>}
      </div>
    </form>
  )
}

// Lets people replace the password they were given.
function ChangePassword({ t }) {
  const [password, setPassword] = useState('')
  const { busy, note, run } = useAction()
  const save = (e) => {
    e.preventDefault()
    run(async () => {
      unwrap(await supabase.auth.updateUser({ password }))
      setPassword('')
      return t.passwordChanged
    })
  }
  return (
    <form style={card} onSubmit={save}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t.changePassword}</h2>
      <Field label={t.newPassword} type="password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
      <Note note={note} />
      <button type="submit" disabled={busy} style={secondary}>{t.savePassword}</button>
    </form>
  )
}

function NewPassword({ done, t }) {
  const [password, setPassword] = useState('')
  const { busy, note, run } = useAction()
  return (
    <form style={card} onSubmit={e => { e.preventDefault(); run(async () => { unwrap(await supabase.auth.updateUser({ password })); done() }) }}>
      <h1 style={title}>{t.choosePassword}</h1>
      <Field label={t.newPassword} type="password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
      <Note note={note} />
      <button type="submit" disabled={busy} style={primary}>{t.savePassword}</button>
    </form>
  )
}

// Shown until someone is verified; details can be corrected here.
function Unverified({ profile, reload, t }) {
  const [values, setValues] = useState({
    full_name: profile.full_name, house_id: profile.house_id || '', residency_ends_on: profile.residency_ends_on || '',
  })
  const set = (key, value) => setValues(v => ({ ...v, [key]: value }))
  const { busy, note, run } = useAction()

  useEffect(() => { trackView('waiting') }, [])
  const heading = profile.verification_status === 'rejected' ? t.declined
    : profile.verification_status === 'verified' ? t.expired
    : t.waiting

  const save = (e) => {
    e.preventDefault()
    run(async () => {
      unwrap(await supabase.from('profiles').update(values).eq('id', profile.id))
      await reload()
      return t.saved
    })
  }

  return (
    <form onSubmit={save} style={card}>
      <h1 style={title}>{heading}</h1>
      <p style={{ margin: 0, fontSize: 15 }}>{t.waitingText}</p>
      <ResidentFields values={values} set={set} t={t} />
      <Note note={note} />
      <button type="submit" disabled={busy} style={primary}>{t.saveDetails}</button>
      <button type="button" style={secondary} onClick={() => run(reload)}>{t.checkStatus}</button>
    </form>
  )
}

function PendingList({ onChanged, t }) {
  const [people, setPeople] = useState(null)
  const { busy, note, run } = useAction()
  const load = useCallback(async () => setPeople(unwrap(await supabase.rpc('pending_residents'))), [])
  useEffect(() => { run(load) }, [load])

  const decide = (person, decision) => run(async () => {
    unwrap(await supabase.rpc('verify_resident', { p_resident: person.id, p_decision: decision }))
    await load()
    await onChanged()
    return decision === 'approved' ? t.nowVerified(person.full_name) : t.wasDeclined(person.full_name)
  })

  return (
    <section style={card}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t.pendingTitle}</h2>
      <p style={{ margin: 0, fontSize: 14, color: '#4A4A48' }}>{t.pendingText}</p>
      <Note note={note} />
      {people?.length === 0 && <div style={{ fontSize: 15 }}>{t.nobody}</div>}
      {people?.map(p => (
        <div key={p.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #EEECE4', paddingTop: 12 }}>
          <div>
            <div style={{ fontWeight: 700 }}>{p.full_name}</div>
            <div style={{ fontSize: 14, color: '#4A4A48' }}>{p.house} · {t.until(fmtDate(p.residency_ends_on, t.locale))}</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button disabled={busy} style={primary} onClick={() => decide(p, 'approved')}>{t.approve}</button>
            <button disabled={busy} style={secondary} onClick={() => decide(p, 'rejected')}>{t.decline}</button>
          </div>
        </div>
      ))}
      <button style={secondary} disabled={busy} onClick={() => run(load)}>{t.refresh}</button>
    </section>
  )
}

// Admin only: ban or unban accounts.
function Members({ myId, t }) {
  const [people, setPeople] = useState([])
  const { busy, note, run } = useAction()
  const load = useCallback(async () => setPeople(unwrap(
    await supabase.from('profiles').select('id, full_name, role, banned_at').is('deleted_at', null).neq('id', myId).order('full_name'),
  )), [myId])
  useEffect(() => { run(load) }, [load])

  const toggle = (p) => {
    const ban = !p.banned_at
    const reason = ban ? window.prompt(t.banReason(p.full_name)) : null
    if (ban && reason === null) return
    run(async () => {
      unwrap(await supabase.rpc('set_ban', { p_user: p.id, p_banned: ban, p_reason: reason }))
      await load()
    })
  }

  return (
    <section style={card}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{t.allAccounts}</h2>
      <Note note={note} />
      {people.map(p => (
        <div key={p.id} style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #EEECE4', paddingTop: 12 }}>
          <span>{p.full_name}{p.banned_at ? t.bannedTag : ''}</span>
          {p.role !== 'admin' && <button disabled={busy} style={secondary} onClick={() => toggle(p)}>{p.banned_at ? t.unban : t.ban}</button>}
        </div>
      ))}
    </section>
  )
}

function HelpPage({ help, onBack }) {
  return (
    <section aria-label={help.title} style={{ width: '100%', maxWidth: 720, alignSelf: 'center', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <button onClick={onBack} style={{ alignSelf: 'flex-start', minHeight: 44, padding: 0, border: 'none', background: 'none', color: TEAL, fontWeight: 700, fontSize: 15 }}>{help.back}</button>
      <h1 style={{ margin: '0 0 6px', fontSize: 26 }}>{help.title}</h1>
      {help.questions.map(([question, answer], i) => (
        <details key={question} open={i < 2} style={{ background: '#fff', border: '1px solid #E1DED5', borderRadius: 12, padding: '0 16px' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 16, padding: '14px 0' }}>{question}</summary>
          <p style={{ margin: '0 0 14px', fontSize: 15, lineHeight: 1.55, color: '#33332F' }}>{answer}</p>
        </details>
      ))}
    </section>
  )
}

const page = { flex: 1, width: '100%', maxWidth: 1180, margin: '0 auto', boxSizing: 'border-box', padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }

// Header and pages for a verified resident.
function Shell({ profile, lang, t }) {
  const [tab, setTab] = useState('market')
  const [editing, setEditing] = useState(null) // sell form: null closed, 'new', or a listing
  const help = HELP[lang]
  const isAdmin = profile.role === 'admin'
  const [chats, setChats] = useState([])
  const [chatsError, setChatsError] = useState('')
  const [chatId, setChatId] = useState(null)

  const refreshChats = useCallback(async () => {
    try {
      setChats(await loadChats())
      setChatsError('')
    } catch (e) {
      setChatsError(e.message)
    }
  }, [])
  // Poll so that new messages show up without a reload.
  useEffect(() => {
    refreshChats()
    const timer = setInterval(refreshChats, 8000)
    return () => clearInterval(timer)
  }, [refreshChats])
  const unread = chats.reduce((sum, c) => sum + c.unread, 0)

  const [reporting, setReporting] = useState(null) // what the report form is about
  const [sentNote, setSentNote] = useState(false)
  const [stamp, setStamp] = useState(0) // changes when the listings must be loaded again
  const [reports, setReports] = useState([])
  const [waiting, setWaiting] = useState(0) // people to approve
  const refreshReports = useCallback(async () => {
    if (!isAdmin) return
    try {
      setReports(await openReports())
      setWaiting(unwrap(await supabase.rpc('pending_residents')).length)
    } catch { /* tried again shortly */ }
  }, [isAdmin])
  useEffect(() => {
    refreshReports()
    const timer = setInterval(refreshReports, 30000)
    return () => clearInterval(timer)
  }, [refreshReports])
  const closeForm = useCallback(() => setReporting(null), [])
  const changed = async () => { setStamp(s => s + 1); await refreshChats(); await refreshReports() }
  const reported = () => {
    setReporting(null); setSentNote(true); changed()
    setTimeout(() => setSentNote(false), 5000)
  }
  const report = (target) => { setSentNote(false); setReporting(target) }

  const message = async (item) => {
    const id = await openChat(item.id, profile.id)
    track('message')
    await refreshChats()
    setChatId(id)
    go('messages')
  }
  const go = (next) => { setTab(next); setEditing(null); window.scrollTo(0, 0) }
  useEffect(() => { trackView(tab === 'home' ? 'landing' : tab) }, [tab])
  const sell = () => { setTab('market'); setEditing(e => e === 'new' ? null : 'new') }

  return (
    <>
      {tab === 'home' && <Landing lang={lang} onBrowse={() => go('market')} onSell={() => { go('market'); setEditing('new') }} />}
      {tab !== 'home' && (
        <header style={{ background: TURQUOISE, padding: '12px 20px', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <button onClick={() => go('home')} style={{ border: 'none', background: '#fff', borderRadius: 14, padding: '4px 10px' }}>
            <img src="/logo.svg" alt="Csifacile" width="141" height="72" style={{ display: 'block' }} />
          </button>
          <nav style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} aria-label={t.sections}>
            {[['market', t.market], ['messages', t.messages], ['account', t.myAccount]].map(([key, label]) => (
              <button key={key} onClick={() => go(key)} aria-pressed={tab === key}
                style={{ minHeight: 44, padding: '0 12px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 15, background: tab === key ? '#fff' : 'transparent', color: INK }}>
                {label}
                {[['messages', unread], ['account', reports.length + waiting]].map(([k, n]) => k === key && n > 0 &&
                  <span key={k} style={{ marginLeft: 6, background: '#C4271B', color: '#fff', borderRadius: 999, fontSize: 13, padding: '1px 7px' }}>{n}</span>)}
              </button>
            ))}
            <button onClick={() => go('help')} aria-pressed={tab === 'help'} aria-label={help.button} title={help.button}
              style={{ width: 44, height: 44, borderRadius: 999, border: '2px solid ' + INK, fontWeight: 800, fontSize: 20, background: tab === 'help' ? INK : 'transparent', color: tab === 'help' ? '#fff' : INK }}>
              ?
            </button>
            <button onClick={() => go('feedback')} aria-pressed={tab === 'feedback'} aria-label={t.feedbackButton} title={t.feedbackButton}
              style={{ width: 44, height: 44, borderRadius: 999, border: '2px solid ' + INK, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: tab === 'feedback' ? INK : 'transparent', color: tab === 'feedback' ? '#fff' : INK }}>
              <FeedbackIcon />
            </button>
          </nav>
          <button onClick={sell} style={{ ...primary, background: INK, color: '#fff' }}>{t.sell}</button>
        </header>
      )}
      {tab !== 'home' && (
        <main style={page}>
          {sentNote && <Note note={{ ok: true, text: t.reportSent }} />}
          {reporting && <ReportForm target={reporting} onClose={closeForm} onSent={reported} t={t} />}
          {/* stays mounted so that filters survive a visit to another page */}
          <div hidden={tab !== 'market'}>
            <Market userId={profile.id} isAdmin={isAdmin} editing={editing} setEditing={setEditing} chats={chats} onMessage={message} onReport={report} visible={tab === 'market'} stamp={stamp} lang={lang} t={t} />
          </div>
          {tab === 'messages' && <Chat chats={chats} error={chatsError} userId={profile.id} activeId={chatId} onPick={setChatId} onChanged={refreshChats} onReport={report} t={t} />}
          {tab === 'help' && <HelpPage help={help} onBack={() => go('market')} />}
          {tab === 'feedback' && <FeedbackPage t={t} onBack={() => go('market')} />}
          {tab === 'account' && (
            <div style={narrow}>
              <section style={card}>
                <h1 style={title}>{t.welcome(profile.full_name)}</h1>
                <div style={{ alignSelf: 'flex-start', background: '#DDF6EE', color: '#08503F', fontWeight: 800, fontSize: 13, padding: '5px 10px', borderRadius: 999 }}>{t.verifiedBadge}</div>
                {!isAdmin && <p style={{ margin: 0 }}>{t.validUntil(fmtDate(profile.verified_until, t.locale))}</p>}
              </section>
              {isAdmin && <Stats t={t} />}
              {isAdmin && <Reports reports={reports} onChanged={changed} t={t} />}
              {['trusted', 'house_rep', 'admin'].includes(profile.role) && <PendingList onChanged={refreshReports} t={t} />}
              <PayoutSettings t={t} />
              <BlockedList onChanged={changed} t={t} />
              <ChangePassword t={t} />
              {isAdmin && <FeedbackList t={t} />}
              {isAdmin && <Members myId={profile.id} t={t} />}
            </div>
          )}
        </main>
      )}
    </>
  )
}

// Visitors without an account can look around; anything personal asks them to sign up.
function Guest({ lang, t, onSignUp, onLogIn, onHome }) {
  const [tab, setTab] = useState('market')
  const [wall, setWall] = useState(null)
  const help = HELP[lang]
  useEffect(() => { trackView(tab) }, [tab])
  const ask = useCallback((reason) => { track('wall', reason); setWall(reason) }, [])
  const closeWall = useCallback(() => setWall(null), [])
  const go = (next) => { setTab(next); window.scrollTo(0, 0) }
  const navButton = (key, label) => (
    <button key={key} onClick={() => go(key)} aria-pressed={tab === key}
      style={{ minHeight: 44, padding: '0 12px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 15, background: tab === key ? '#fff' : 'transparent', color: INK }}>{label}</button>
  )
  return (
    <>
      <header style={{ background: TURQUOISE, padding: '12px 20px', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <button onClick={onHome} style={{ border: 'none', background: '#fff', borderRadius: 14, padding: '4px 10px' }}>
          <img src="/logo.svg" alt="Csifacile" width="141" height="72" style={{ display: 'block' }} />
        </button>
        <nav style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} aria-label={t.sections}>
          {navButton('market', t.market)}
          <button onClick={() => go('help')} aria-pressed={tab === 'help'} aria-label={help.button} title={help.button}
            style={{ width: 44, height: 44, borderRadius: 999, border: '2px solid ' + INK, fontWeight: 800, fontSize: 20, background: tab === 'help' ? INK : 'transparent', color: tab === 'help' ? '#fff' : INK }}>?</button>
          <button onClick={() => go('feedback')} aria-pressed={tab === 'feedback'} aria-label={t.feedbackButton} title={t.feedbackButton}
            style={{ width: 44, height: 44, borderRadius: 999, border: '2px solid ' + INK, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: tab === 'feedback' ? INK : 'transparent', color: tab === 'feedback' ? '#fff' : INK }}>
            <FeedbackIcon />
          </button>
        </nav>
        <button onClick={() => ask('sell')} style={{ ...primary, background: INK, color: '#fff' }}>{t.sell}</button>
      </header>
      <main style={page}>
        <div style={{ background: '#fff', border: '1px solid #E1DED5', borderRadius: 12, padding: '10px 14px', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', fontSize: 14 }}>
          <span>{t.guestHint}</span>
          <button onClick={onSignUp} style={{ ...primary, minHeight: 40, fontSize: 14, padding: '0 16px' }}>{t.guestSignUp}</button>
        </div>
        <div hidden={tab !== 'market'}>
          <Market guest onWall={ask} userId={null} isAdmin={false} editing={null} setEditing={() => {}} chats={[]} onMessage={() => {}} onReport={() => {}} visible={tab === 'market'} stamp={0} lang={lang} t={t} />
        </div>
        {tab === 'help' && <HelpPage help={help} onBack={() => go('market')} />}
        {tab === 'feedback' && <FeedbackPage t={t} onBack={() => go('market')} />}
      </main>
      {wall && <LoginWall reason={wall} onSignUp={onSignUp} onLogIn={onLogIn} onClose={closeWall} t={t} />}
    </>
  )
}

function SignedIn({ userId, lang, t }) {
  const [state, setState] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [profile, verified] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single().then(unwrap),
      supabase.rpc('is_verified', { p_user: userId }).then(unwrap),
    ])
    setState({ profile, verified })
  }, [userId])
  useEffect(() => { load().catch(e => setError(e.message)) }, [load])

  if (error) return <main style={page}><Note note={{ ok: false, text: t.accountFailed + error }} /></main>
  if (!state) return <main style={page}><div role="status">{t.loading}</div></main>

  const { profile, verified } = state
  if (profile.banned_at) {
    return <main style={page}><section style={{ ...card, ...narrow }}><h1 style={title}>{t.blocked}</h1><p style={{ margin: 0 }}>{t.blockedText}</p></section></main>
  }
  if (!verified) return <main style={page}><div style={narrow}><Unverified profile={profile} reload={load} t={t} /></div></main>
  return <Shell profile={profile} lang={lang} t={t} />
}

export default function Account() {
  const [session, setSession] = useState(undefined)
  const [recovering, setRecovering] = useState(false)
  const [auth, setAuth] = useState(null) // signed out: null shows the welcome page
  const [lang, setLang] = useState(readLang)
  const [privacy, setPrivacy] = useState(false)
  useEffect(() => { if (privacy) trackView('privacy') }, [privacy])
  useEffect(() => { if (session === null && !auth) trackView('landing') }, [session, auth])
  const closePrivacy = useCallback(() => setPrivacy(false), [])
  const t = STRINGS[lang]

  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const chooseLang = (next) => { setLang(next); saveLang(next) }
  const openAuth = (mode) => { setAuth(mode); window.scrollTo(0, 0) }

  useEffect(() => {
    if (!isConfigured) return
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if (event === 'SIGNED_OUT') setAuth(null)
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const barButton = { minWidth: 48, minHeight: 40, borderRadius: 8, fontWeight: 800, fontSize: 14 }

  let content
  if (!isConfigured) content = <main style={page}><Note note={{ ok: false, text: t.notConfigured }} /></main>
  else if (session === undefined) content = <main style={page}><div role="status">{t.loading}</div></main>
  else if (!session && !auth) content = <Landing lang={lang} onBrowse={() => openAuth('guest')} onSell={() => openAuth('signup')} />
  else if (!session && auth === 'guest') content = <Guest lang={lang} t={t} onSignUp={() => openAuth('signup')} onLogIn={() => openAuth('signin')} onHome={() => setAuth(null)} />
  else if (!session) content = (
    <main style={page}>
      <div style={narrow}>
        <button onClick={() => setAuth(null)} style={{ alignSelf: 'flex-start', minHeight: 44, padding: 0, border: 'none', background: 'none', color: TEAL, fontWeight: 700, fontSize: 15 }}>{t.back}</button>
        <img src="/logo.svg" alt="Csifacile" width="188" height="96" style={{ alignSelf: 'center' }} />
        <SignedOut key={auth} start={auth} onPrivacy={() => setPrivacy(true)} t={t} />
      </div>
    </main>
  )
  else if (recovering) content = <main style={page}><div style={narrow}><NewPassword done={() => setRecovering(false)} t={t} /></div></main>
  else content = <SignedIn key={session.user.id} userId={session.user.id} lang={lang} t={t} />

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#F6F4EE' }}>
      <div style={{ background: INK, color: '#fff', padding: '4px 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 13 }}>
        <span>{t.testBanner}</span>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div role="group" aria-label={t.language} style={{ display: 'flex', gap: 4 }}>
            {[['en', 'EN', 'English'], ['fr', 'FR', 'Français']].map(([code, short, full]) => (
              <button key={code} onClick={() => chooseLang(code)} aria-pressed={lang === code} aria-label={full} lang={code}
                style={{ ...barButton, border: '1.5px solid ' + (lang === code ? TURQUOISE : '#6B6A64'), background: lang === code ? TURQUOISE : 'transparent', color: lang === code ? INK : '#fff' }}>
                {short}
              </button>
            ))}
          </div>
          {session && <button onClick={() => supabase.auth.signOut()} style={{ ...barButton, padding: '0 12px', border: '1.5px solid #fff', background: 'transparent', color: '#fff' }}>{t.signOut}</button>}
          {session === null && <button onClick={() => openAuth('signin')} style={{ ...barButton, padding: '0 14px', border: 'none', background: '#fff', color: INK }}>{t.logInSignUp}</button>}
        </div>
      </div>
      {content}
      <footer style={{ padding: '16px 20px', textAlign: 'center', fontSize: 13, color: '#4A4A48' }}>
        {t.footer}{' · '}
        <button onClick={() => setPrivacy(true)} style={{ minHeight: 44, border: 'none', background: 'none', padding: 0, color: TEAL, fontWeight: 700, fontSize: 13, textDecoration: 'underline' }}>{t.privacyLink}</button>
      </footer>
      {privacy && <Privacy lang={lang} onClose={closePrivacy} />}
    </div>
  )
}
