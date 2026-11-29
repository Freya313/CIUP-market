import { useState, useEffect, useCallback } from 'react'
import { supabase, isConfigured, unwrap } from './db.js'

const card = { background: '#fff', border: '1px solid #E1DED5', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }
const field = { display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 14 }
const input = { height: 48, border: '1px solid #8C887B', borderRadius: 10, padding: '0 12px', fontSize: 16, background: '#fff' }
const primary = { minHeight: 48, padding: '0 22px', border: 'none', borderRadius: 12, background: '#1F4FD8', color: '#fff', fontWeight: 700, fontSize: 16 }
const secondary = { minHeight: 44, padding: '0 14px', border: '1px solid #BDB9AD', borderRadius: 10, background: '#fff', fontWeight: 600, color: '#1B1B1A' }

const today = () => new Date().toLocaleDateString('en-CA')
const fmtDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

// Runs a form action and keeps track of the message to show.
function useAction() {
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

function Note({ note }) {
  if (!note) return null
  return <div role={note.ok ? 'status' : 'alert'} style={{ padding: '10px 14px', borderRadius: 10, fontSize: 14, fontWeight: 600, background: note.ok ? '#CFF0D9' : '#FFE0DC', color: note.ok ? '#0B4F2A' : '#8F1B14' }}>{note.text}</div>
}

function Field({ label, ...props }) {
  return <label style={field}>{label}<input style={input} required {...props} /></label>
}

function useHouses() {
  const [houses, setHouses] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    supabase.from('houses').select('id, name').order('name').then(unwrap).then(setHouses)
      .catch(e => setError('Could not load the list of houses: ' + e.message))
  }, [])
  return { houses, error }
}

function ResidentFields({ values, set }) {
  const { houses, error } = useHouses()
  return (
    <>
      <Field label="Full name" value={values.full_name} onChange={e => set('full_name', e.target.value)} maxLength={100} autoComplete="name" />
      <label style={field}>Your CIUP house
        <select style={input} required value={values.house_id} onChange={e => set('house_id', e.target.value)}>
          <option value="">Choose a house</option>
          {houses.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
        </select>
      </label>
      <Note note={error && { ok: false, text: error }} />
      <Field label="Last day of your residency" type="date" min={today()} value={values.residency_ends_on} onChange={e => set('residency_ends_on', e.target.value)} />
    </>
  )
}

function SignedOut() {
  const [mode, setMode] = useState('signin')
  const [values, setValues] = useState({ email: '', password: '', full_name: '', house_id: '', residency_ends_on: '' })
  const set = (key, value) => setValues(v => ({ ...v, [key]: value }))
  const { busy, note, run } = useAction()

  const submit = (e) => {
    e.preventDefault()
    const { email, password, ...details } = values
    run(async () => {
      if (mode === 'signin') {
        unwrap(await supabase.auth.signInWithPassword({ email, password }))
      } else if (mode === 'signup') {
        unwrap(await supabase.auth.signUp({ email, password, options: { data: details, emailRedirectTo: window.location.origin } }))
        return 'Check your email and click the link to confirm your address.'
      } else {
        unwrap(await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin }))
        return 'If this address has an account, a reset link is on its way.'
      }
    })
  }

  const title = { signin: 'Sign in', signup: 'Create your account', reset: 'Reset your password' }[mode]
  return (
    <form key={mode} onSubmit={submit} style={card}>
      <h1 style={{ margin: 0, fontSize: 22 }}>{title}</h1>
      <Field label="Email" type="email" value={values.email} onChange={e => set('email', e.target.value)} autoComplete="email" />
      {mode !== 'reset' && (
        <Field label={mode === 'signup' ? 'Password (at least 8 characters)' : 'Password'} type="password" value={values.password} onChange={e => set('password', e.target.value)}
          minLength={mode === 'signup' ? 8 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
      )}
      {mode === 'signup' && (
        <>
          <ResidentFields values={values} set={set} />
          <p style={{ margin: 0, fontSize: 13, color: '#4A4A48' }}>Verified residents see your name and house. Your email stays hidden. Your details are removed 30 days after your verification expires.</p>
        </>
      )}
      <Note note={note} />
      <button type="submit" disabled={busy} style={primary}>{{ signin: 'Sign in', signup: 'Sign up', reset: 'Send reset link' }[mode]}</button>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {mode !== 'signin' && <button type="button" style={secondary} onClick={() => setMode('signin')}>Back to sign in</button>}
        {mode === 'signin' && <button type="button" style={secondary} onClick={() => setMode('signup')}>Create an account</button>}
        {mode === 'signin' && <button type="button" style={secondary} onClick={() => setMode('reset')}>Forgot password?</button>}
      </div>
    </form>
  )
}

