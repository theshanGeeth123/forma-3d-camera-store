import gear from './gear.json' with { type: 'json' }
import photos from './captions.json' with { type: 'json' }
export const money = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
export const finishes = [
  ['Matte Black', '#222325'],
  ['Titanium Silver', '#bdbebb'],
  ['Pearl White', '#f4f3ee'],
  ['Midnight Blue', '#26364c'],
  ['Champagne Gold', '#cfb38b'],
  ['Forest Green', '#324c40'],
  ['Graphite', '#62666a'],
] as const
export const categories = [
  'Mirrorless cameras',
  'DSLR cameras',
  'Cinema cameras',
  'Compact cameras',
  'Vintage cameras',
  'Prime lenses',
  'Zoom lenses',
  'Telephoto lenses',
  'Tripods',
  'Camera gimbals',
  'Studio lighting',
  'External flash units',
  'Camera accessories',
]
export const kinds = ['Cameras', 'Lenses', 'Support', 'Lighting', 'Accessories']
export const family = (c: number) => (c < 5 ? 0 : c < 8 ? 1 : c < 10 ? 2 : c < 12 ? 3 : 4)
export const genres = ['Landscape', 'Portrait', 'Wildlife', 'Street', 'Night']
export const gallery = Object.entries(photos)
  .filter(([id]) => genres.includes(id[0].toUpperCase() + id.slice(1).replace('2', '')))
  .map(([id, a]) => ({ ...a, id, genre: id[0].toUpperCase() + id.slice(1).replace('2', '') }))
