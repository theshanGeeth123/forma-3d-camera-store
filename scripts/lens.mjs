// FORMA F-mount optical assemblies. Millimetres, +Y up, +Z points to subject.
// Run with Node >=22, three@0.182.0. Each mesh is a removable assembly.
// Curve tessellation and flattened typography keep the meshes mobile-friendly.
import fs from 'node:fs'
import { Color, ShapeGeometry, CylinderGeometry, PlaneGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { FontLoader } from 'three/addons/loaders/FontLoader.js'

const fonts = ['regular', 'bold'].map((weight) =>
  new FontLoader().parse(
    JSON.parse(
      fs.readFileSync(
        new URL('../examples/fonts/helvetiker_' + weight + '.typeface.json', import.meta.resolve('three')),
      ),
    ),
  ),
)
const PI = Math.PI,
  TAU = 2 * PI,
  { cos, sin, sqrt, min, max, abs, exp } = Math
const clamp = (x) => max(0, min(1, x))
const style = {}
function surface(name, hex, metal, rough) {
  const index = Object.keys(style).length
  style[name] = {
    name,
    pbrMetallicRoughness: {
      baseColorFactor: [...new Color(hex).toArray(), 1],
      roughnessFactor: rough,
      metallicFactor: metal,
    },
  }
  return index
}
const black = surface('Barrel • anodised alloy', 0x27292b, 0.63, 0.31)
const smoked = surface('Barrel • black titanium', 0x323437, 0.78, 0.3)
const grip = surface('Grip • vulcanised rubber', 0x1a1b1e, 0.03, 0.6)
const rib = surface('Grip • ribbed elastomer', 0x27292c, 0.13, 0.51)
const ridges = surface('Grip • knurled graphite', 0x2e3134, 0.46, 0.41)
const gasket = surface('Carbon • light traps', 0x08090b, 0.1, 0.62)
const blade = surface('Iris • curved blades', 0x222733, 0.58, 0.42)
const steel = surface('Stainless • bayonet', 0xa6a8ac, 0.88, 0.25)
const trim = surface('Polished • edges', 0x626569, 0.84, 0.24)
const gold = surface('Gold • contacts', 0xe8b66b, 0.83, 0.21)
const red = surface('Vermilion • alignment', 0xe24224, 0.2, 0.31)
const white = surface('Print • ivory', 0xf2f1e9, 0.12, 0.4)
const silver = surface('Print • platinum', 0xc5c6c4, 0.16, 0.42)
const orange = surface('Print • tangerine', 0xff803b, 0.16, 0.46)
const ice = surface('Ceramic • thermal coating', 0xe2dfd9, 0.28, 0.36)
const glass = surface('Glass • multicoat', 0xdddddd, 0.23, 0.092)
const irisGlass = surface('Glass • fluorite', 0x153737, 0.38, 0.139)
const rearGlass = surface('Glass • violet', 0x251e32, 0.36, 0.11)
const rubber = surface('Polymer • controls', 0x191b1d, 0.11, 0.42)
const teal = surface('Metal • optical coating', 0x1c6057, 0.63, 0.19)
const Graph = new Map()
let group,
  detail = 72
function assembly(key) {
  if (!Graph.has(key)) Graph.set(key, new Map())
  group = Graph.get(key)
}
function mesh(m) {
  if (!group.has(m)) group.set(m, { m, p: [], n: [], i: [], c: [] })
  return group.get(m)
}
function point(g, x, y, z, nx, ny, nz, color) {
  let k = g.p.length / 3
  g.p.push(x, y, z)
  g.n.push(nx, ny, nz)
  if (color) g.c.push(...color)
  return k
}
function face(g, a, b, c, d) {
  g.i.push(a, b, c, c, d, a)
}
// A surface of revolution is specified by a section of radius and axial depth.
// Follow the outside from rear to front, then down the inner wall.
function turn(m, section, n = detail, theta = 0, span = TAU) {
  const g = mesh(m),
    closed = span === TAU,
    count = closed ? n : n + 1
  for (let j = 1; j < section.length; j++) {
    const [a, b] = section[j - 1],
      [c, d] = section[j],
      len = Math.hypot(c - a, d - b)
    if (!len) continue
    const nr = (d - b) / len,
      nz = (a - c) / len
    const first = g.p.length / 3
    for (let i = 0; i < count; i++) {
      const alpha = theta + (i * span) / n,
        x = sin(alpha),
        y = cos(alpha)
      point(g, a * x, a * y, b, nr * x, nr * y, nz)
      point(g, c * x, c * y, d, nr * x, nr * y, nz)
    }
    for (let i = 0; i < n; i++) {
      const p = first + i * 2,
        q = first + ((i + 1) % count) * 2
      if (a > 0) g.i.push(p, p + 1, q)
      if (c > 0) g.i.push(q, p + 1, q + 1)
    }
  }
}
function part(m, r0, r1, z0, z1, b = 0.32, n = detail) {
  b = min(b, (z1 - z0) * 0.42, (r1 - r0) * 0.42)
  turn(
    m,
    [
      [r0, z0],
      [r1 - b, z0],
      [r1, z0 + b],
      [r1, z1 - b],
      [r1 - b, z1],
      [r0, z1],
      [r0, z0],
    ],
    n,
  )
}
function band(m, r, z, width, bevel = 0.14, n = detail) {
  const edge = min(bevel, width * 0.32)
  turn(
    m,
    [
      [r - 0.5, z],
      [r - edge, z],
      [r, z + edge],
      [r, z + width - edge],
      [r - edge, z + width],
      [r - 0.5, z + width],
    ],
    n,
  )
}
function accent(m, r, z, width, n = detail) {
  turn(
    m,
    [
      [r, z],
      [r, z + width],
    ],
    n,
  )
}
function strip(m, r, t, z, w, h, rise = 0) {
  const g = mesh(m),
    d = w / (2 * r)
  const a = point(g, r * sin(t - d), r * cos(t - d), z + h / 2, sin(t - d), cos(t - d), 0)
  const b = point(g, r * sin(t + d), r * cos(t + d), z + h / 2, sin(t + d), cos(t + d), 0)
  const c = point(
    g,
    r * sin(t + d + rise),
    r * cos(t + d + rise),
    z - h / 2,
    sin(t + d + rise),
    cos(t + d + rise),
    0,
  )
  const e = point(
    g,
    r * sin(t - d + rise),
    r * cos(t - d + rise),
    z - h / 2,
    sin(t - d + rise),
    cos(t - d + rise),
    0,
  )
  face(g, a, b, c, e)
}
function geometry(m, geo, fn) {
  const g = mesh(m),
    first = g.p.length / 3,
    p = geo.attributes.position,
    n = geo.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const [x, y, z, nx, ny, nz] = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i))
    point(g, x, y, z, nx, ny, nz)
  }
  if (geo.index) for (const k of geo.index.array) g.i.push(first + k)
  else for (let k = 0; k < p.count; k++) g.i.push(first + k)
  geo.dispose()
}
function orient(angle, r, z) {
  const a = sin(angle),
    b = cos(angle)
  return (u, v, w, nu, nv, nw) => [
    b * u + a * (r + w),
    -a * u + b * (r + w),
    z - v,
    b * nu + a * nw,
    -a * nu + b * nw,
    -nv,
  ]
}
function block(m, r, t, z, w, h, depth, b = 0.6) {
  const geo = new RoundedBoxGeometry(w, h, depth, 1, min(w / 2, h / 2, depth / 2, b))
  geometry(m, geo, orient(t, r, z))
}
function stud(m, r, t, z, width, depth, n = 20) {
  const geo = new CylinderGeometry(width, width, depth, n).rotateX(PI / 2)
  geometry(m, geo, orient(t, r, z))
}
function pin(m, r, t, z, width, depth, n = 16) {
  const geo = new CylinderGeometry(width, width, depth, n)
    .rotateX(PI / 2)
    .translate(sin(t) * r, cos(t) * r, z)
  geometry(m, geo, (...v) => v)
}
function stamp(m, str, r, t, z, size, place = 'side', tracking = 0.1, bold = 0) {
  const font = fonts[bold],
    txt = str.replaceAll('Ø', 'O')
  const advance = [...txt].map((c) => (font.data.glyphs[c]?.ha / 1000 + tracking) * size)
  let offset = -(advance.reduce((a, b) => a + b, 0) - tracking * size) / 2
  function map(x, y) {
    let a = t + x / r
    if (place === 'rim') return [sin(a) * (r + y), cos(a) * (r + y), z, 0, 0, 1]
    if (place === 'bottom') {
      a = t - x / r
      return [sin(a) * (r - y), cos(a) * (r - y), z, 0, 0, 1]
    }
    if (place === 'axial') {
      a = t + y / r
      return [sin(a) * r, cos(a) * r, z + x, sin(a), cos(a), 0]
    }
    if (place === 'rear') {
      a = t - x / r
      return [sin(a) * r, cos(a) * r, z + y, sin(a), cos(a), 0]
    }
    return [sin(a) * r, cos(a) * r, z - y, sin(a), cos(a), 0]
  }
  for (let j = 0; j < txt.length; j++) {
    const c = txt[j]
    if (c !== ' ') {
      const geom = new ShapeGeometry(font.generateShapes(c, size), 2)
      geometry(m, geom, (x, y) => map(x + offset, y - size * 0.49))
      if (str[j] === 'Ø') {
        const slash = new PlaneGeometry(0.085 * size, 1.3 * size).rotateZ(-0.7)
        geometry(m, slash, (x, y) => map(x + offset + 0.49 * size, y))
      }
    }
    offset += advance[j]
  }
}
// Continuous trapezoidal ribs and rolled end bevels.
function knurl(r, z0, z1, num, height, material = rib, skip = () => false) {
  const g = mesh(material)
  const step = TAU / num
  for (let a = 0; a < num; a++) {
    const t = a * step
    if (skip(t)) continue
    const profile = [
      [-0.441, r - height],
      [-0.29, r - 0.078],
      [-0.196, r],
      [0.196, r],
      [0.29, r - 0.078],
      [0.441, r - height],
    ]
    const pairs = []
    for (let j = 0; j < profile.length; j++) {
      const [offset, radius] = profile[j]
      const angle = t + offset * step
      const normal = angle + [-0.88, -0.55, -0.063, 0.063, 0.55, 0.88][j]
      pairs.push([
        point(g, sin(angle) * radius, cos(angle) * radius, z0, sin(normal), cos(normal), 0),
        point(g, sin(angle) * radius, cos(angle) * radius, z1, sin(normal), cos(normal), 0),
      ])
      if (j) face(g, pairs[j - 1][0], pairs[j - 1][1], pairs[j][1], pairs[j][0])
    }
  }
}
function wheel(r, z0, z1, n = 132, tooth = 0.64, m = rib) {
  part(grip, r - 3.1, r - tooth + 0.051, z0, z1, 0.35)
  knurl(r, z0 + 0.31, z1 - 0.31, n, tooth, m)
  turn(
    m,
    [
      [r - tooth + 0.02, z0],
      [r - 0.06, z0 + 0.32],
      [r - tooth + 0.02, z0 + 0.32],
    ],
    detail,
  )
  turn(
    m,
    [
      [r - tooth + 0.02, z1 - 0.32],
      [r - 0.06, z1 - 0.32],
      [r - tooth + 0.02, z1],
    ],
    detail,
  )
}
function mode(t, r, z, text = 'AF  MF', wide = false) {
  const h = wide ? 8.1 : 7.2,
    w = wide ? 19.4 : 16.9
  block(rubber, r - 0.15, t, z, w, h, 2.47, 0.85)
  block(gasket, r + 1.07, t, z, w - 2, h - 2.1, 0.66, 0.32)
  block(smoked, r + 1.66, t + 3.66 / r, z, w * 0.42, h - 2.48, 1.67, 0.6)
  for (let i = -2; i <= 2; i++)
    block(grip, r + 2.48, t + (3.66 + i * 1.07) / r, z, 0.44, h - 3.32, 0.57, 0.2)
  stamp(white, text, r + 0.18, t, z - h * 0.5 - 1.77, 1.74, 'side', 0.12)
}
function badge(t, r, z, F = 'F') {
  block(steel, r + 0.026, t, z, 6.7, 7.15, 1.26, 1.02)
  block(red, r + 0.52, t, z, 6.36, 6.92, 0.89, 0.7)
  stamp(white, F, r + 1.12, t, z, 3.44, 'side', 0, 1)
}
function dots(t, r, z) {
  stud(red, r + 0.04, t, z, 1.33, 0.64)
  stud(white, r + 0.32, t, z, 0.45, 0.18)
}
function button(r, t, z) {
  stud(gasket, r + 0.13, t, z, 5.11, 1.6, 32)
  stud(trim, r + 0.89, t, z, 4.46, 1.04, 32)
  stud(black, r + 1.48, t, z, 4.12, 0.54, 32)
  stud(rubber, r + 1.74, t, z, 3.92, 0.88, 32)
}
function scale(r, z, labels, rear = false) {
  const step = min(0.378, 12.1 / r)
  for (let j = 0; j < labels.length; j++) {
    const t = (j - (labels.length - 1) * 0.5) * step
    stamp(
      j === labels.length - 1 ? orange : white,
      labels[j],
      r + 0.18,
      t,
      z,
      2.17,
      rear ? 'rear' : 'side',
      0.08,
    )
    strip(j === labels.length - 1 ? orange : white, r + 0.15, t, z + 2.55, 0.4, 1.53)
    if (j + 1 < labels.length)
      for (let k = 1; k <= 2; k++) strip(silver, r + 0.156, t + (k * step) / 3, z + 2.93, 0.233, 0.78)
  }
}
function mount(family) {
  assembly('Rear')
  part(steel, 20.4, 25.31, -2.3, 0.37, 0.27, 64)
  part(smoked, 18.4, 22.32, -2.55, 0.345, 0.14, 64)
  part(trim, 22.22, 30.55, 0, 1.85, 0.19, 72)
  part(steel, 23.26, 30.64, 1.78, 2.3, 0.12, 72)
  part(gasket, 23, 30.57, 2.28, 3.88, 0.27, 72)
  for (let j = 0; j < 3; j++)
    turn(
      steel,
      [
        [24.8, -2.16],
        [26.48, -2.16],
        [26.48, -0.86],
        [24.8, -0.86],
      ],
      14,
      (j * TAU) / 3 + 0.04,
      1.23,
    )
  for (let j = 0; j < 10; j++) pin(gold, 20.4, PI + (j - 4.5) * 0.1, -2.63, 0.653, 0.26, 12)
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5
    pin(gasket, 28, a, -0.08, 1.25, 0.22)
    pin(steel, 28, a, -0.17, 0.84, 0.16)
  }
  part(black, 15.94, 18.75, -2.37, 3.19, 0.4, 48)
  turn(
    rearGlass,
    [
      [0, -1.49],
      [6, -1.41],
      [12, -0.89],
      [16, 0.06],
      [16, 1.99],
      [0, 2.65],
    ],
    48,
  )
  const r = family === 'sport' ? 33.9 : 31.77
  assembly('Barrel')
  part(black, 23, r, 3.64, 7.16, 0.56)
  band(trim, r + 0.04, 4.22, 0.46)
  dots(0, r, 5.8)
  stamp(
    silver,
    'F  •  03 ' +
      { 35: 'BR', 50: 'AS', 85: 'UL', macro: 'MC', zoom: 'ZM', wide: 'WA', tele: 'ED', sport: 'SP' }[
        family
      ] +
      '  760',
    r + 0.1,
    PI,
    6,
    1.41,
    'side',
    0.066,
  )
}
function optics(R, Z) {
  assembly('Optic')
  part(smoked, R - 3, R, Z - 3.8, Z + 2.9, 0.4, 48)
  turn(
    irisGlass,
    [
      [0, Z - 4.46],
      [R * 0.49, Z - 3.88],
      [R - 2, Z - 2],
      [R - 2, Z + 0.67],
      [R * 0.68, Z + 2.71],
      [0, Z + 4.02],
    ],
    52,
  )
  band(teal, R + 0.11, Z - 0.4, 0.93, 0.12, 52)
  assembly('OpticIris')
  const z = Z + 7.86
  part(black, R - 3.2, R + 0.88, z - 1.58, z + 1.78, 0.28, 48)
  part(steel, R - 1.4, R - 0.76, z + 1.75, z + 2.09, 0.15, 48)
  const g = mesh(blade)
  for (let k = 0; k < 11; k++) {
    const a = (k * TAU) / 11
    const lift = z + 0.132 * k
    const P = (rad, t, d) => point(g, rad * sin(t + a), rad * cos(t + a), lift + d, 0, 0, 1)
    face(g, P(R * 0.44, 0, 0.12), P(R * 0.44, 0.578, 0.12), P(R - 0.86, 1.22, 0.12), P(R - 1, 0.49, 0.12))
    pin(gold, R - 0.5, a, z + 2.04, 0.47, 0.15, 8)
  }
  turn(
    gasket,
    [
      [R * 0.428, z + 0.076],
      [R - 0.5, z + 0.076],
    ],
    48,
  )
}