function NewPassword({ done }) {
  const [password, setPassword] = useState('')
  const { busy, note, run } = useAction()
  return (
    <form style={card} onSubmit={e => { e.preventDefault(); run(async () => { unwrap(await supabase.auth.updateUser({ password })); done() }) }}>
      <h1 style={{ margin: 0, fontSize: 22 }}>Choose a new password</h1>
      <Field label="New password (at least 8 characters)" type="password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
      <Note note={note} />
      <button type="submit" disabled={busy} style={primary}>Save password</button>
    </form>
  )
}

// Shown until someone is verified; details can be corrected here.
function Unverified({ profile, reload }) {
  const [values, setValues] = useState({
    full_name: profile.full_name, house_id: profile.house_id || '', residency_ends_on: profile.residency_ends_on || '',
  })
  const set = (key, value) => setValues(v => ({ ...v, [key]: value }))
  const { busy, note, run } = useAction()

  const heading = profile.verification_status === 'rejected' ? 'Your verification was declined'
    : profile.verification_status === 'verified' ? 'Your verification has expired'
    : 'Waiting for verification'

  const save = (e) => {
    e.preventDefault()
    run(async () => {
      unwrap(await supabase.from('profiles').update(values).eq('id', profile.id))
      await reload()
      return 'Saved.'
    })
  }

  return (
    <form onSubmit={save} style={card}>
      <h1 style={{ margin: 0, fontSize: 22 }}>{heading}</h1>
      <p style={{ margin: 0, fontSize: 15 }}>A house representative or trusted resident needs to confirm that you live on campus. Check that your details are correct.</p>
      <ResidentFields values={values} set={set} />
      <Note note={note} />
      <button type="submit" disabled={busy} style={primary}>Save details</button>
      <button type="button" style={secondary} onClick={() => run(reload)}>Check my status</button>
    </form>
  )
}

