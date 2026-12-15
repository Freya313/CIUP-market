// Anonymous visit statistics: which pages are used, how long a visit lasts, where people leave.
// Nothing here says who someone is: the ids are random numbers kept in the browser.
// Browsers that ask not to be tracked are left alone.
import { isConfigured } from './db.js'

const URL_BASE = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const off = typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || window.doNotTrack === '1')

function stored(storage, name) {
  try {
    let value = storage.getItem(name)
    if (!value) { value = crypto.randomUUID(); storage.setItem(name, value) }
    return value
  } catch {
    return crypto.randomUUID()
  }
}

export const visitorId = () => stored(localStorage, 'csifacile-visitor')
const sessionId = () => stored(sessionStorage, 'csifacile-session')

const startedAt = Date.now()
let hiddenFor = 0
let hiddenAt = null
let page = ''

function send(name, where, seconds) {
  if (!isConfigured || off) return
  fetch(`${URL_BASE}/rest/v1/rpc/track_event`, {
    method: 'POST',
    keepalive: true, // lets the last message go out while the page closes
    headers: { 'Content-Type': 'application/json', apikey: KEY },
    body: JSON.stringify({ p_visitor: visitorId(), p_session: sessionId(), p_name: name, p_page: where, p_seconds: seconds ?? null }),
  }).catch(() => {})
}

// A page the visitor looked at: landing, market, messages, account, help, feedback, privacy, signin, signup.
export function trackView(name) {
  if (name === page) return
  page = name
  send('view', name)
}

// Something the visitor did, such as heart, message, wall (asked to sign up), listing_posted.
export function track(name, where) {
  send(name, where || page)
}

function leave() {
  const active = Math.round((Date.now() - startedAt - hiddenFor) / 1000)
  send('leave', page, active)
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); leave() }
    else if (hiddenAt) { hiddenFor += Date.now() - hiddenAt; hiddenAt = null }
  })
  window.addEventListener('pagehide', leave)
}
