// Forgiving search: ignores accents and plurals, corrects typos and knows similar
// words in English and French. It runs in the browser; nothing is sent anywhere.
import { searchText, colourName } from './categories.js'

const nameText = (i) => [i.title, i.brand, colourName(i.color, 'en'), colourName(i.color, 'fr')].filter(Boolean).join(' ')

// Words that mean (nearly) the same thing. Add to these lists as testers search.
const SYNONYMS = [
  'lamp lampe light lighting lumiere eclairage lantern',
  'chair chaise stool tabouret seat siege armchair fauteuil',
  'table desk bureau nightstand',
  'shelf shelves bookshelf bookcase shelving etagere bibliotheque',
  'fridge refrigerator frigo refrigerateur freezer congelateur',
  'microwave micro-ondes microondes',
  'kettle bouilloire',
  'coffee cafe cafetiere espresso',
  'pot pan casserole saucepan poele cooker cuiseur',
  'plate bowl dishes crockery assiette bol vaisselle',
  'vacuum hoover aspirateur',
  'mop serpilliere bucket seau',
  'iron ironing repassage',
  'storage organiser organizer box boite rangement rack rail',
  'mirror miroir',
  'cushion pillow coussin oreiller',
  'plant planter plante',
  'poster picture painting frame affiche cadre tableau',
  'monitor screen display ecran',
  'keyboard clavier',
  'speaker enceinte',
  'cable cord extension charger plug rallonge multiprise chargeur',
  'book textbook novel livre manuel roman bouquin',
  'coat jacket raincoat parka manteau veste blouson',
  'boot shoe sneaker trainer botte chaussure',
  'sofa couch canape',
  'bed mattress lit matelas',
  'jeans trousers pants pantalon',
  'mat tapis',
  'dumbbell weight haltere poids',
  'bike bicycle velo',
].map(line => line.split(' '))

// A general need and the things that meet it (one direction only).
const CONCEPTS = {
  sit: 'chair stool', asseoir: 'chair stool',
  clean: 'vacuum mop', cleaning: 'vacuum mop', menage: 'vacuum mop', nettoyer: 'vacuum mop',
  cook: 'pan cooker microwave', cooking: 'pan cooker microwave', cuisiner: 'pan cooker microwave',
  kitchen: 'pan cooker microwave fridge kettle coffee plate bowl', cuisine: 'pan cooker microwave fridge kettle coffee plate bowl',
  food: 'fridge microwave cooker', heat: 'microwave', tea: 'kettle', water: 'kettle',
  gym: 'dumbbell yoga resistance foam', workout: 'dumbbell yoga resistance foam', exercise: 'dumbbell yoga resistance foam',
  muscu: 'dumbbell yoga resistance foam', sport: 'dumbbell yoga resistance foam', fitness: 'dumbbell yoga resistance foam',
  laundry: 'laundry drying iron', washing: 'laundry drying', lessive: 'laundry drying', linge: 'laundry drying',
  clothes: 'coat jacket jeans boot clothes', vetement: 'coat jacket jeans boot clothes',
  warm: 'coat boot', rain: 'rain boot', winter: 'winter coat boot', hiver: 'winter coat boot',
  study: 'textbook desk', studying: 'textbook desk', etudier: 'textbook desk',
  decoration: 'mirror lights plant poster cushion', decor: 'mirror lights plant poster cushion',
  music: 'speaker', musique: 'speaker', computer: 'monitor keyboard', ordinateur: 'monitor keyboard',
}

// Filler words in sentences like "something to sit on".
const IGNORE = new Set(('a an the some something anything to for on in of with and or my me i is it need needs want ' +
  'looking buy cheap un une des de du le la les pour sur dans avec et ou je cherche chose quelque').split(' '))

