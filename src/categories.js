// Category tree, modelled on Vinted and cut down to what students sell when moving out.
// A listing stores the path of ids, e.g. "home/appliances/kettles".
// Entry: [id, English, French, children]

const clothingShared = [
  ['outerwear', 'Outerwear', 'Manteaux et vestes'],
  ['jumpers', 'Jumpers & sweaters', 'Pulls et sweats'],
  ['tops', 'Tops & t-shirts', 'Hauts et t-shirts'],
  ['jeans', 'Jeans', 'Jeans'],
  ['trousers', 'Trousers', 'Pantalons'],
  ['shorts', 'Shorts', 'Shorts'],
  ['suits', 'Suits & blazers', 'Costumes et blazers'],
  ['activewear', 'Activewear', 'Vêtements de sport'],
  ['swimwear', 'Swimwear', 'Maillots de bain'],
  ['sleepwear', 'Sleepwear', 'Pyjamas'],
]
const otherClothing = ['other', 'Other clothing', 'Autres vêtements']

export const CATEGORIES = [
  ['women', 'Women', 'Femmes', [
    ['clothing', 'Clothing', 'Vêtements', [
      ['dresses', 'Dresses', 'Robes'],
      ['skirts', 'Skirts', 'Jupes'],
      ['jumpsuits', 'Jumpsuits', 'Combinaisons'],
      ...clothingShared,
      otherClothing,
    ]],
    ['shoes', 'Shoes', 'Chaussures'],
    ['bags', 'Bags', 'Sacs'],
    ['accessories', 'Accessories', 'Accessoires'],
    ['beauty', 'Beauty', 'Beauté'],
  ]],
  ['men', 'Men', 'Hommes', [
    ['clothing', 'Clothing', 'Vêtements', [...clothingShared, otherClothing]],
    ['shoes', 'Shoes', 'Chaussures'],
    ['accessories', 'Accessories', 'Accessoires'],
    ['grooming', 'Grooming', 'Soins'],
  ]],
  ['home', 'Home', 'Maison', [
    ['furniture', 'Furniture', 'Meubles', [
      ['desks', 'Desks', 'Bureaux'],
      ['chairs', 'Chairs & stools', 'Chaises et tabourets'],
      ['shelves', 'Shelves', 'Étagères'],
      ['tables', 'Tables', 'Tables'],
      ['other', 'Other furniture', 'Autres meubles'],
    ]],
    ['appliances', 'Small kitchen appliances', 'Petit électroménager', [
      ['fridges', 'Mini fridges', 'Mini-frigos'],
      ['microwaves', 'Microwaves', 'Micro-ondes'],
      ['kettles', 'Kettles', 'Bouilloires'],
      ['coffee', 'Coffee & tea makers', 'Machines à café et théières'],
      ['toasters', 'Toasters', 'Grille-pain'],
      ['blenders', 'Blenders & mixers', 'Mixeurs et robots'],
      ['hotplates', 'Hotplates', 'Plaques chauffantes'],
      ['fryers', 'Fryers', 'Friteuses'],
      ['other', 'Other appliances', 'Autres appareils'],
    ]],
    ['cookware', 'Cookware & bakeware', 'Casseroles et moules'],
    ['tools', 'Kitchen tools', 'Ustensiles de cuisine'],
    ['tableware', 'Tableware', 'Vaisselle'],
    ['household', 'Household care', 'Entretien et ménage'],
    ['storage', 'Storage', 'Rangement'],
    ['textiles', 'Textiles', 'Linge de maison'],
    ['decor', 'Home accessories & lamps', 'Décoration et lampes'],
    ['office', 'Office supplies', 'Fournitures de bureau'],
  ]],
  ['electronics', 'Electronics', 'Électronique', [
    ['computers', 'Computers & accessories', 'Ordinateurs et accessoires'],
    ['phones', 'Mobile phones', 'Téléphones'],
    ['audio', 'Audio & headphones', 'Audio et casques'],
    ['gaming', 'Video games & consoles', 'Jeux vidéo et consoles', [
      ['consoles', 'Consoles', 'Consoles'],
      ['games', 'Games', 'Jeux'],
      ['controllers', 'Controllers', 'Manettes'],
      ['headsets', 'Gaming headsets', 'Casques gaming'],
      ['accessories', 'Accessories', 'Accessoires'],
    ]],
    ['tablets', 'Tablets & e-readers', 'Tablettes et liseuses'],
    ['cameras', 'Cameras', 'Appareils photo'],
    ['tv', 'TV & home cinema', 'TV et home cinéma'],
    ['care', 'Hair dryers & personal care', 'Sèche-cheveux et soins'],
    ['wearables', 'Smartwatches', 'Montres connectées'],
    ['other', 'Cables & other devices', 'Câbles et autres appareils'],
  ]],
  ['books', 'Books & Media', 'Livres et médias', [
    ['books', 'Books', 'Livres', [
      ['textbooks', 'Textbooks & study materials', 'Manuels et cours'],
      ['fiction', 'Fiction', 'Romans'],
      ['nonfiction', 'Non-fiction', 'Essais et documents'],
      ['comics', 'Comics & manga', 'BD et mangas'],
    ]],
    ['media', 'Music & films', 'Musique et films'],
  ]],
  ['sports', 'Sports', 'Sport', [
    ['cycling', 'Cycling', 'Vélo', [
      ['bikes', 'Bikes', 'Vélos'],
      ['helmets', 'Helmets', 'Casques'],
      ['parts', 'Parts & accessories', 'Pièces et accessoires'],
    ]],
    ['fitness', 'Fitness, running & yoga', 'Fitness, course et yoga'],
    ['racket', 'Racket sports', 'Sports de raquette'],
    ['team', 'Team sports', 'Sports collectifs'],
    ['outdoor', 'Outdoor sports', 'Sports de plein air'],
    ['water', 'Water sports', 'Sports nautiques'],
    ['winter', 'Winter sports', 'Sports d’hiver'],
    ['skate', 'Skateboards & scooters', 'Skateboards et trottinettes'],
  ]],
  ['hobbies', 'Hobbies', 'Loisirs', [
    ['boardgames', 'Board games & puzzles', 'Jeux de société et puzzles'],
    ['instruments', 'Musical instruments', 'Instruments de musique'],
    ['arts', 'Arts & crafts', 'Loisirs créatifs'],
  ]],
]