// Broad and narrow reflections approximate successive AR coatings.
// Colours are linear and the actual PBR specular lobe stays live.
function glassColor(x, y, q, prime) {
  const shift = prime === 85 ? 0.022 : 0
  const dark = [0.0014 + 0.0009 * (1 - y), 0.0028 + 0.0017 * (1 - y), 0.005 + 0.0022 * (1 - y)]
  const add = (k, r, g, b) => {
    dark[0] += k * r
    dark[1] += k * g
    dark[2] += k * b
  }
  const band = (p, width) => exp(-(((q - p) / width) ** 2))
  const patch = (cx, cy, u, v) => exp(-2 * ((x - cx) ** 2 / u ** 2 + (y - cy) ** 2 / v ** 2))
  const s = clamp((q - 0.366) / 0.2) * clamp((1 - q) / 0.09)
  add(s, 0.0061, 0.0113, 0.0161)
  add(band(0.67, 0.15) * clamp(0.51 - 0.87 * x - 0.41 * y), 0.023, 0.022, 0.051)
  add(band(0.882, 0.11) * clamp(0.63 + x + 0.5 * y), 0.011, 0.031, 0.027)
  add(band(0.45, 0.03) * (0.84 - x), 0.017, 0.044, 0.023)
  add(band(0.537, 0.07) * clamp(0.84 - 1.74 * y), 0.025, 0.007, 0.031)
  add(band(0.951, 0.035) * clamp(0.33 + 0.83 * y - 0.91 * x), 0.049, 0.031, 0.071)
  add(band(0.84, 0.021) * clamp(0.25 - 1.44 * y), 0.025, 0.065, 0.048)
  add(band(0.696, 0.014) * clamp(0.35 + 1.55 * y), 0.007, 0.013, 0.036)
  add(band(0.31, 0.063) * clamp(0.32 - 0.73 * y), 0.005, 0.014, 0.018)
  add(patch(-0.46, 0.44, 0.57, 0.724), 0.024, 0.097, 0.129)
  add(patch(0.46, -0.53, 0.75, 0.51), 0.067, 0.029, 0.111)
  add(patch(0.643, -0.51, 0.36, 0.23), 0.079, 0.066, 0.057)
  add(patch(-0.22, 0.16, 0.24, 0.14), 0.119, 0.307, 0.177)
  add(patch(-0.305, 0.126, 0.092, 0.091), 0.124, 0.242, 0.137)
  add(patch(0.183, 0.261, 0.14, 0.125), 0.06, 0.013, 0.07)
  add(patch(0.065, 0.093, 0.067, 0.047), 0.054, 0.121, 0.157)
  add(patch(0.43, -0.028, 0.059, 0.109), 0.195, 0.101, 0.066)
  add(patch(-0.28 + shift, 0.65, 0.517, 0.17), 0.024, 0.19, 0.163)
  add(patch(-0.59, 0.28, 0.215, 0.33), 0.014, 0.052, 0.092)
  add(patch(0.3, -0.208, 0.071, 0.044), 0.092, 0.042, 0.18)
  return dark.map((n) => clamp(n))
}
function dome(r, z, d, prime, N = 88, K = 36) {
  const g = mesh(glass)
  // Slightly different reflection tints and curvature for each optical formula.
  const variants = {
    35: [0.193, 0.81, 1.03, 0.76, 0.105],
    85: [-0.118, 1.16, 0.77, 1.14, -0.165],
    macro: [0.285, 1.57, 0.66, 1.04, 0.163],
    zoom: [-0.235, 1.39, 1.12, 0.58, 0.028],
    wide: [0.096, 1.61, 0.92, 0.71, 0.184],
    tele: [0.142, 0.73, 1.02, 0.99, -0.166],
    sport: [-0.183, 0.96, 1.28, 0.62, -0.128],
  }
  const coating = variants[prime]
  function pointOn(x, y, lift = 0, tone) {
    const sx = (x * 2 * d) / r,
      sy = (y * 2 * d) / r,
      norm = sqrt(sx * sx + sy * sy + 1)
    const q = Math.hypot(x, y)
    if (!coating)
      return point(
        g,
        r * x,
        r * y,
        z + d * (1 - q * q) + lift,
        sx / norm,
        sy / norm,
        1 / norm,
        tone ?? glassColor(x, y, q, prime),
      )
    const [theta, u, v, w, curve] = coating,
      a = cos(theta),
      b = sin(theta)
    const [red, green, blue] = tone ?? glassColor(x, y, q + q * (1 - q) * curve, prime)
    const hue = [clamp(u * red + 0.055 * green), clamp(v * green), clamp(w * blue)]
    return point(
      g,
      r * (a * x - b * y),
      r * (a * y + b * x),
      z + d * (1 - q * q) + lift,
      (a * sx - b * sy) / norm,
      (a * sy + b * sx) / norm,
      1 / norm,
      hue,
    )
  }
  const center = pointOn(0, 0)
  for (let k = 0; k < K; k++) {
    const q = (k + 1) / K
    const base = g.p.length / 3
    for (let j = 0; j < N; j++) pointOn(sin((j * TAU) / N) * q, cos((j * TAU) / N) * q)
    for (let j = 0; j < N; j++) {
      const a = base + j,
        b = base + ((j + 1) % N)
      if (k === 0) g.i.push(center, b, a)
      else face(g, a - N, b - N, b, a)
    }
  }
  // Small rectangular softbox catchlights, curved on the front surface.
  function box(cx, cy, w, h, turn0, color, strength = 0.73) {
    const a = cos(turn0),
      b = sin(turn0)
    const res = 6
    for (let j = 0; j <= res; j++) {
      const Y = (j / res - 0.5) * h
      for (let k = 0; k <= res; k++) {
        const X = (k / res - 0.5) * w
        const x = cx + a * X - b * Y,
          y = cy + a * Y + b * X
        const curve = 1 - 0.16 * Math.hypot(x, y) ** 2
        const v = glassColor(x, y, Math.hypot(x, y), prime)
        const m = clamp((j * 0.21 + 0.27) * (1 - 0.069 * k)) * strength
        let p = pointOn(
          x * curve,
          y * curve,
          0.055,
          v.map((s, t) => s * (1 - m) + color[t] * m),
        )
        if (j && k) face(g, p - res - 2, p - res - 1, p, p - 1)
      }
    }
  }
  box(-0.345, 0.663, 0.444, 0.217, 0.41, [0.445, 0.838, 0.795], 0.46)
  box(-0.606, 0.528, 0.092, 0.234, 0.49, [0.436, 0.725, 0.904], 0.42)
  box(-0.264, 0.18, 0.151, 0.083, -0.269, [0.405, 0.955, 0.732], 0.84)
  box(-0.178, 0.158, 0.022, 0.078, -0.27, [0.59, 0.944, 0.821], 0.73)
  box(0.106, 0.251, 0.098, 0.147, -0.117, [0.826, 0.379, 0.878], 0.56)
  box(0.47, -0.456, 0.243, 0.097, 0.62, [0.646, 0.436, 0.939], 0.37)
  box(0.61, -0.356, 0.049, 0.113, 0.54, [0.519, 0.374, 0.74], 0.39)
  box(-0.284, -0.171, 0.063, 0.039, 0.07, [0.373, 0.768, 0.546], 0.51)
  box(0.17, 0.097, 0.048, 0.031, -0.46, [0.698, 0.936, 0.952], 0.87)
  box(0.405, 0.055, 0.032, 0.13, 0.163, [0.971, 0.634, 0.354], 0.55)
  box(0.276, -0.156, 0.087, 0.029, -0.1, [0.364, 0.544, 0.956], 0.62)
}
function front(key, r, end, filter, lens, engrave, aperture, legend, coat = black) {
  const rad = filter * 0.5,
    D = rad - lens,
    t = end - 2.33
  assembly('Front')
  const bevel = min(0.64, (r - rad) * 0.32)
  const rim = max(r, rad + 1.11)
  turn(coat, [
    [rad, end - 6.62],
    [rim - 0.7, end - 6.62],
    [rim, end - 5.9],
    [rim, end - bevel],
    [rim - bevel, end],
    [rad + 0.31, end],
    [rad, end - 0.45],
    [rad, t],
    [rad, end - 6.62],
  ])
  turn(
    trim,
    [
      [rad + 0.43, end - 0.05],
      [rad + 0.135, end - 0.212],
      [rad, t],
    ],
    detail,
  )
  for (let j = 0; j < 3; j++) {
    const c = end - 0.6 - 0.48 * j
    turn(gasket, [
      [rad - 0.08, c],
      [rad - 0.4, c - 0.19],
      [rad - 0.08, c - 0.37],
    ])
  }
  // Stepped engraving recess and knife-edge internal baffles.
  turn(grip, [
    [rad - 0.02, t - 1],
    [rad - 0.02, t],
    [rad - 0.52, t + 0.27],
    [lens + 0.968, t + 0.27],
    [lens + 0.5, t - 0.18],
    [lens + 0.5, t - 0.91],
    [rad - 0.02, t - 1],
  ])
  turn(black, [
    [lens + 0.47, t - 0.12],
    [lens + 0.33, t - 0.21],
    [lens + 0.29, t - 1.13],
    [lens + 0.09, t - 1.25],
    [lens + 0.02, t - 2],
    [lens - 0.39, t - 2.29],
    [lens - 0.4, t - 4.3],
    [lens - 0.72, t - 4.68],
    [lens - 0.717, t - 8.55],
  ])
  const pitch = min(2.32, max(1.59, (D - 1.49) * 0.514))
  const R = (rad + lens + 0.36) / 2
  stamp(white, 'F O R M A    O P T I C S', R, 0, t + 0.34, pitch, 'rim', 0.15, 1)
  stamp(white, engrave + '  ' + aperture, R, PI, t + 0.34, pitch, 'bottom', 0.117)
  stamp(silver, legend, R, -PI / 2, t + 0.34, pitch * 0.8, 'rim', 0.14)
  stamp(silver, 'Ø ' + filter, R, PI / 2, t + 0.34, pitch * 0.88, 'rim', 0.08)
  for (const angle of key === 35 ? [1.095, 2.046, 4.237, 5.188] : [0.934, 2.19, 4.095, 5.348]) {
    pin(gasket, R, angle, t + 0.3, 0.785, 0.16, 14)
    pin(trim, R, angle, t + 0.387, 0.429, 0.058, 8)
  }
  assembly('FrontGlass')
  const Q = lens - 0.76
  turn(
    gasket,
    [
      [Q - 2, end - 13],
      [Q + 0.13, end - 13],
      [Q + 0.13, t - 4.35],
      [Q - 0.39, t - 4.35],
      [Q - 0.39, t - 5.67],
      [Q - 2, t - 8.45],
      [Q - 2, end - 13],
    ],
    64,
  )
  turn(
    irisGlass,
    [
      [0, end - 13.79],
      [Q * 0.54, end - 13.65],
      [Q, end - 12.13],
      [Q, end - 10.33],
      [0, end - 10.33],
    ],
    64,
  )
  dome(Q, t - 5.44, min(4.62, Q * 0.175), key, key === 50 ? 112 : 82, key === 50 ? 48 : 31)
}
function conic(r0, r1, z0, z1, m = black, inside = 21.8) {
  turn(m, [
    [inside, z0],
    [r0 - 0.6, z0],
    [r0, z0 + 0.56],
    [r1, z1 - 0.46],
    [r1 - 0.3, z1],
    [inside, z1],
    [inside, z0],
  ])
}
function hero() {
  detail = 96
  mount('50')
  optics(20.41, 27.24)
  assembly('Barrel')
  conic(31.62, 35.76, 7.08, 10.24, smoked)
  part(gasket, 21.42, 34.28, 10, 21.4)
  // The aperture collar has a double knurled surface interrupted by engraved detents.
  part(black, 32.29, 35.48, 10.29, 20.75, 0.32)
  scale(35.48, 15.21, ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16', 'A'], true)
  knurl(36.04, 10.71, 20.29, 116, 0.59, ridges, (t) => abs(t - PI) > 1.45)
  band(trim, 35.66, 10.49, 0.36)
  band(trim, 35.66, 20.18, 0.31)
  part(black, 21.43, 35.52, 21.03, 37.3, 0.41)
  band(smoked, 35.86, 21.54, 1.21)
  strip(white, 35.98, 0, 22.5, 1.01, 1.68)
  stamp(white, '50', 35.69, 0.29, 29.97, 5.1, 'side', 0.025, 1)
  stamp(silver, '1 : 1.4', 35.68, 0.754, 30, 2.08, 'side')
  badge(1.14, 35.54, 29.45)
  mode(1.694, 35.52, 30.52)
  button(35.52, -1.5, 29.65)
  badge(-0.765, 35.54, 29.45)
  stamp(white, '50', 35.7, -1.098, 29.9, 4.6, 'side', 0.09, 1)
  stamp(silver, 'FORMA   •   50 mm   F1.4    ASPH.', 35.7, PI, 30.1, 2.28, 'side', 0.072)
  band(trim, 35.86, 36.3, 0.54)
  assembly('Focus')
  part(gasket, 28.14, 36.26, 37.17, 62.6, 0.43)
  conic(35.88, 37.91, 37.38, 40.22, black, 27.6)
  band(smoked, 37.98, 40.17, 0.989)
  wheel(38, 41.46, 59.6, 154, 0.72, rib)
  band(smoked, 37.94, 59.81, 1.47, 0.26)
  band(trim, 37.97, 61.23, 0.21)
  part(black, 28.04, 37.85, 61.63, 69.91, 0.36)
  stamp(silver, 'F O R M A     5 0 m m   F 1 . 4    A S P H .', 38.05, 0, 65.41, 2.27, 'side', 0.05)
  stamp(white, '0.40 m   /   1.31 ft', 38.07, 1.69, 65.41, 1.92, 'side', 0.07)
  stamp(white, 'F   50   /   1.4', 38.07, -1.69, 65.41, 2.28, 'side', 0.07)
  band(red, 37.97, 68.51, 0.79, 0.1)
  front(50, 37.745, 76, 67, 25.21, '1 : 1.4   /   50 mm', 'ASPH.', 'F  SERIES')
}
function exportGLB(name) {
  // Each node deliberately stays in optical coordinates for the exploded viewer.
  const doc = {
    asset: { version: '2.0', generator: 'FORMA optical bench' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [],
    accessors: [],
    bufferViews: [],
    buffers: [{ byteLength: 0 }],
  }
  let size = 0,
    numTris = 0
  const chunks = [],
    mats = Object.values(style),
    ids = new Map()
  const mapMaterial = (k) => {
    if (!ids.has(k)) ids.set(k, doc.materials.push(mats[k]) - 1)
    return ids.get(k)
  }
  function buffer(data, stride, pos = false) {
    const id = doc.bufferViews.length
    const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
    const pad = (4 - (bytes.length % 4)) % 4
    doc.bufferViews.push({
      buffer: 0,
      byteOffset: size,
      byteLength: bytes.length,
      target: stride === 1 ? 34963 : 34962,
    })
    const index = data instanceof Uint32Array ? 5125 : 5123
    const acc = {
      bufferView: id,
      componentType: stride === 1 ? index : 5126,
      count: data.length / stride,
      type: stride === 1 ? 'SCALAR' : 'VEC3',
    }
    if (pos) {
      acc.min = [Infinity, Infinity, Infinity]
      acc.max = [-Infinity, -Infinity, -Infinity]
      for (let n = 0; n < data.length; n++) {
        const i = n % 3
        acc.min[i] = min(acc.min[i], data[n])
        acc.max[i] = max(acc.max[i], data[n])
      }
    }
    const key = doc.accessors.push(acc) - 1
    chunks.push(bytes, Buffer.alloc(pad))
    size += bytes.length + pad
    return key
  }
  for (const [key, prims] of Graph.entries()) {
    const parts = []
    for (const g of prims.values()) {
      if (!g.i.length) continue
      if (g.n.length !== g.p.length || (g.c.length && g.c.length !== g.p.length))
        throw Error('Mismatched vertex attributes')
      if (g.p.some((x) => !Number.isFinite(x))) throw Error('Invalid coordinates')
      const attributes = {
        POSITION: buffer(new Float32Array(g.p), 3, true),
        NORMAL: buffer(new Float32Array(g.n), 3),
      }
      if (g.c.length) attributes.COLOR_0 = buffer(new Float32Array(g.c), 3)
      const indices = buffer(g.p.length / 3 > 65535 ? new Uint32Array(g.i) : new Uint16Array(g.i), 1)
      numTris += g.i.length / 3
      parts.push({ attributes, indices, material: mapMaterial(g.m) })
    }
    doc.scenes[0].nodes.push(doc.nodes.length)
    doc.nodes.push({ name: key, mesh: doc.meshes.length })
    doc.meshes.push({ name: key + 'Parts', primitives: parts })
  }
  doc.buffers[0].byteLength = size
  const json = Buffer.from(JSON.stringify(doc))
  const j = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)])
  const header = Buffer.alloc(20),
    bh = Buffer.alloc(8)
  header.writeUInt32LE(0x46546c67)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(28 + j.length + size, 8)
  header.writeUInt32LE(j.length, 12)
  header.writeUInt32LE(0x4e4f534a, 16)
  bh.writeUInt32LE(size)
  bh.writeUInt32LE(0x004e4942, 4)
  fs.writeFileSync(name + '.glb', Buffer.concat([header, j, bh, ...chunks]))
  console.log(name, numTris, 'triangles,', size, 'bytes')
  Graph.clear()
}

