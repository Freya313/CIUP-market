import { supabase, unwrap } from './db.js'

const BUCKET = 'listing-photos'
const urlCache = new Map()

// Photos are private, so each needs a temporary link. Links are reused to avoid reloading pictures.
async function photoUrls(paths) {
  const stale = paths.filter(p => !(urlCache.get(p)?.expires > Date.now()))
  if (stale.length) {
    const signed = unwrap(await supabase.storage.from(BUCKET).createSignedUrls(stale, 3600))
    for (const s of signed) {
      if (s.signedUrl) urlCache.set(s.path, { url: s.signedUrl, expires: Date.now() + 50 * 60 * 1000 })
    }
  }
  return (path) => urlCache.get(path)?.url
}

export async function loadListings() {
  const [listings, hearts, members] = await Promise.all([
    supabase.from('listings').select('*, listing_images(storage_path, position)').order('created_at', { ascending: false }).then(unwrap),
    supabase.from('interests').select('listing_id, buyer_id').then(unwrap),
    supabase.from('member_cards').select('id, full_name, house').then(unwrap),
  ])
  const paths = listings.flatMap(l => l.listing_images.map(i => i.storage_path))
  const urlFor = await photoUrls(paths)
  const people = new Map(members.map(m => [m.id, m]))
  return listings.map(l => {
      const photos = [...l.listing_images].sort((a, b) => a.position - b.position).map(i => i.storage_path)
      const likers = hearts.filter(h => h.listing_id === l.id).map(h => h.buyer_id)
      return { ...l, photos, photo: urlFor(photos[0]), seller: people.get(l.seller_id), likers, likerNames: likers.map(id => people.get(id)?.full_name).filter(Boolean) }
  })
}

// What a visitor who is not signed in may see: available items, with no seller or heart details.
export async function loadPublicListings() {
  const listings = unwrap(await supabase.rpc('public_listings'))
  const urlFor = await photoUrls(listings.flatMap(l => l.photos))
  return listings.map(l => ({ ...l, photo: urlFor(l.photos[0]), seller: null, likers: [], likerNames: [] }))
}

// Redrawing the picture shrinks it and drops hidden data such as the GPS location.
async function shrink(file) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('This picture format is not supported. Use a JPG or PNG.') })
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85))
}

export async function createListing(userId, details, file) {
  const path = userId + '/' + crypto.randomUUID() + '.jpg'
  unwrap(await supabase.storage.from(BUCKET).upload(path, await shrink(file), { contentType: 'image/jpeg' }))
  const { error } = await supabase.rpc('create_listing', {
    p_title: details.title, p_cat: details.cat, p_price_cents: details.price_cents, p_photo: path,
    p_description: details.description, p_condition: details.condition, p_brand: details.brand,
    p_size: details.size, p_color: details.color, p_sell_by: details.sell_by,
  })
  if (error) {
    await supabase.storage.from(BUCKET).remove([path])
    throw error
  }
}

// .select() reveals when the access rules silently matched nothing.
function changed(rows) {
  if (rows.length === 0) throw new Error('You are not allowed to change this listing.')
}

export async function updateListing(id, changes) {
  changed(unwrap(await supabase.from('listings').update(changes).eq('id', id).select('id')))
}

export async function deleteListing(listing) {
  // Photos go first: afterwards the admin could no longer find them.
  if (listing.photos.length) unwrap(await supabase.storage.from(BUCKET).remove(listing.photos))
  changed(unwrap(await supabase.from('listings').delete().eq('id', listing.id).select('id')))
}

export async function setHeart(listingId, userId, on) {
  unwrap(on
    ? await supabase.from('interests').insert({ listing_id: listingId })
    : await supabase.from('interests').delete().eq('listing_id', listingId).eq('buyer_id', userId))
}