export type Hotspot = { title: string; xyz: number[]; text: string }
export type Product = {
  id: string
  name: string
  cat: number
  price: number
  description: string
  specs: Record<string, string>
  colors: number[]
  review: string
  defaultLens: string
  genre: number
  points: Hotspot[]
  rating: number
  stock: number
}
export type Config = { id: string; color: number; lens: string }
export type Line = Config & { qty: number }
const catalog: Product[] = []
function add(p: Omit<Product, 'rating' | 'stock'>) {
  const i = catalog.length
  catalog.push({
    ...p,
    rating: [4.9, 4.8, 4.7, 4.9, 4.8, 4.6, 5, 4.7][i % 8],
    stock: p.id === 'twin' ? 1 : i % 7 === 5 ? 3 : 6 + ((i * 3) % 13),
  })
}
type Body = [
  string,
  string,
  number,
  number,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  number,
]
const bodies: Body[] = [
  [
    'x1',
    'Forma X1',
    0,
    3499,
    '61 MP full-frame',
    '8K / 30p',
    '5-axis IBIS',
    '20 fps',
    '684 g',
    '50',
    'A high-resolution hybrid for the studio and the street. A machined metal top plate puts shutter speed and exposure under your fingertips.',
    'I could crop from a wide interior to the joinery and still deliver both frames.',
    0,
  ],
  [
    'n2',
    'Forma N2',
    0,
    4299,
    '45 MP stacked',
    '8K / 60p',
    '8-stop IBIS',
    '40 fps',
    '751 g',
    'zoom',
    'A deep grip, a stacked sensor and a quiet electronic shutter for events that unfold in an instant.',
    'The grip stays comfortable through both halves of a match.',
    2,
  ],
  [
    'air',
    'Forma Air',
    0,
    1799,
    '26 MP APS-C',
    '4K / 60p',
    '5-axis IBIS',
    '15 fps',
    '413 g',
    '35',
    'A compact mirrorless camera with a corner finder, a fast mechanical shutter and a coat-pocket prime.',
    'The off-centre finder lets me keep an eye on people entering the frame.',
    3,
  ],
  [
    'range',
    'Forma R1',
    0,
    3899,
    '47 MP full-frame',
    '4K / 30p',
    'Sensor shift',
    '10 fps',
    '605 g',
    '35',
    'A low-profile rangefinder body with paired optical windows and dedicated, engraved shutter controls.',
    'The flat deck packs cleanly into my small cross-body bag.',
    1,
  ],
  [
    'd7',
    'Reflex D7',
    1,
    2399,
    '36 MP full-frame',
    '4K / 30p',
    'Lens based',
    '9 fps',
    '883 g',
    'zoom',
    'An optical pentaprism and a generous top display put the essentials in view during long studio days.',
    'Metering is clear from above when the camera sits on a low tripod.',
    1,
  ],
  [
    'd5',
    'Reflex D5',
    1,
    4599,
    '30 MP full-frame',
    '4K / 60p',
    'Lens based',
    '14 fps',
    '1,185 g',
    '85',
    'A sealed field DSLR with an integrated portrait grip, twin batteries and duplicate controls for vertical frames.',
    'Changing orientation without moving my hand off the shutter makes a difference.',
    2,
  ],
  [
    'c6',
    'Motion C6',
    2,
    4899,
    'Super 35',
    '6K / 60p',
    'Gyro data',
    '14 stops',
    '982 g',
    'wide',
    'A modular cinema cube with a removable handle and side I/O, designed for handheld work and small crews.',
    'Routing the monitor cable down the side kept the top handle clear.',
    4,
  ],
  [
    'c12',
    'Motion C12',
    2,
    9899,
    'Full-frame CMOS',
    '12K / 30p',
    'Gyro data',
    '16 stops',
    '2.2 kg',
    '50',
    'A production body with dual support rods, an adjustable director’s monitor and a rear battery plate.',
    'The rail spacing made my focus motor quick to mount.',
    0,
  ],
  [
    'p28',
    'Pocket 28',
    3,
    899,
    '24 MP APS-C',
    '4K / 30p',
    'Optical',
    '8 fps',
    '278 g',
    '',
    'A slim, fixed 28 mm-equivalent compact. A short start-up and one-handed controls keep it ready on a busy street.',
    'A whole afternoon of walking and I barely noticed the strap.',
    3,
  ],
  [
    'p90',
    'Pocket 90',
    3,
    1099,
    '20 MP 1-inch',
    '4K / 60p',
    'Optical',
    '18 fps',
    '385 g',
    '',
    'The telescoping 24–90 mm equivalent lens folds into a travel body with a moulded grip and hot shoe.',
    'The extra reach was just right for isolating a figure across a square.',
    0,
  ],
  [
    'f3',
    'Archive F3',
    4,
    1599,
    '35 mm film',
    'Manual wind',
    'Optical finder',
    '1/4000 s',
    '572 g',
    '50',
    'A mechanical film body with a manual advance lever, a bright split-image screen and an engraved speed dial.',
    'I can wind on and set the next exposure by touch.',
    3,
  ],
  [
    'twin',
    'Archive Twin',
    4,
    2199,
    '6 × 6 film',
    '120 roll film',
    'Waist-level',
    '1/500 s',
    '1,038 g',
    '',
    'A twin-lens reflex with a folding viewing hood. Compose on the upper lens and expose through the lower 80 mm lens.',
    'The square screen slowed me down in the best way for portraits.',
    1,
  ],
]
for (const [
  id,
  name,
  cat,
  price,
  sensor,
  video,
  stabilization,
  speed,
  weight,
  defaultLens,
  description,
  review,
  genre,
] of bodies) {
  const isTwin = id === 'twin',
    small = cat === 3
  const points = isTwin
    ? [
        {
          title: 'Viewing hood',
          xyz: [0, 104, 2],
          text: 'Shade the focusing screen and compose at waist height.',
        },
        {
          title: 'Taking lens',
          xyz: [0, -33, 46],
          text: 'The lower 80 mm lens exposes the square negative.',
        },
        {
          title: 'Focus wheel',
          xyz: [-54, -20, -14],
          text: 'Move both optics together for matched focus.',
        },
      ]
    : [
        {
          title: 'Control dial',
          xyz: [small ? -45 : -58, small ? 33 : cat === 2 ? 62 : 43, -24],
          text: 'Adjust the exposure without digging through a menu.',
        },
        {
          title: defaultLens ? 'F mount' : 'Fixed optics',
          xyz: [27, -13, 3],
          text: defaultLens
            ? 'A short bayonet coupling keeps the optical axis aligned.'
            : 'A matched optical system keeps the body compact.',
        },
        {
          title: cat === 4 ? 'Film door' : cat === 2 ? 'I/O panel' : 'Grip',
          xyz: [small ? -49 : -58, -9, cat === 2 ? -18 : 6],
          text:
            cat === 4
              ? 'Open the rear door to load the next roll.'
              : cat === 2
                ? 'Connect a monitor and external audio.'
                : 'A textured surface keeps your hand steady.',
        },
      ]
  add({
    id,
    name,
    cat,
    price,
    colors: ['x1', 'range', 'f3', 'p28'].includes(id) ? [1, 0, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5],
    description,
    specs: {
      [cat === 4 ? 'Format' : 'Sensor']: sensor,
      [cat === 4 ? 'Transport' : 'Video']: video,
      [cat === 4 ? 'Finder' : 'Stabilisation']: stabilization,
      [cat === 4 ? 'Shutter' : cat === 2 ? 'Dynamic range' : 'Burst']: speed,
      Weight: weight,
      Mount: defaultLens ? 'Forma F' : 'Fixed',
    },
    review,
    defaultLens,
    genre,
    points,
  })
}
type Lens = [
  string,
  string,
  number,
  number,
  string,
  string,
  string,
  number,
  number,
  number,
  string,
  string,
  number,
]
const lenses: Lens[] = [
  [
    '50',
    'F 50mm F1.4',
    5,
    649,
    '50 mm',
    'f/1.4',
    '11 elements · 9 groups',
    67,
    76,
    76,
    'A normal prime with a gently rounded nine-blade aperture. The knurled focus ring gives precise control over the plane of focus.',
    'Window-light portraits hold their contrast even wide open.',
    1,
  ],
  [
    '35',
    'F 35mm F1.8',
    5,
    449,
    '35 mm',
    'f/1.8',
    '9 elements · 8 groups',
    52,
    66.8,
    45.4,
    'A small everyday prime. Its moderately wide perspective includes the surroundings without pushing the subject into the distance.',
    'This little prime has stayed on my camera all month.',
    3,
  ],
  [
    '85',
    'F 85mm F1.2',
    5,
    1599,
    '85 mm',
    'f/1.2',
    '15 elements · 11 groups',
    95,
    101.3,
    124,
    'A large front element and long focus throw make this a deliberate portrait lens with soft backgrounds.',
    'Fine eyelashes stay crisp against very soft backgrounds.',
    1,
  ],
  [
    'macro',
    'F 100mm Macro',
    5,
    849,
    '100 mm',
    'f/2.8',
    '14 elements · 10 groups',
    62,
    82.5,
    140,
    'A 1:1 reproduction lens for product details and small natural subjects, with enough room to light the scene.',
    'The working distance leaves enough room for a diffuser.',
    2,
  ],
  [
    'zoom',
    'F 24–70mm F2.8',
    6,
    1299,
    '24–70 mm',
    'f/2.8',
    '19 elements · 15 groups',
    82,
    87.6,
    122.5,
    'A constant-aperture standard zoom for events. Switch from a wide establishing frame to a tight portrait in one movement.',
    'I can reframe during a take without changing my exposure.',
    3,
  ],
  [
    'wide',
    'F 16–35mm F4',
    6,
    999,
    '16–35 mm',
    'f/4',
    '16 elements · 12 groups',
    72,
    88.2,
    105.2,
    'A wide zoom with a petal hood to shade the corners of the frame. Made for interiors, night skies and sweeping landscapes.',
    'The 16 mm end gives my interiors room to breathe.',
    0,
  ],
  [
    'tele',
    'F 70–200mm F2.8',
    7,
    2199,
    '70–200 mm',
    'f/2.8',
    '21 elements · 17 groups',
    77,
    89.2,
    201.6,
    'A stabilised telephoto zoom with a rotating tripod collar for field sports, performance and distant portraits.',
    'The collar makes changing to vertical framing painless.',
    2,
  ],
  [
    'sport',
    'F 400mm F4',
    7,
    6499,
    '400 mm',
    'f/4',
    '18 elements · 12 groups',
    112,
    123.7,
    290.2,
    'A long prime with a broad support foot, a white barrel and low-dispersion elements for wildlife work.',
    'Balancing the lens on a monopod saved my shoulders in the field.',
    2,
  ],
]
for (const [
  id,
  name,
  cat,
  price,
  focal,
  aperture,
  glass,
  filter,
  w,
  l,
  description,
  review,
  genre,
] of lenses)
  add({
    id,
    name,
    cat,
    price,
    description,
    review,
    genre,
    colors: [cat === 7 ? 2 : 0],
    defaultLens: '',
    specs: {
      'Focal length': focal,
      'Max. aperture': aperture,
      Optics: glass,
      Filter: 'Ø ' + filter + ' mm',
      Dimensions: w + ' × ' + l + ' mm',
      Mount: 'Forma F',
    },
    points: [
      {
        title: 'Front element',
        xyz: [0, 0, l],
        text: 'The front coating controls flare from bright light.',
      },
      {
        title: 'Focus ring',
        xyz: [-w * 0.42, w * 0.2, l * 0.58],
        text: 'A tactile surface allows precise manual adjustment.',
      },
      {
        title: 'Bayonet',
        xyz: [23, 0, 4],
        text: 'Align the index mark with the F mount to attach the lens.',
      },
    ],
  })