// A short, stepped travel prime with a recessed manual aperture ring.
function travel() {
  detail = 72
  mount('35')
  optics(18.94, 13.64)
  assembly('Barrel')
  conic(31.62, 32.81, 7.08, 9.2, smoked)
  part(black, 21.28, 32.68, 9.05, 18.16, 0.42)
  knurl(33.12, 9.64, 17.61, 96, 0.47, ridges, (t) => abs(t - PI) > 1.21)
  scale(32.68, 13.68, ['1.8', '2.8', '4', '5.6', '8', '11', '16', 'A'], true)
  band(trim, 32.86, 17.43, 0.36)
  part(gasket, 21.1, 31.55, 18, 25.34, 0.41)
  part(smoked, 28.24, 32.15, 18.56, 25.24, 0.31)
  strip(white, 32.38, 0, 19.46, 0.91, 1.67)
  stamp(white, '35', 32.33, 0.23, 21.73, 3.77, 'side', 0.032, 1)
  stamp(white, '1 : 1.8   ASPH.', 32.33, 0.886, 21.86, 1.87, 'side', 0.066)
  stamp(silver, 'F    35   /   1.8   •   0.22 m', 32.31, -1.21, 21.88, 1.94)
  block(black, 32.26, 1.98, 21.9, 10.4, 4.16, 1.29, 0.48)
  block(trim, 33.08, 2.042, 21.88, 5.23, 3.21, 0.9, 0.27)
  stamp(silver, 'AF', 32.3, 1.685, 21.86, 1.95)
  stamp(silver, 'MF', 32.3, 2.25, 21.86, 1.95)
  assembly('Focus')
  // Machined edges of the focusing ring.
  part(gasket, 23.5, 31.55, 25.14, 37.65, 0.4)
  band(trim, 32.95, 25.41, 0.61)
  wheel(33.38, 26.3, 35.3, 111, 0.6, ridges)
  band(trim, 32.82, 35.37, 0.5)
  band(smoked, 31.93, 35.92, 1.91)
  assembly('Front')
  conic(31.7, 30.65, 37.45, 39.34, black, 26.28)
  front(35, 30.58, 45.4, 52, 19.15, '1 : 1.8   /   35 mm', 'ASPH.', 'F  SERIES')
  accent(trim, 30.67, 41.39, 0.28)
  accent(trim, 30.67, 42.11, 0.28)
  accent(trim, 30.67, 42.84, 0.28)
}
function hoodClips(r, z, n = 3) {
  for (let i = 0; i < n; i++) {
    const start = (TAU * i) / n - 0.44
    turn(
      black,
      [
        [r - 0.4, z],
        [r + 0.31, z + 0.52],
        [r + 0.31, z + 2.35],
        [r - 0.4, z + 2.77],
      ],
      18,
      start,
      0.91,
    )
  }
}
// A large 85/1.2 portrait lens with an extra deep optical cell.
function portrait() {
  detail = 76
  mount('85')
  optics(22.75, 39.42)
  assembly('Barrel')
  conic(31.64, 34.82, 7.08, 10.4, black)
  part(black, 23.82, 34.64, 10.2, 19.74, 0.37)
  scale(34.64, 14.93, ['1.2', '1.4', '2', '2.8', '4', '5.6', '8', '11', '16', 'A'], true)
  knurl(35.22, 10.82, 19.08, 117, 0.62, ridges, (t) => abs(t - PI) > 1.74)
  band(trim, 35.01, 10.51, 0.32)
  conic(34.11, 46.7, 19.66, 34.4, smoked, 23.7)
  band(trim, 46.52, 34.17, 0.51)
  part(black, 24.51, 46.92, 34.58, 60.09, 0.48)
  badge(1.03, 46.93, 42.71)
  button(46.93, -1.54, 45.13)
  button(46.93, 1.52, 45.25)
  mode(2.01, 46.93, 47.73)
  mode(-2.19, 46.93, 47.73, 'CLICK      —')
  stamp(white, '85', 47.08, 0.227, 44.5, 7.77, 'side', 0, 1)
  stamp(white, 'F 1.2', 47.09, 0.68, 44.36, 2.84, 'side')
  stamp(silver, 'F O R M A    |    U L T R A    P R I M E', 47.09, -0.685, 43.09, 2.74, 'side', 0.048)
  stamp(silver, '85 mm    •    MINIMUM   0.79 m     /    2.59 ft', 47.09, PI, 44.09, 2.52, 'side', 0.064)
  band(trim, 46.98, 53.39, 0.41)
  band(black, 47.12, 54.24, 5.82)
  knurl(47.61, 54.86, 59.36, 144, 0.56, smoked)
  assembly('Focus')
  part(gasket, 32, 46.88, 59.91, 111.5, 0.49)
  conic(46.56, 50.42, 60.04, 65.49, black, 32)
  wheel(50.66, 65.71, 99.34, 157, 0.82, rib)
  band(trim, 50.52, 64.95, 0.42)
  part(smoked, 38, 50.41, 99.44, 112.49, 0.56)
  accent(red, 50.49, 107.78, 1.33)
  stamp(white, '85 mm   1 : 1.2     ASPH.', 50.58, 0.45, 103.96, 2.18, 'side', 0.13)
  stamp(silver, 'F O R M A    O P T I C S', 50.58, -0.824, 103.96, 2.38, 'side', 0.116)
  band(black, 50.54, 110.08, 2.23)
  assembly('Front')
  part(gasket, 42.67, 49.07, 112, 117.84, 0.45)
  hoodClips(49.62, 113.03)
  front(85, 50.47, 124, 95, 40.46, '1 : 1.2    /    85 mm', 'ASPH.', 'F   ULTRA')
}
function distanceWindow(r, t, z, w = 28.6) {
  block(grip, r - 0.57, t, z, w, 11.4, 2.42, 1.36)
  block(trim, r + 0.46, t, z, w - 0.84, 10.26, 1.24, 0.79)
  block(gasket, r + 1.01, t, z, w - 1.65, 9.54, 0.83, 0.46)
  const W = orient(t, r + 1.516, z)
  const glyph = (text, s, y, m) => {
    const font = fonts[0],
      shape = new ShapeGeometry(font.generateShapes(text, s), 2)
    shape.computeBoundingBox()
    const width = shape.boundingBox.max.x - shape.boundingBox.min.x
    geometry(m, shape, (x, p, z0, nx, ny, nz) => W(x - width / 2, p + y, 0, nx, ny, nz))
  }
  glyph('0.32   0.4   0.7    m', 2.04, 0.91, white)
  glyph('1 : 1   1 : 2   1 : 5', 1.95, -3.31, orange)
}
// A macro with a physical magnification scale and an extending front barrel.
function closeUp() {
  detail = 68
  mount('macro')
  optics(20, 34.8)
  assembly('Barrel')
  conic(31.61, 37.93, 7.06, 16.08, smoked)
  part(black, 21.88, 38.07, 15.97, 57.5, 0.55)
  band(trim, 38.15, 16.53, 0.47)
  band(smoked, 38.31, 18.05, 3.54)
  distanceWindow(38.07, 0.14, 32.9)
  strip(white, 38.24, 0.14, 24.91, 0.72, 2.6)
  stamp(silver, 'FULL  •  LIMIT', 38.2, -1.562, 46.3, 1.93)
  mode(-1.553, 38.07, 34.05)
  mode(1.58, 38.07, 31.7, 'FULL  0.5 m', true)
  mode(1.58, 38.07, 47.12, 'AF     MF', true)
  stamp(white, '100', 38.23, 0.91, 32.17, 4.99, 'side', 0, 1)
  stamp(white, 'MACRO    1 : 1', 38.26, 0.22, 46.69, 3.35, 'side', 0.119, 1)
  stamp(silver, 'F   |    100 mm     /     F2.8', 38.25, PI, 36.21, 2.68)
  band(trim, 38.22, 54.74, 0.47)
  assembly('Focus')
  part(gasket, 26.54, 37.54, 57.41, 100.38, 0.63)
  conic(37.72, 40.93, 57.63, 61.24, smoked, 26.1)
  wheel(41.26, 61.68, 95.87, 116, 0.89, rib)
  band(black, 41.34, 67.91, 0.47)
  band(black, 41.34, 89.74, 0.47)
  conic(40.89, 37.69, 95.93, 100.48, smoked, 26.53)
  part(black, 25.84, 37.72, 100.34, 114.21, 0.51)
  band(gold, 37.89, 102.36, 0.79)
  stamp(white, '1 : 1    1 : 2     1 : 3    1 : 5    1 : 10', 37.92, 0, 107.66, 2.68, 'side', 0.114)
  for (let i = 0; i < 28; i++)
    strip(
      i % 6 ? white : orange,
      37.92,
      (i - 13.5) * 0.081,
      112.25,
      i % 6 ? 0.22 : 0.37,
      i % 6 ? 1.31 : 2.36,
    )
  assembly('Front')
  part(gasket, 25.33, 34.02, 114.06, 130.46, 0.41)
  for (let i = 0; i < 4; i++) band(smoked, 34.26, 115.72 + i * 1.15, 0.63)
  part(black, 25.45, 35.27, 121.22, 134.17, 0.49)
  stamp(silver, 'M A C R O     1 0 0   m m     F 2.8', 35.41, 0.22, 127.19, 2.59, 'side', 0.137)
  band(trim, 35.44, 132, 0.39)
  front('macro', 35.51, 140, 62, 21.07, '100 mm    1 : 2.8', 'MACRO', '1 : 1')
}
function zoomScale(r, z, names, spread = 1.21, size = 2.34) {
  for (let j = 0; j < names.length; j++) {
    const t = (j / (names.length - 1) - 0.5) * spread * 2
    stamp(white, names[j], r + 0.17, t, z, size, 'rear', 0.09)
    strip(silver, r + 0.14, t, z - 2.9, 0.31, 1.68)
  }
}
function standardZoom() {
  detail = 68
  mount('zoom')
  optics(21.61, 36.21)
  assembly('Barrel')
  conic(31.63, 38.95, 7.03, 15.31, smoked)
  part(black, 22.41, 39.27, 15.2, 41.97, 0.54)
  band(trim, 39.36, 16.34, 0.41)
  badge(-1.04, 39.27, 24.9)
  mode(1.55, 39.27, 29.21)
  mode(-1.75, 39.27, 28.65, 'LOCK      •')
  stamp(white, '24-70', 39.45, 0.41, 24.92, 4.99, 'side', 0.06, 1)
  stamp(silver, '1 : 2.8   DG', 39.46, 0.426, 31.05, 1.92, 'side', 0.146)
  button(39.27, 2.16, 27.69)
  stamp(silver, 'F O R M A    |    Z O O M', 39.48, PI, 27.83, 2.7)
  strip(white, 39.43, 0, 38.18, 1.1, 3.1)
  band(black, 39.39, 40.43, 1)
  assembly('FocusZoom')
  part(gasket, 26.22, 38.57, 41.74, 77.03, 0.32)
  part(smoked, 32.7, 39.13, 41.99, 51.16, 0.32)
  zoomScale(39.13, 46.84, ['24', '28', '35', '50', '60', '70'], 1.23, 2.62)
  conic(39.12, 42.89, 50.91, 55.08, black, 36.54)
  wheel(43.78, 55.15, 76.82, 122, 0.85, rib)
  accent(grip, 43.83, 65.47, 0.69)
  assembly('Focus')
  part(gasket, 32.88, 40.42, 76.21, 111.67, 0.62)
  part(black, 29.48, 42.47, 76.83, 91.38, 0.56)
  badge(0.928, 42.48, 83.46)
  stamp(white, '24-70 mm   F2.8      ASPH.', 42.64, -0.143, 83.45, 2.69, 'side', 0.118)
  band(red, 42.72, 89.23, 1.08)
  wheel(43.22, 91.53, 106.31, 149, 0.63, ridges)
  part(smoked, 34.8, 42.88, 106.49, 111.69, 0.46)
  assembly('Front')
  part(gasket, 34.67, 41.12, 111.56, 116.43, 0.32)
  hoodClips(41.79, 112.3)
  front('zoom', 43.14, 122.5, 82, 34.83, '1 : 2.8  /  24-70 mm', 'ASPH.', 'F   ZOOM')
}
function petal(r, start, h, thickness) {
  const g = mesh(grip),
    n = 136
  let rows = []
  for (let i = 0; i < n; i++) {
    const t = (i * TAU) / n,
      amount = 0.29 + 0.52 * cos(2 * t) ** 2 + 0.19 * cos(t) ** 2
    const z = start + h * amount,
      rr = r + 0.22 * h * amount
    const x = sin(t),
      y = cos(t),
      tangent = 1 / Math.hypot(1, 0.22)
    const v = (rad, pos, nr, nz) => point(g, rad * x, rad * y, pos, x * nr, y * nr, nz)
    rows.push([
      v(r, start, tangent, -0.22 * tangent),
      v(rr, z, tangent, -0.22 * tangent),
      v(rr, z, 0, 1),
      v(rr - thickness, z, 0, 1),
      v(rr - thickness, z, -tangent, 0.22 * tangent),
      v(r - thickness, start, -tangent, 0.22 * tangent),
    ])
  }
  for (let i = 0; i < n; i++) {
    let a = rows[i],
      b = rows[(i + 1) % n]
    for (let j = 0; j < 6; j += 2) face(g, a[j], a[j + 1], b[j + 1], b[j])
  }
}
function wideZoom() {
  detail = 68
  mount('wide')
  optics(20.48, 32.84)
  assembly('Barrel')
  conic(31.65, 35.22, 7.01, 12.13, smoked)
  part(black, 22.59, 35.29, 12.03, 30.33, 0.42)
  mode(1.61, 35.29, 22.29)
  button(35.29, -1.44, 21.42)
  stamp(white, '16-35', 35.43, 0.229, 20.62, 4.32, 'side', 0.042, 1)
  stamp(silver, '1 : 4    ASPH.', 35.44, -0.746, 20.62, 2.14)
  strip(white, 35.46, 0, 27.38, 0.87, 2.84)
  band(trim, 35.47, 29.38, 0.48)
  assembly('FocusZoom')
  part(black, 25.61, 35.29, 30.43, 52.73, 0.54)
  zoomScale(35.3, 35.19, ['16', '20', '24', '28', '35'], 0.98, 2.5)
  wheel(37.77, 39.43, 52.29, 94, 0.74, ridges)
  assembly('Focus')
  part(gasket, 27.74, 34.62, 52.55, 77.66, 0.31)
  part(smoked, 30, 36.78, 52.82, 62.51, 0.24)
  stamp(white, 'U L T R A   W I D E', 36.91, 0.401, 57.48, 2.19)
  band(trim, 36.89, 61.68, 0.44)
  wheel(37.47, 62.75, 76.42, 128, 0.61, rib)
  assembly('Front')
  conic(36.3, 38.23, 76.91, 81.17, black, 29.54)
  front('wide', 38.33, 87.52, 72, 29.79, '16-35 mm   1 : 4', 'ASPH.', 'F   ZOOM')
  part(black, 37.82, 39.91, 82.21, 86.28, 0.33)
  petal(39.91, 86.11, 19.11, 1.58)
}

