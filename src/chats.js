import { supabase, unwrap } from './db.js'

export async function loadChats() {
  return unwrap(await supabase.rpc('my_chats'))
}

// The id of this buyer's chat about a listing, creating it the first time.
export async function openChat(listingId, userId) {
  const find = () => supabase.from('conversations').select('id').eq('listing_id', listingId).eq('buyer_id', userId).maybeSingle().then(unwrap)
  const existing = await find()
  if (existing) return existing.id
  const { data, error } = await supabase.from('conversations').insert({ listing_id: listingId }).select('id').single()
  if (!error) return data.id
  // 23505 = unique violation: the chat was created in the meantime.
  if (error.code === '23505') return (await find()).id
  throw error
}

export async function loadMessages(chatId) {
  return unwrap(await supabase.from('messages').select('id, sender_id, body, offer_cents, offer_status, sent_at')
    .eq('conversation_id', chatId).order('id'))
}

export async function sendMessage(chatId, body, offerCents) {
  unwrap(await supabase.from('messages').insert({ conversation_id: chatId, body: body || null, offer_cents: offerCents }))
}

export async function respondOffer(messageId, accept) {
  unwrap(await supabase.rpc('respond_offer', { p_message: messageId, p_accept: accept }))
}

export async function markRead(chatId) {
  unwrap(await supabase.rpc('mark_read', { p_conversation: chatId }))
}
