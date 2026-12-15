import { supabase, unwrap } from './db.js'

// People paste "https://paypal.me/name", "@name" or "name". Keep just the name.
export function cleanHandle(text) {
  const last = String(text || '').trim().split(/[/?#]/).filter(Boolean).pop() || ''
  return last.replace(/^[@~]+/, '')
}
export const validHandle = (name) => name === '' || /^[A-Za-z0-9._-]{2,40}$/.test(name)

export async function loadHandles() {
  const row = unwrap(await supabase.from('payment_handles').select('paypal, revolut').maybeSingle())
  return { paypal: row?.paypal || '', revolut: row?.revolut || '' }
}

export async function saveHandles(paypal, revolut) {
  unwrap(await supabase.rpc('set_payment_handles', { p_paypal: paypal, p_revolut: revolut }))
}

export async function saleForChat(chatId) {
  // A problem here must never stop the chat itself from loading.
  const { data, error } = await supabase.rpc('sale_for_chat', { p_conversation: chatId })
  return error ? null : data
}
export async function sellTo(chatId) { unwrap(await supabase.rpc('sell_to', { p_conversation: chatId })) }
export async function buyerPaid(saleId, method) { unwrap(await supabase.rpc('buyer_paid', { p_sale: saleId, p_method: method })) }
export async function sellerReceived(saleId) { unwrap(await supabase.rpc('seller_received', { p_sale: saleId })) }
export async function cancelSale(saleId) { unwrap(await supabase.rpc('cancel_sale', { p_sale: saleId })) }

// The buyer pays outside this app, on the seller's own PayPal or Revolut page.
export const paypalLink = (handle, cents) => `https://www.paypal.me/${encodeURIComponent(handle)}/${(cents / 100).toFixed(2)}EUR`
export const revolutLink = (handle) => `https://revolut.me/${encodeURIComponent(handle)}`