const plain = (text) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[’']/g, ' ')
const words = (text) => plain(text).split(/[^a-z0-9]+/).filter(Boolean)
// "lamps" -> "lamp", "boxes" -> "box", "shelves" -> "shelf"
const stem = (w) => w === 'shelves' ? 'shelf' : w.length > 4 && /(x|ch|sh)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && /[sx]$/.test(w) && !w.endsWith('ss') ? w.slice(0, -1) : w

// Edits needed to turn a into b; two swapped letters count as one.
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

// Real words that must not be "corrected" into something else when nothing matches.
const OTHER_WORDS = 'fan heater printer phone laptop tablet tent bag backpack dress shirt skirt hat scarf glove towel duvet blanket sheet curtain rug toaster blender oven ventilateur chauffage imprimante sac robe couette drap rideau'

const KNOWN = [...SYNONYMS.flat(), ...Object.keys(CONCEPTS), ...OTHER_WORDS.split(' ')].flatMap(words)

// A word we know stays as typed. An unknown one becomes the closest known word(s).
function correct(word, titleWords, otherWords) {
  const all = [...titleWords, ...otherWords]
  const base = stem(word)
  if (word.length < 4 || all.some(w => w.startsWith(base))) return [word]
  const allowed = word.length >= 7 ? 2 : 1
  let best = allowed + 1, found = []
  for (const candidate of new Set(all)) {
    if (Math.abs(candidate.length - word.length) > allowed) continue
    const d = distance(word, candidate)
    if (d > allowed) continue
    if (d < best) { best = d; found = [candidate] } else if (d === best) found.push(candidate)
  }
  // prefer words that really appear in a listing
  found.sort((a, b) => titleWords.has(b) - titleWords.has(a))
  return found.length ? found : [word]
}

// Similar words for what was typed, including a half-typed synonym such as "frig".
function similar(word) {
  const base = stem(word)
  const hit = (w) => stem(w) === base || (base.length >= 4 && w.startsWith(base))
  const out = SYNONYMS.filter(group => group.some(hit)).flat()
  if (CONCEPTS[word] || CONCEPTS[base]) out.push(...(CONCEPTS[word] || CONCEPTS[base]).split(' '))
  return [...new Set(out.flatMap(words).map(stem))]
}

const starts = (list, w) => w.length >= 3 ? list.some(x => x.startsWith(w)) : list.includes(w)

// 5 same word, 4 beginning of a word, 3 similar word in the title, 1 category, 0 nothing
function score(title, category, forms) {
  let best = 0
  for (const { typed, alike } of forms) {
    if (title.includes(typed)) return 5
    if (starts(title, typed)) best = Math.max(best, 4)
    else if (alike.some(w => title.includes(w))) best = Math.max(best, 3)
    else if (starts(category, typed)) best = Math.max(best, 1)
  }
  return best
}

// items: what to search in. everything: all listings, used to learn real words.
// Returns the matches, best first, and the corrected query if a typo was fixed.
export function search(items, query, everything = items) {
  const typed = words(query)
  const wanted = typed.filter(w => !IGNORE.has(w))
  if (!wanted.length) return { results: items, corrected: '' }

  const titleWords = new Set(everything.flatMap(i => words(nameText(i))))
  const otherWords = new Set([...everything.flatMap(i => words(searchText(i.cat) + ' ' + (i.description || ''))), ...KNOWN])
  let changed = false
  const terms = wanted.map(word => {
    const options = correct(word, titleWords, otherWords)
    if (options[0] !== word) changed = true
    return { shown: options[0], forms: options.map(o => ({ typed: stem(o), alike: similar(o) })) }
  })

  const scored = items.map(item => {
    const title = words(nameText(item)).map(stem)
    const category = words(searchText(item.cat) + ' ' + (item.description || '')).map(stem)
    const each = terms.map(term => score(title, category, term.forms))
    return { item, worst: Math.min(...each), total: each.reduce((a, b) => a + b, 0) }
  }).filter(r => r.worst > 0)

  // When titles match, leave out items that only share a broad category name.
  const inTitle = scored.filter(r => r.worst >= 3)
  const results = (inTitle.length ? inTitle : scored).sort((a, b) => b.total - a.total).map(r => r.item)
  return { results, corrected: changed ? terms.map(t => t.shown).join(' ') : '' }
}
