import { supabase, unwrap } from './db.js'
import { visitorId } from './track.js'

export async function sendFeedback({ rating, liked, improve }) {
  unwrap(await supabase.rpc('send_feedback', { p_visitor: visitorId(), p_rating: rating || null, p_liked: liked || null, p_improve: improve || null }))
}

export async function loadFeedback() {
  return unwrap(await supabase.from('feedback').select('id, at, rating, liked, improve').order('id', { ascending: false }).limit(100))
}

export async function loadStats(days) {
  return unwrap(await supabase.rpc('traction_stats', { p_days: days }))
}