// The chain of tree entries for a path; empty for "" or an unknown path.
function chain(path) {
  const found = []
  let level = CATEGORIES
  for (const id of path ? path.split('/') : []) {
    const node = level?.find(n => n[0] === id)
    if (!node) return []
    found.push(node)
    level = node[3]
  }
  return found
}

const index = (lang) => lang === 'fr' ? 2 : 1

export const parentOf = (path) => path.split('/').slice(0, -1).join('/')
export const childrenOf = (path) => path ? chain(path).at(-1)?.[3] || [] : CATEGORIES
export const nameOf = (node, lang) => node[index(lang)]
export const catName = (path, lang) => chain(path).at(-1)?.[index(lang)] || path
export const isIn = (itemCat, path) => !path || itemCat === path || itemCat.startsWith(path + '/')
// Both languages, so a search works whichever one is shown.
export const searchText = (path) => chain(path).map(n => n[1] + ' ' + n[2]).join(' ')

// Picture stand-in for a listing. The most specific matching path wins.
const ICONS = {
  women: '👚', men: '👕', 'women/shoes': '👢', 'men/shoes': '👟', 'women/bags': '👜', 'women/accessories': '🧣', 'men/accessories': '🧢', 'women/beauty': '🧴', 'men/grooming': '🧴',
  home: '🏠', 'home/furniture': '🪑', 'home/furniture/shelves': '🗄️', 'home/appliances': '🔌', 'home/appliances/fridges': '🧊', 'home/appliances/microwaves': '🍲', 'home/appliances/kettles': '🫖', 'home/appliances/coffee': '☕', 'home/appliances/other': '🍚',
  'home/cookware': '🍳', 'home/tools': '🥄', 'home/tableware': '🍽️', 'home/household': '🧹', 'home/storage': '📦', 'home/textiles': '🛏️', 'home/decor': '💡', 'home/office': '📎',
  electronics: '🔌', 'electronics/computers': '💻', 'electronics/phones': '📱', 'electronics/audio': '🔊', 'electronics/gaming': '🎮',
  books: '📚', 'books/media': '🎵', sports: '🏋️', 'sports/cycling': '🚲', hobbies: '🎨',
}
export function iconFor(path) {
  for (let p = path; p; p = parentOf(p)) if (ICONS[p]) return ICONS[p]
  return '🛍️'
}

export const CONDITIONS = ['new', 'very_good', 'good', 'used']

// id: [English, French, swatch]
export const COLOURS = {
  black: ['Black', 'Noir', '#1D1D1B'],
  white: ['White', 'Blanc', '#FFFFFF'],
  grey: ['Grey', 'Gris', '#9A9A96'],
  brown: ['Brown', 'Marron', '#8A5A34'],
  beige: ['Beige', 'Beige', '#E3CFA8'],
  red: ['Red', 'Rouge', '#D32F2F'],
  orange: ['Orange', 'Orange', '#EE7203'],
  yellow: ['Yellow', 'Jaune', '#F5C518'],
  green: ['Green', 'Vert', '#2E8B57'],
  blue: ['Blue', 'Bleu', '#2563C9'],
  purple: ['Purple', 'Violet', '#7B4FB0'],
  pink: ['Pink', 'Rose', '#EC7FA9'],
  multi: ['Multicolour', 'Multicolore', 'linear-gradient(135deg, #D32F2F, #F5C518, #2563C9)'],
}
export const colourName = (id, lang) => COLOURS[id]?.[lang === 'fr' ? 1 : 0] || ''

// Suggestions in the sell form; any other brand can be typed.
export const BRANDS = ['Apple', 'Bosch', 'Decathlon', 'Dyson', 'H&M', 'HP', 'IKEA', 'JBL', 'Levi\'s', 'Logitech', 'Moulinex', 'Nike', 'Philips', 'Samsung', 'Tefal', 'Uniqlo', 'Zara']
// "ikea " and "Ikea" are the same brand.
export const tidyBrand = (text) => BRANDS.find(b => b.toLowerCase() === text.trim().toLowerCase()) || text.trim()

export function sizesFor(path) {
  if (/^(women|men)\/shoes/.test(path)) return ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45']
  if (/^(women|men)\/clothing/.test(path)) return ['XS', 'S', 'M', 'L', 'XL']
  return []
}