// A rotating witness collar and a real Arca-style dovetail foot underneath it.
function stand(r, z, footLength = 83, drop = 18, width = 32) {
  const t = PI
  part(gasket, r - 3.31, r + 0.39, z - 8.22, z + 8.28, 0.44, 58)
  part(ice, r - 2.5, r + 2.56, z - 7.42, z + 7.55, 0.72, 58)
  band(trim, r + 2.76, z - 6.42, 0.53, 0.11, 58)
  band(trim, r + 2.76, z + 5.88, 0.53, 0.11, 58)
  for (let j = 0; j < 4; j++) strip(black, r + 2.76, (j * PI) / 2, z, 1.23, 5.14)
  block(ice, r + 5.26, -PI / 2 + 0.223, z, 15.71, 13.84, 7.46, 1.5)
  stud(gasket, r + 8.55, -PI / 2 + 0.223, z, 6.82, 4.81, 32)
  stud(trim, r + 11.26, -PI / 2 + 0.223, z, 6.94, 1.35, 32)
  stud(black, r + 14.14, -PI / 2 + 0.223, z, 7.46, 5.91, 36)
  for (let i = 0; i < 24; i++) {
    const p = (i * TAU) / 24,
      a = -PI / 2 + 0.223
    const v = orient(a, r + 13.91, z)
    const geo = new CylinderGeometry(0.42, 0.42, 4.62, 6)
      .rotateX(PI / 2)
      .translate(7.41 * sin(p), 7.41 * cos(p), 0)
    geometry(ridges, geo, v)
  }
  // Lower strut swept forward.
  const root = r + 2.28,
    base = root + drop
  const strut = new RoundedBoxGeometry(width * 0.724, 20.6, drop + 3.63, 1, 1.64)
  const plane = orient(t, root + drop * 0.5, z + 5.8)
  geometry(ice, strut, (x, y, q, nx, ny, nz) => plane(x, y - q * 0.46, q, nx, ny, nz))
  block(ice, base - 1, t, z + 10, width * 0.93, 31.6, 6.9, 2.32)
  const mid = z + footLength * 0.26
  block(ice, base + 2.38, t, mid, width, footLength, 5.78, 1.88)
  block(black, base + 5.31, t, mid, width - 0.83, footLength - 1.9, 2.44, 0.63)
  block(ridges, base + 7.21, t, mid, width - 5.19, footLength - 2.68, 2.53, 0.44)
  block(black, base + 9.32, t, mid, width - 0.35, footLength - 3.46, 2.73, 0.82)
  for (let k = -1; k <= 1; k++) {
    stud(steel, base + 10.66, PI, mid + 16.9 * k, 4.37, 0.46, 18)
    stud(gasket, base + 10.97, PI, mid + 16.9 * k, 3.08, 0.47, 18)
  }
}
function lensSwitches(r, z) {
  const t = 1.66
  mode(t, r, z, 'AF  MF')
  mode(t, r, z + 15.02, 'OS  OFF', true)
  mode(t, r, z + 30.05, '1   2   3', true)
}
function tele() {
  detail = 64
  mount('tele')
  optics(21.48, 65.98)
  assembly('Barrel')
  conic(31.62, 37.12, 7.05, 17.14, ice)
  part(ice, 22.11, 37.13, 16.5, 47.02, 0.46)
  stand(37.13, 28.11, 73, 14.2)
  strip(black, 37.39, 0, 39.15, 1.23, 4.21)
  assembly('FocusZoom')
  part(gasket, 24.52, 37.22, 46.87, 80.62, 0.48)
  part(black, 25.03, 38.19, 46.98, 56.19, 0.39)
  zoomScale(38.2, 51.96, ['70', '85', '100', '135', '180', '200'], 1.22, 2.84)
  wheel(41.62, 56.36, 81.68, 133, 1.01, rib)
  accent(grip, 41.71, 63.38, 1.58)
  accent(grip, 41.71, 72.18, 1.58)
  assembly('BarrelControls')
  conic(39.31, 40.28, 81.38, 86.42, ice)
  part(ice, 24.14, 40.31, 86.31, 138.54, 0.64)
  accent(trim, 40.41, 87.16, 0.61)
  lensSwitches(40.31, 96.64)
  stamp(black, '70-200', 40.41, 0.46, 100, 5.06, 'side', 0.046, 1)
  stamp(black, 'F 2.8    |    O S', 40.41, 0.46, 107.66, 2.41, 'side', 0.046, 1)
  badge(-0.98, 40.35, 102.94)
  stamp(black, 'F O R M A    O P T I C S', 40.43, -0.468, 119.44, 2.46, 'side', 0.13, 1)
  stamp(black, 'F    •    70 - 200 mm    F 2.8      ED', 40.49, PI, 104.84, 2.26)
  button(40.33, -1.64, 122)
  accent(black, 40.39, 134.61, 0.54)
  assembly('Focus')
  part(gasket, 26.65, 39.48, 138.1, 171.5, 0.52)
  wheel(42.11, 138.73, 171.1, 147, 0.69, grip)
  accent(rib, 42.14, 154.83, 0.61)
  assembly('Front')
  conic(41.29, 44.41, 171.21, 181.39, ice, 28.42)
  part(ice, 29.78, 44.49, 181.27, 195.13, 0.49)
  button(44.51, 1.51, 187.62)
  button(44.51, 0, 187.62)
  button(44.51, -1.51, 187.62)
  accent(red, 44.58, 193.82, 1.11)
  front('tele', 44.39, 201.56, 77, 30.39, '70-200 mm    1 : 2.8', 'ED', 'F   ZOOM')
}
function superTele() {
  detail = 68
  mount('sport')
  optics(21.89, 81.33)
  assembly('Barrel')
  conic(33.72, 39.55, 7.09, 21.11, smoked)
  part(ice, 27.77, 39.67, 21.01, 54.02, 0.81)
  // A removable top-loading clear filter.
  block(black, 39.34, 0, 35.42, 29.48, 11.62, 5.74, 2.86)
  block(trim, 42.15, 0, 35.42, 23.51, 7.34, 2.52, 0.99)
  block(rubber, 43.47, 0, 35.42, 22.36, 5.92, 1.69, 0.87)
  for (let i = -1; i <= 1; i++) strip(white, 44.41, i * 0.0561, 35.42, 0.79, 2.77)
  stamp(black, 'FILTER    40.5', 39.84, 0.827, 35.33, 2.65, 'side', 0.113, 1)
  part(ice, 28.34, 42.24, 53.71, 89.58, 0.62)
  stand(42.24, 69.78, 105.1, 22.6, 38.2)
  band(black, 42.46, 84.33, 0.69)
  assembly('BarrelControls')
  part(ice, 29.01, 42.21, 89.69, 141.93, 0.82)
  lensSwitches(42.29, 101.41)
  button(42.29, -1.57, 100.88)
  button(42.29, -1.57, 118.77)
  stamp(black, '400', 42.39, 0.286, 108.29, 8.2, 'side', 0.11, 1)
  stamp(black, 'F 4     E D    |    O S', 42.39, 0.28, 118.46, 2.48, 'side', 0.14, 1)
  stamp(black, 'F O R M A     •     F    400 mm   1 : 4', 42.41, PI, 109.77, 2.91)
  badge(-0.743, 42.22, 108.52)
  part(black, 28.23, 42.37, 141.89, 148.13, 0.74)
  band(red, 42.47, 142.94, 1.14)
  assembly('Focus')
  part(gasket, 29.01, 42.01, 147.74, 198.79, 0.47)
  wheel(44.22, 148.41, 189.58, 112, 0.98, rib)
  accent(gasket, 44.33, 155, 1.23)
  accent(gasket, 44.33, 182, 1.23)
  part(ice, 30.01, 43.75, 189.69, 212.12, 0.46)
  for (let j = 0; j < 4; j++) button(43.75, (j * PI) / 2, 201.42)
  assembly('Front')
  conic(43.68, 59.71, 211.96, 250.33, ice, 26.23)
  part(ice, 48.36, 59.74, 250.16, 273.39, 0.76)
  stamp(black, 'F O R M A     O P T I C S', 59.88, 0, 261.57, 4.49, 'side', 0.11, 1)
  stamp(black, '400 mm    F 4', 59.88, 1.48, 261.57, 3.27, 'side', 0.11, 1)
  stamp(black, 'ED    •    OS', 59.88, -1.48, 261.57, 3.27, 'side', 0.11, 1)
  band(black, 59.97, 253.48, 0.63)
  band(red, 60.02, 270.25, 1.41)
  part(gasket, 48.65, 59.86, 273.23, 283.68, 0.48)
  wheel(61.75, 273.57, 283.66, 151, 0.72, grip)
  front('sport', 61.86, 290.18, 112, 49.84, '400 mm    1 : 4', 'SUPER ED', 'F   PRO')
}
const products = [
  ['50', hero],
  ['35', travel],
  ['85', portrait],
  ['macro', closeUp],
  ['zoom', standardZoom],
  ['wide', wideZoom],
  ['tele', tele],
  ['sport', superTele],
]
const selected = new Set(process.argv.slice(2))
for (const [id, build] of products) {
  if (selected.size && !selected.has(id)) continue
  build()
  exportGLB(id)
}