const fieldNotes = [
  'The leg locks are easy to find with gloves.',
  'A slow pan across the set stayed steady.',
  'A comfortable grip for following a couple down the aisle.',
  'The two handles helped keep my horizon level.',
  'The barn doors let me keep spill away from the background.',
  'Round catchlights and a very even spread across the face.',
  'I matched my practical lights in seconds.',
  'The tilt head is handy in a room with a white ceiling.',
  'Excellent falloff at the edge of a small portrait set.',
  'The vertical release feels familiar from the first frame.',
  'The latches stayed shut after a week on the road.',
  'The suspension kept handling noise out of my interviews.',
]
gear.forEach((g, i) =>
  add({
    id: g.slug,
    name: g.name,
    cat: [8, 8, 9, 9, 10, 10, 10, 11, 11, 12, 12, 12][i],
    price: g.price,
    specs: g.specs as unknown as Record<string, string>,
    description: g.desc,
    points: g.hotspots,
    colors: [6, 0, 3],
    review: fieldNotes[i],
    defaultLens: '',
    genre: [0, 4, 3, 2, 1, 1, 3, 4, 1, 1, 0, 3][i],
  }),
)
export const products = catalog
export const byId = Object.fromEntries(products.map((p) => [p.id, p])) as Record<string, Product>
export const featured = ['x1', 'n2', 'air']
export const configuration = (p: Product): Config => ({ id: p.id, color: p.colors[0], lens: p.defaultLens })
export const unitPrice = (c: Config) =>
  byId[c.id].price + (c.lens ? byId[c.lens].price - byId[byId[c.id].defaultLens].price : 0)
