import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const isConfigured = Boolean(url && key)
const supabase = isConfigured ? createClient(url, key) : null

function unwrap({ data, error }) {
  if (error) throw error
  return data
}

export async function loadMarket() {
  const [items, threads] = await Promise.all([
    supabase.from('items').select('*').order('id', { ascending: false }).then(unwrap),
    supabase.from('threads').select('id, item_id, buyer, messages(id, sender, body)')
      .order('id').order('id', { referencedTable: 'messages' }).then(unwrap),
  ])
  return {
    items: items.map(i => ({ ...i, deadline: i.deadline || '' })),
    threads: threads.map(t => ({
      id: t.id, itemId: t.item_id, buyer: t.buyer,
      msgs: t.messages.map(m => ({ id: m.id, from: m.sender, text: m.body })),
    })),
  }
}

export async function postItem({ title, cat, price, seller, deadline, condition, size, color, brand }) {
  unwrap(await supabase.from('items').insert({ title, cat, price, seller, deadline: deadline || null, condition: condition || null, size: size || null, ...(color && { color }), ...(brand && { brand }) }))
}

// Returns false if someone else bought it first.
export async function buyItem(id, buyer) {
  const rows = unwrap(await supabase.from('items')
    .update({ status: 'sold', buyer }).eq('id', id).eq('status', 'avail').select('id'))
  return rows.length === 1
}

export async function findOrCreateThread(itemId, buyer) {
  const find = () => supabase.from('threads').select('id').eq('item_id', itemId).eq('buyer', buyer).maybeSingle().then(unwrap)
  const existing = await find()
  if (existing) return existing.id
  const { data, error } = await supabase.from('threads').insert({ item_id: itemId, buyer }).select('id').single()
  if (!error) return data.id
  // 23505 = unique violation: the thread was created in the meantime.
  if (error.code === '23505') return (await find()).id
  throw error
}

export async function sendMessage(threadId, sender, body) {
  unwrap(await supabase.from('messages').insert({ thread_id: threadId, sender, body }))
}