function PendingList() {
  const [people, setPeople] = useState(null)
  const { busy, note, run } = useAction()
  const load = useCallback(async () => setPeople(unwrap(await supabase.rpc('pending_residents'))), [])
  useEffect(() => { run(load) }, [load])

  const decide = (person, decision) => run(async () => {
    unwrap(await supabase.rpc('verify_resident', { p_resident: person.id, p_decision: decision }))
    await load()
    return person.full_name + (decision === 'approved' ? ' is now verified.' : ' was declined.')
  })

  return (
    <section style={card}>
      <h2 style={{ margin: 0, fontSize: 18 }}>Residents waiting for verification</h2>
      <p style={{ margin: 0, fontSize: 14, color: '#4A4A48' }}>Approve only people you know live on campus.</p>
      <Note note={note} />
      {people?.length === 0 && <div style={{ fontSize: 15 }}>Nobody is waiting.</div>}
      {people?.map(p => (
        <div key={p.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #EEECE4', paddingTop: 12 }}>
          <div>
            <div style={{ fontWeight: 700 }}>{p.full_name}</div>
            <div style={{ fontSize: 14, color: '#4A4A48' }}>{p.house} · until {fmtDate(p.residency_ends_on)}</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button disabled={busy} style={primary} onClick={() => decide(p, 'approved')}>Approve</button>
            <button disabled={busy} style={secondary} onClick={() => decide(p, 'rejected')}>Decline</button>
          </div>
        </div>
      ))}
      <button style={secondary} disabled={busy} onClick={() => run(load)}>Refresh list</button>
    </section>
  )
}

// Admin only: ban or unban accounts.
function Members({ myId }) {
  const [people, setPeople] = useState([])
  const { busy, note, run } = useAction()
  const load = useCallback(async () => setPeople(unwrap(
    await supabase.from('profiles').select('id, full_name, role, banned_at').is('deleted_at', null).neq('id', myId).order('full_name'),
  )), [myId])
  useEffect(() => { run(load) }, [load])

  const toggle = (p) => {
    const ban = !p.banned_at
    const reason = ban ? window.prompt('Why are you banning ' + p.full_name + '?') : null
    if (ban && reason === null) return
    run(async () => {
      unwrap(await supabase.rpc('set_ban', { p_user: p.id, p_banned: ban, p_reason: reason }))
      await load()
    })
  }

  return (
    <section style={card}>
      <h2 style={{ margin: 0, fontSize: 18 }}>All accounts</h2>
      <Note note={note} />
      {people.map(p => (
        <div key={p.id} style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #EEECE4', paddingTop: 12 }}>
          <span>{p.full_name}{p.banned_at ? ' (banned)' : ''}</span>
          {p.role !== 'admin' && <button disabled={busy} style={secondary} onClick={() => toggle(p)}>{p.banned_at ? 'Unban' : 'Ban'}</button>}
        </div>
      ))}
    </section>
  )
}

function SignedIn({ userId }) {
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

  if (error) return <Note note={{ ok: false, text: 'Could not load your account: ' + error }} />
  if (!state) return <div role="status">Loading…</div>

  const { profile, verified } = state
  if (profile.banned_at) {
    return <section style={card}><h1 style={{ margin: 0, fontSize: 22 }}>Your account is blocked</h1><p style={{ margin: 0 }}>Contact the CIUP market admin if you think this is a mistake.</p></section>
  }
  if (!verified) return <Unverified profile={profile} reload={load} />

  return (
    <>
      <section style={card}>
        <h1 style={{ margin: 0, fontSize: 22 }}>Welcome, {profile.full_name}</h1>
        <div style={{ alignSelf: 'flex-start', background: '#CFF0D9', color: '#0B4F2A', fontWeight: 800, fontSize: 13, padding: '5px 10px', borderRadius: 999 }}>✓ Verified CIUP resident</div>
        {profile.role !== 'admin' && <p style={{ margin: 0 }}>Your verification is valid until {fmtDate(profile.verified_until)}.</p>}
        <p style={{ margin: 0, color: '#4A4A48' }}>The marketplace for verified residents is the next step.</p>
      </section>
      {['trusted', 'house_rep', 'admin'].includes(profile.role) && <PendingList />}
      {profile.role === 'admin' && <Members myId={profile.id} />}
    </>
  )
}

export default function Account() {
  const [session, setSession] = useState(undefined)
  const [recovering, setRecovering] = useState(false)

  useEffect(() => {
    if (!isConfigured) return
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  let content
  if (!isConfigured) content = <Note note={{ ok: false, text: 'Supabase is not configured.' }} />
  else if (session === undefined) content = <div role="status">Loading…</div>
  else if (!session) content = <SignedOut />
  else if (recovering) content = <NewPassword done={() => setRecovering(false)} />
  else content = <SignedIn key={session.user.id} userId={session.user.id} />

  return (
    <div style={{ minHeight: '100vh' }}>
      <header style={{ background: '#fff', borderBottom: '1px solid #E1DED5', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontWeight: 800, fontSize: 20 }}>CIUP market</div>
        {session && <button style={secondary} onClick={() => supabase.auth.signOut()}>Sign out</button>}
      </header>
      <main style={{ maxWidth: 480, margin: '0 auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>{content}</main>
    </div>
  )
}
