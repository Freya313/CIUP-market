import { supabase, unwrap } from './db.js'
import { deleteListing } from './listings.js'

// target: one of { message }, { conversation } or { listing } (ids)
export async function sendReport(target, reason, details, block) {
  unwrap(await supabase.rpc('send_report', {
    p_reason: reason, p_details: details || null, p_block: block,
    p_message: target.message ?? null, p_conversation: target.conversation ?? null, p_listing: target.listing ?? null,
  }))
}

export async function blockChat(chatId) {
  unwrap(await supabase.rpc('block_chat', { p_conversation: chatId }))
}

export async function myBlocks() {
  return unwrap(await supabase.rpc('my_blocks'))
}

export async function unblock(personId) {
  unwrap(await supabase.from('blocks').delete().eq('blocked_id', personId))
}

export async function openReports() {
  return unwrap(await supabase.rpc('open_reports'))
}

export async function closeReport(id) {
  unwrap(await supabase.rpc('close_report', { p_report: id }))
}

export async function removeReportedListing(listingId) {
  const images = unwrap(await supabase.from('listing_images').select('storage_path').eq('listing_id', listingId))
  await deleteListing({ id: listingId, photos: images.map(i => i.storage_path) })
}