export const keyOf = (c: Config) => [c.id, c.color, c.lens].join(':')
export const preview = (id: string) => '/products/' + id + '.webp'
export const imageOf = (id: string) => '/photos/' + id + '.webp'
export const configsValid = (c: Config) => {
  const p = byId[c.id]
  return !!p?.colors?.includes(c.color) && (p.defaultLens ? family(byId[c.lens]?.cat) === 1 : c.lens === '')
}
export const services = [
  {
    id: 'portrait',
    name: 'Portrait session',
    cost: 275,
    time: '60 min',
    detail:
      'A private sitting with two lighting setups, wardrobe guidance and six hand-retouched photographs.',
    photo: 'portrait',
    deliver: '6 retouched portraits',
  },
  {
    id: 'product',
    name: 'Product still life',
    cost: 520,
    time: '2 hours',
    detail:
      'A tabletop shoot for up to five products. Includes art direction, styling and ten high-resolution editorial stills.',
    photo: 'still',
    deliver: '10 commercial stills',
  },
  {
    id: 'hire',
    name: 'Studio hire',
    cost: 195,
    time: '2 hours',
    detail:
      'Take the 1,200 sq ft daylight studio for your own shoot. Includes a white sweep, two strobes, softboxes and grip equipment.',
    photo: 'studio',
    deliver: 'Private studio access',
  },
  {
    id: 'editorial',
    name: 'Editorial shoot',
    cost: 680,
    time: '2 hours',
    detail:
      'Work with our photographer on a fashion or artist story, from a lighting plan to twelve finished images.',
    photo: 'session',
    deliver: '12 editorial images',
  },
]
export const slots = ['09:00', '11:30', '14:00', '16:30']
export const total = (lines: Line[]) => lines.reduce((n, l) => n + unitPrice(l) * l.qty, 0)
export const makeSlot = (d: Date) =>
  d.getFullYear() +
  '-' +
  String(d.getMonth() + 1).padStart(2, '0') +
  '-' +
  String(d.getDate()).padStart(2, '0')
