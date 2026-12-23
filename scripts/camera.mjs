// FORMA industrial design studies. Millimetres, Y up, lens seat at the origin.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { FontLoader } from 'three/addons/loaders/FontLoader.js'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const font = new FontLoader().parse(
  JSON.parse(readFileSync('node_modules/three/examples/fonts/helvetiker_bold.typeface.json')),
)
globalThis.FileReader = class {
  readAsArrayBuffer(b) {
    b.arrayBuffer().then((a) => {
      this.result = a
      this.onloadend?.()
    })
  }
}
const PI = Math.PI,
  tau = 2 * PI
let node, parts, palette
function makeMats() {
  palette = {}
  for (const [name, hex, metal, rough] of [
    ['Finish', 0xbabbba, 0.78, 0.34],
    ['Black', 0x18191b, 0.53, 0.36],
    ['Leather', 0x1c1c1c, 0.06, 0.76],
    ['Rubber', 0x101112, 0.03, 0.62],
    ['Knurl', 0x262629, 0.62, 0.38],
    ['Steel', 0xbdbebe, 0.9, 0.25],
    ['Rim', 0x636467, 0.87, 0.24],
    ['Mark', 0xf3f3ed, 0.05, 0.4],
    ['Ink', 0x121315, 0.0, 0.53],
    ['Red', 0xde331b, 0.3, 0.28],
    ['Amber', 0xeaa22f, 0.4, 0.22],
    ['LCD', 0x162125, 0.22, 0.18],
    ['Glass', 0x192736, 0.46, 0.12],
    ['Imager', 0x2a857d, 0.58, 0.15],
    ['Iris', 0x455965, 0.47, 0.24],
    ['Brass', 0xb69653, 0.72, 0.28],
    ['Contrast', 0x101113, 0.08, 0.51],
  ]) {
    const m = new T.MeshStandardMaterial({ name, color: hex, metalness: metal, roughness: rough })
    palette[name] = m
  }
}
function put(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.deleteAttribute('uv')
  g.rotateX(rx)
  g.rotateY(ry)
  g.rotateZ(rz)
  g.translate(x, y, z)
  const key = node + '|' + mat
  if (!parts.has(key)) parts.set(key, [])
  parts.get(key).push(g)
}
const box = (c, x, y, z, w, h, d, b = 0, rx = 0, ry = 0, rz = 0) =>
  put(
    b
      ? new RoundedBoxGeometry(w, h, d, b > 3 ? 3 : 1, Math.min(b, w * 0.499, h * 0.499, d * 0.499))
      : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
    rx,
    ry,
    rz,
  )
const disk = (c, x, y, z, r, d, axis = 'z', n = 48, r2 = r) =>
  put(
    new T.CylinderGeometry(r, r2, d, n),
    c,
    x,
    y,
    z,
    axis === 'z' ? PI / 2 : 0,
    0,
    axis === 'x' ? -PI / 2 : 0,
  )
function rim(c, x, y, z, rad, tube, axis = 'z', n = 48) {
  put(
    new T.TorusGeometry(rad, tube, 6, n),
    c,
    x,
    y,
    z,
    axis === 'y' ? PI / 2 : 0,
    axis === 'x' ? PI / 2 : 0,
  )
}
function type(str, c, x, y, z, h, dir = 'z', w = 0) {
  const shape = new T.ShapeGeometry(font.generateShapes(str, h), 2)
  shape.computeBoundingBox()
  const sz = shape.boundingBox.getSize(new T.Vector3())
  shape.center()
  shape.scale(w ? w / sz.x : 1, h / sz.y, 1)
  put(shape, c, x, y, z, dir === 'y' ? -PI / 2 : 0, dir === 'back' ? PI : dir === 'side' ? -PI / 2 : 0)
}
function extrude(points, z, depth, bevel, c) {
  const s = new T.Shape(points.map((p) => new T.Vector2(...p)))
  s.closePath()
  const g = new T.ExtrudeGeometry(s, {
    depth: depth - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    steps: 1,
  })
  put(g, c, 0, 0, z + bevel)
}
function screw(x, y, z, r = 1.15, side = 'z') {
  const dz = side === 'back' ? -1 : 1
  disk('Rubber', x, y, z, r * 1.15, 0.44, 'z', 16)
  disk('Rim', x, y, z + 0.24 * dz, r, 0.35, 'z', 16)
  for (const a of [0.46, 2.03]) box('Rubber', x, y, z + 0.45 * dz, r * 1.6, r * 0.31, 0.13, 0, 0, 0, a)
}
function dial(x, y, z, r, h, metal = false, shutter = false) {
  const m = metal ? 'Finish' : 'Knurl'
  disk('Rubber', x, y + 0.5, z, r + 1, 1.7, 'y')
  disk(m, x, y + h * 0.55 + 0.55, z, r, h, 'y', 60)
  for (let i = 0; i < 62; i++) {
    const a = (tau * i) / 62
    box(m, x + r * Math.sin(a), y + h * 0.55 + 0.52, z + r * Math.cos(a), 0.38, h * 0.8, 0.51, 0, 0, a)
  }
  const cap = y + h * 1.05 + 0.55
  rim(metal ? 'Rim' : 'Black', x, cap, z, r - 0.78, 0.23, 'y')
  disk(m, x, cap, z, r - 0.9, 0.36, 'y')
  if (!shutter) {
    for (let i = 0; i < 16; i++) {
      let a = (tau * i) / 16
      box(
        i === 0 ? 'Red' : metal ? 'Contrast' : 'Mark',
        x + (r - 2) * Math.sin(a),
        cap + 0.22,
        z + (r - 2) * Math.cos(a),
        0.32,
        0.13,
        i % 2 ? 0.8 : 1.8,
        0,
        0,
        a,
      )
    }
    for (let i = 0; i < 8; i++) {
      let a = (tau * i) / 8
      type(
        ['A', 'P', 'M', '1', '2', '3', 'S', 'V'][i],
        i === 0 ? 'Red' : metal ? 'Contrast' : 'Mark',
        x + (r - 4.1) * Math.sin(a),
        cap + 0.3,
        z + (r - 4.1) * Math.cos(a),
        1.75,
        'y',
      )
    }
    disk('Rim', x, cap + 0.48, z, 2.45, 0.73, 'y', 32)
  } else {
    disk('Rubber', x, cap + 0.32, z, r * 0.75, 0.9, 'y')
    disk('Steel', x, cap + 1.19, z, r * 0.64, 1.1, 'y')
    disk('Black', x, cap + 1.86, z, r * 0.46, 0.3, 'y')
  }
}
function lens(x, y, z, r, len, hood = false) {
  for (const [i, [ratio, scale, c]] of [
    [0.08, 1, 'Knurl'],
    [0.17, 1.01, 'Rim'],
    [0.27, 0.96, 'Black'],
    [0.59, 0.9, 'Knurl'],
    [0.64, 0.89, 'Steel'],
    [0.86, 0.84, 'Black'],
    [1, 0.88, 'Knurl'],
  ].entries()) {
    const last = [0, 0.08, 0.17, 0.27, 0.59, 0.64, 0.86][i]
    disk(c, x, y, z + (len * (last + ratio)) / 2, r * scale, len * (ratio - last) + 0.07, 'z', 56)
  }
  for (let i = 0; i < 92; i++) {
    let a = (tau * i) / 92
    box(
      'Black',
      x + 0.9 * r * Math.cos(a),
      y + 0.9 * r * Math.sin(a),
      z + len * 0.424,
      0.6,
      0.45,
      len * 0.28,
      0,
      0,
      0,
      a,
    )
  }
  for (let i = 0; i < 8; i++)
    rim(i === 0 ? 'Rim' : 'Black', x, y, z + len + 0.1 + i * 0.022, r * (0.81 - 0.039 * i), 0.39)
  disk('Glass', x, y, z + len + 0.2, r * 0.53, 1)
  disk('Iris', x, y, z + len + 0.69, r * 0.34, 0.2)
  disk('Rubber', x, y, z + len + 0.81, r * 0.27, 0.1)
  rim('Glass', x, y, z + len + 0.9, r * 0.27, 0.54)
  type('FORMA', 'Mark', x, y + r * 0.706, z + len + 0.63, r * 0.072)
  type(hood ? '80mm 1:2.8' : '1:2.0', 'Mark', x, y - r * 0.708, z + len + 0.63, r * 0.074)
}
function lcd(cx, y, z, w, h) {
  node = 'Monitor'
  box('Black', cx, y, z - 1, w + 6, h + 6, 4, 1.8)
  box('Rubber', cx, y, z - 3, w + 3, h + 3, 1, 1)
  box('LCD', cx, y, z - 3.65, w, h, 0.7, 0.42)
  type('FORMA', 'Mark', cx, y - h * 0.5 - 1.44, z - 4.26, 1.75, 'back')
  type('M    1/250     F2.8   ISO 400', 'Mark', cx, y - h * 0.39, z - 4.12, h * 0.044, 'back', w * 0.82)
  type('RAW   +    4K     AF-S', 'Mark', cx, y + h * 0.39, z - 4.12, h * 0.042, 'back', w * 0.64)
  for (let i = 0; i < 4; i++) {
    const a = i % 2 ? 1 : -1,
      b = i < 2 ? 1 : -1
    box('Rim', cx + a * w * 0.17, y + b * h * 0.15, z - 4.08, 0.38, 3, 0.11)
    box('Rim', cx + a * (w * 0.17 - 1.4), y + b * (h * 0.15 + 1.4), z - 4.08, 3, 0.38, 0.11)
  }
  for (let j = 0; j < 2; j++)
    disk('Rim', cx + w * 0.5 + 2.7, y + (j ? 1 : -1) * h * 0.28, z - 1.1, 1.69, h * 0.36, 'y', 18)
}
function hotshoe(x, y, z) {
  box('Black', x, y + 0.5, z, 19, 1.4, 19, 0.62)
  for (let i of [-1, 1]) {
    box('Steel', x + i * 8, y + 2, z, 2.3, 2.8, 18, 0.51)
    box('Rim', x + i * 6.7, y + 3.4, z, 3.9, 0.72, 18, 0.32)
  }
  for (let i = -2; i <= 2; i++) disk('Brass', x + 2 * i, y + 1.35, z - 3, 0.64, 0.56, 'y', 15)
  disk('Brass', x, y + 1.4, z + 3, 1.4, 0.5, 'y', 24)
}
function mount(depth) {
  node = 'Sensor'
  box('Black', 0, 0, -depth * 0.65, 53, 40, 3.2, 2)
  box('Steel', 0, 0, -depth * 0.65 + 1, 40, 28, 2, 1)
  box('Imager', 0, 0, -depth * 0.65 + 2.11, 36, 24, 0.61, 0.4)
  for (let i of [-1, 1]) for (let j of [-1, 1]) screw(23 * i, 16 * j, -depth * 0.65 + 1.7)
  node = 'Shutter'
  box('Rubber', 0, 0, -depth * 0.36, 51, 39, 3, 2)
  for (let i = 0; i < 12; i++)
    box(i % 2 ? 'Knurl' : 'Black', 0, i * 2.36 - 13, -depth * 0.36 + 1.52, 41, 2.21, 0.61)
  node = 'Mount'
  disk('Black', 0, 0, -4.2, 33, 6, 'z', 86)
  disk('Steel', 0, 0, -1.35, 32.5, 2.23, 'z', 86)
  rim('Rim', 0, 0, -0.04, 31, 0.56, 'z', 72)
  disk('Rubber', 0, 0, -0.1, 26, 0.8, 'z', 64)
  disk('Iris', 0, 0, 0.41, 22, 0.3, 'z', 64)
  rim('Steel', 0, 0, -1.5, 32.7, 0.46, 'z', 72)
  for (let i = 0; i < 6; i++)
    screw(28.95 * Math.cos((i * PI) / 3), 28.95 * Math.sin((i * PI) / 3), -0.16, 1)
  disk('Red', 0, 32, -0.24, 1.28, 0.39, 'z', 16)
}
function sidework(edge, h, d, top) {
  node = 'Chassis'
  let f = -d - 6
  for (let k = 0; k < 2; k++) {
    const z = f + d * (0.26 + 0.436 * k)
    box('Rubber', edge - 0.31, -6, z, 1.5, h * 0.48, d * 0.38, 0.88)
    box('Knurl', edge - 1.1, -6, z, 0.51, h * 0.44, d * 0.33, 0.25)
    type(k ? 'MIC' : 'USB-C', 'Mark', edge - 1.4, -3, z, 1.94, 'side')
  }
  for (let i = 0; i < 4; i++)
    disk('Rubber', edge - 0.24, top - 5, f + d * 0.36 + i * 2.55, 0.69, 1, 'x', 16)
}
function backPanel(l, r, bot, top, depth, vintage) {
  const f = -depth - 6
  let x = l + 18,
    y = bot + 24
  if (vintage) {
    node = 'Monitor'
    box('Black', (l + r) / 2, (bot + top) / 2, f - 1, r - l - 12, top - bot - 8, 3.6, 2)
    box('Leather', (l + r) / 2, (bot + top) / 2, f - 2, r - l - 18, top - bot - 12, 3.4, 1.6)
    box('Black', 0, 0, f - 4, 33, 28, 1, 0.7)
    type('ISO  400', 'Steel', 0, 0, f - 4.7, 4, 'back')
    return
  }
  const w = Math.min(71, r - l - 46),
    h = Math.min(46, top - bot - 16)
  lcd((l + r) / 2 + 11, bot + h / 2 + 8, f, w, h)
  node = 'Controls'
  disk('Knurl', x, y, f - 1.8, 10.5, 4, 'z')
  rim('Rim', x, y, f - 4, 9.2, 0.41)
  disk('Black', x, y, f - 4.4, 5, 2)
  type('OK', 'Mark', x, y, f - 5.5, 2, 'back')
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18
    box('Rim', x + 7.6 * Math.sin(a), y + 7.6 * Math.cos(a), f - 4, 0.25, 1, 0.3, 0, 0, -a)
  }
  for (let [a, b, t] of [
    [x - 7, bot + 8, '>'],
    [x + 6, bot + 8, 'X'],
    [x, top - 12, 'AF'],
    [x + 16, top - 11, 'Q'],
    [r - 11, top - 10, 'M'],
  ]) {
    disk('Black', a, b, f - 1.5, 4, 3.8, 'z', 26)
    type(t, 'Mark', a, b, f - 3.53, 2, 'back')
  }
  box('Rubber', l + 8, top - 4, f - 1, 12, 15, 6, 3)
}

// The upper deck, finder layout, grip and back are different across bodies.
const bodies = {
  x1: [-78, 59, -41, 39, 41, 'prism'],
  n2: [-83, 58, -44, 42, 51, 'sports'],
  air: [-69, 54, -36, 38, 33, 'air'],
  range: [-76, 59, -38, 40, 34, 'range'],
  d7: [-84, 63, -46, 47, 53, 'reflex'],
  d5: [-89, 69, -83, 49, 60, 'pro'],
  f3: [-76, 65, -42, 39, 36, 'film'],
}
function system(id) {
  const [l, r, b, t, d, form] = bodies[id],
    w = r - l,
    x = (r + l) / 2
  const old = form === 'film',
    retro = old || form === 'prism' || form === 'range',
    flat = ['range', 'air'].includes(form),
    slr = ['reflex', 'pro'].includes(form)
  const cap = old ? 17 : form === 'air' ? 9 : form === 'range' ? 18 : retro ? 14 : 12
  const base = old ? 7 : retro ? 5.2 : 5
  const front = -6,
    rear = front - d,
    cy = (b + t) / 2
  node = 'Chassis'
  box('Black', x, cy, front - d / 2 - 1, w - 0.54, t - b - 0.31, d, 5)
  box(retro ? 'Finish' : 'Black', x, b + base / 2, front - d / 2, w, base, d + 1.55, 2.1)
  box('Black', x, b + base + 0.7, front - d / 2, w, 0.97, d + 0.61, 0.41)
  box(
    'Leather',
    x,
    (b + base + t - cap) / 2,
    front - d / 2 + 0.48,
    w + 0.21,
    t - b - base - cap - 1.1,
    d + 0.8,
    3.9,
  )
  for (let i = 0; i < 4; i++) screw(i % 2 ? l + 6 : r - 6, i < 2 ? b + base + 4 : t - cap - 5, -5.11, 1)
  node = 'Cover'
  box('Finish', x, t - cap / 2, front - d / 2 + 0.22, w + 0.88, cap, d + 1.7, 3)
  box('Black', x, t - cap - 0.31, front - d / 2 + 0.16, w - 0.8, 0.77, d + 0.94, 0.33)
  if (!flat) {
    const p = slr ? 23 : old ? 15 : 17
    const outline = slr
      ? [
          [-34, t - 11],
          [-30, t],
          [-12, t + p - 1],
          [11, t + p - 1],
          [29, t - 1],
          [31, t - 11],
        ]
      : retro
        ? [
            [-28, t - 12],
            [-26, t - 1],
            [-15, t + p - 2],
            [15, t + p - 2],
            [26, t - 1],
            [28, t - 12],
          ]
        : [
            [-25, t - 7],
            [-24, t + 4],
            [-15, t + p],
            [15, t + p],
            [23, t + 6],
            [26, t - 7],
          ]
    extrude(outline, rear - 5, d + 10, 1.65, 'Finish')
    type('FORMA', 'Contrast', 0, t + 5.1, -0.82, 6.54, 'z', 35)
    hotshoe(0, t + p, -d * 0.57)
    node = 'Monitor'
    box('Rubber', 0, t + 3, rear - 6, 37, 24, 14, 5)
    box('Knurl', 0, t + 3, rear - 13, 30, 18, 2.6, 3)
    box('Glass', 0, t + 3, rear - 14, 23, 13, 2, 2)
    box('LCD', 0, t + 3, rear - 15, 17, 9, 1, 1)
    for (let k = 0; k < 3; k++) box('Black', 0, t - 6 + k * 2.36, rear - 11, 34, 0.96, 1)
  } else {
    box('Black', r - 14, t - 9, -4.4, 19, 11, 2, 1.7)
    box('Glass', r - 14, t - 9, -3.25, 15.5, 8, 1.1, 1.5)
    box('Rubber', r - 13, t - 7, rear - 4, 28, 20, 9, 3)
    box('Glass', r - 13, t - 7, rear - 8.6, 20, 14, 1, 1)
    if (form === 'range') {
      box('Black', r - 30, t - 9, -4.48, 7.4, 8, 2, 1)
      box('LCD', r - 30, t - 9, -3.33, 6, 6, 1, 1)
    }
    hotshoe(6, t, -d * 0.56)
    type('FORMA', 'Contrast', l + 19, t - cap * 0.53, -4.38, 4.37, 'z', 26.5)
  }
  node = 'Controls'
  if (!flat || form === 'air') {
    if (!slr) dial(r - 15, t - 1, -d * 0.6, 11, old ? 6 : 7, retro)
    else {
      box('Rubber', r - 15, t, -d * 0.54, 26, 32 / 16, 31, 1)
      box('LCD', r - 15, t + 1, -d * 0.54, 22, 1.5, 26, 0.6)
      type('1/500', 'Mark', r - 15, t + 1.81, -d * 0.48, 3.5, 'y')
      type('F 4.0', 'Mark', r - 15, t + 1.81, -d * 0.68, 3.2, 'y')
      for (let i = 0; i < 3; i++) box('Knurl', r - 5 - i * 8, t + 1, -d + 1, 6, 3, 4, 1.4)
    }
  } else dial(-17, t, -d * 0.54, 9, 4, true)
  dial(l + 17, t, -d * 0.77, retro ? 11.1 : 12, 6.8, old || flat)
  if (!flat && !old) dial(l + 38, t, -d * 0.78, 8.7, 4.68, false)
  if (old) {
    dial(l + 37, t, -d * 0.53, 6, 4, true, true)
    box('Steel', l + 20, t + 4, -d * 0.69, 29, 2.5, 6, 1.2, 0, 0.14)
    box('Black', l + 9, t + 4, -d * 0.55, 12, 3, 7, 1.3, 0, 0.14)
  }
  if (!old) {
    if (form !== 'range') {
      const deep = slr ? 29 : flat ? 15 : 23
      node = 'Chassis'
      box('Leather', l + 15, b + (t - b - 8) / 2, front - 5 + deep / 2, 32, t - b - 10, deep + 16, 10)
      box('Rubber', l + 15, b + 4, front - 5 + deep / 2, 32, 8, deep + 14, 3.8)
      node = 'Cover'
      box('Finish', l + 15, t - 9, front - 4 + deep / 2, 32, 17, deep + 18, 7)
      node = 'Controls'
      dial(l + 16, t - 2, front + deep - 7, 8.1, 3.7, false, true)
      box('Rubber', l + 15, t - 12.4, deep - 0.08, 20, 5.8, 3.38, 2)
      for (let i = 0; i < 17; i++) box('Rim', l + 7 + i * 0.98, t - 12.4, deep + 2.12, 0.41, 3.1, 0.66)
      box('Knurl', l + 15, t - 12.4, deep + 1.13, 18, 4, 1.83, 1)
      screw(l + 35, t - 6, -4.82, 0.97)
      screw(r - 5, t - 8, -4.82, 0.89)
      disk('Black', l + 8, t, -d * 0.33, 4.1, 2, 'y', 28)
      disk('Red', l + 8, t + 1.04, -d * 0.33, 2.82, 1, 'y', 28)
      type('REC', 'Contrast', l + 17, t + 0.26, -d * 0.34, 1.7, 'y')
      if (slr) box('Red', l + 16, t - 22, deep - 2, 23, 1.54, 3, 0.75, 0, 0, 0.025)
    } else dial(l + 38, t, -d * 0.68, 7, 4, true, true)
  }
  if (form === 'pro') {
    box('Leather', x, b + 17, -3, w - 0.48, 30, 27, 9)
    dial(r - 18, b + 26, 0, 8, 3, false, true)
    disk('Rim', l - 1, b + 19, -16, 7.3, 3, 'x')
    for (let i = 0; i < 3; i++) box('Black', -28 + 27 * i, b + 17, 11, 18, 6, 1, 1)
  }
  for (const i of [1, -1]) {
    const q = i < 0 ? l : r
    disk('Black', q, t - 11, -d * 0.51, 4.8, 3, 'x', 24)
    disk('Steel', q + i * 1.7, t - 11, -d * 0.51, 3.67, 5, 'x', 24)
    rim('Steel', q + i * 6.5, t - 11, -d * 0.51, 4.68, 1.17, 'z', 22)
  }
  if (!flat) {
    type(id.toUpperCase(), 'Contrast', r - 13, t - 7.7, -4.75, 5.22, 'z', 11.1)
    disk('Black', r - 12, t - 22, -4.48, 5.48, 2.6)
    disk('Red', r - 12, t - 22, -3.11, 4.31, 1)
    type('F', 'Mark', r - 12, t - 22, -2.51, 4.36)
  } else {
    type(id === 'air' ? 'AIR' : 'R1', 'Steel', r - 14, 13, -4.98, 4.44)
    disk('Red', r - 14, 2, -4.88, 3, 1.3)
  }
  disk('Black', 40, -16, -3.2, 6.1, 6)
  disk('Rim', 40, -16, 0.14, 5.2, 1.8)
  disk('Black', 40, -16, 1.33, 4.7, 1.1)
  for (let i = 0; i < 3; i++) box('Rim', 40, -17 + i * 1.2, 1.97, 5, 0.37, 0.42)
  disk('Rim', -41, 19, -3, 3.95, 4.8)
  disk('Rubber', -41, 19, -0.5, 3.43, 1.2)
  if (!old) {
    disk('Knurl', -41, -11, -3.3, 4.2, 4.6)
    type('Fn', 'Mark', -41, -11, -0.85, 2.15)
  }
  if (!old && form !== 'range') sidework(l, t - b, d, t - cap)
  backPanel(l, r, b, t, d, old)
  node = 'Chassis'
  disk('Rim', 0, b, -22, 5.3, 1.4, 'y', 28)
  disk('Rubber', 0, b - 0.83, -22, 3.7, 0.45, 'y', 26)
  box('Black', l + 19, b, -17, 26, 1.3, 25, 0.5)
  mount(d)
}
function compact(id) {
  const zoom = id === 'p90',
    w = zoom ? 117 : 104,
    h = zoom ? 71 : 60,
    d = zoom ? 36 : 26
  node = 'Chassis'
  box('Finish', -7, 0, -d / 2 - 5, w, h, d, 5)
  box('Black', -7, h * 0.5 - 10, -d / 2 - 5, w + 0.15, 0.95, d + 0.26, 0.36)
  if (zoom) {
    box('Leather', -50, -3, -1, 24, 60, 24, 7)
    box('Black', -7, -h * 0.5 + 5, -d / 2 - 5, w - 1, 8, d + 1, 2)
    box('Rubber', -7, 0, -5, w * 0.8, 13, 2, 0.8)
  } else box('Rubber', -50, -4, -5, 11, 39, 4.2, 2)
  node = 'Cover'
  box('Black', w * 0.5 - 25, h * 0.5 - 11, -5, 23, 10, 2, 1.2)
  box('Glass', w * 0.5 - 25, h * 0.5 - 11, -4, 18, 6, 1, 1)
  type('FORMA', 'Contrast', -40, h * 0.5 - 7, -4.62, 4, 'z', 24)
  disk('Red', w / 2 - 16, -7, -4.62, 3.1, 2.4)
  dial(-w * 0.5 + 10, h * 0.5 - 1, -d * 0.5 - 5, 8.5, 4.6)
  dial(-w * 0.5 + 29, h * 0.5 - 1, -d * 0.5 - 5, 5, 3, true, true)
  if (zoom) hotshoe(0, h * 0.5, -d * 0.5 - 5)
  node = 'Mount'
  lens(0, -2, -5, zoom ? 29 : 24, zoom ? 49 : 22)
  backPanel(-w * 0.5 - 7, w * 0.5 - 7, -h * 0.5, h * 0.5, d, false)
}
function twin() {
  node = 'Chassis'
  box('Finish', 0, 0, -28, 94, 154, 61, 6)
  box('Leather', 0, 0, -28, 95, 138, 63, 4)
  for (let i of [1, -1]) {
    disk('Black', 48, i * 31, -23, 16, 13, 'x')
    disk('Finish', 55, i * 31, -23, 13, 8, 'x')
    disk('Knurl', 60, i * 31, -23, 10, 2, 'x')
  }
  node = 'Cover'
  box('Finish', 0, 0, 4, 82, 139, 11, 5)
  box('Leather', 0, 0, 10, 77, 134, 3, 1.31)
  box('Black', 0, 67, 11, 84, 14, 6, 2)
  type('FORMA', 'Mark', 0, 67, 14.2, 7, 'z', 48)
  for (let i of [1, -1]) {
    box('Knurl', i * 35, 96, -28, 2.3, 48, 45, 0.7)
    box('Black', 0, 96, -28 + 21 * i, 70, 48, 3, 1)
  }
  node = 'Monitor'
  box('Leather', 0, -3, -61, 84, 118, 4, 1.5)
  type('120', 'Steel', 0, 1, -63.2, 9, 'back')
  node = 'Mount'
  for (const y of [-33, 29]) lens(0, y, 11, 28.7, 34, true)
  for (const s of [-1, 1]) {
    disk('Rim', s * 32, 0, 15, 8, 9)
    disk('Black', s * 32, 0, 19.5, 6, 4)
    screw(s * 32, 0, 21.9, 2)
  }
}
function cine(id) {
  const pro = id === 'c12',
    d = pro ? 143 : 88,
    w = pro ? 123 : 104
  node = 'Chassis'
  box('Finish', 0, 0, -d / 2 - 6, w, 92, d, 8)
  for (let i of [-1, 1]) {
    box('Black', i * w * 0.5, 0, -d / 2 - 8, 3, 66, d - 26, 1)
    for (let j = 0; j < 14; j++)
      box('Rim', i * (w / 2 + 1.6), -26 + j * 4, -d * 0.64, 1.5, 1.35, d * 0.45, 0.5)
    for (let j = 0; j < 4; j++) disk('Black', i * (w / 2 + 2), -21 + 13 * j, -26, 5, 3, 'x', 24)
    for (let j = 0; j < 3; j++) screw(i * (w * 0.5 - 8), -32 + j * 30, -6, 2)
    box('Rubber', 0, 42 * i, -d * 0.5, 69, 8, d - 22, 3)
    for (let j = 0; j < 6; j++) disk('Rim', 25, 45 * i, -15 - j * 10, 2.6, 4, 'y', 24)
  }
  type('FORMA', 'Contrast', 0, 38, -5.8, 6, 'z', 32)
  type(pro ? 'C12' : 'C6', 'Contrast', -42, 18, -5.8, 6, 'z', 13)
  disk('Red', -42, -2, -6, 5, 4)
  node = 'Cover'
  box('Black', 0, 54, -d * 0.73, 23, 25, 29, 3)
  box('Knurl', 0, 72, -d * 0.53, 23, 16, 114, 5)
  disk('Red', 0, 80, -d * 0.53 - 28, 4, 1.5, 'y')
  if (pro) {
    for (let i of [-1, 1]) disk('Rim', i * 33, -62, -13, 6, 211)
    box('Black', 0, -53, -38, 98, 15, 91, 3)
    box('Black', 0, 87, -20, 97, 65, 9, 3, 0.21)
    box('LCD', 0, 88, -25, 90, 57, 2, 0.7, 0.21)
    type('FORMA', 'Steel', 0, 62, -32, 3, 'back')
  } else box('Leather', -w * 0.5 - 10, 1, -34, 32, 89, 45, 12, 0, 0, -0.14)
  node = 'Monitor'
  box('Black', 0, 0, -d - 15, w * 0.83, 67, 19, 4)
  if (pro) {
    box('Knurl', 0, 0, -d - 40, 68, 83, 46, 6)
    type('V • 98', 'Mark', 0, 12, -d - 63.5, 7, 'back')
  } else lcd(0, 1, -d - 23, 66, 43)
  mount(d)
}
export async function buildBody(id, folder) {
  node = 'Chassis'
  parts = new Map()
  makeMats()
  if (id === 'twin') twin()
  else if (id.startsWith('p')) compact(id)
  else if (id.startsWith('c')) cine(id)
  else system(id)
  const root = new T.Group()
  root.name = 'Body'
  const groups = {}
  for (const [k, geos] of parts) {
    const [seg, mat] = k.split('|')
    if (!groups[seg]) {
      const holder = new T.Group()
      holder.name = seg
      root.add(holder)
      groups[seg] = holder
    }
    const mesh = new T.Mesh(mergeVertices(mergeGeometries(geos), 0.0001), palette[mat])
    mesh.name = seg + '_' + mat
    groups[seg].add(mesh)
  }
  const result = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: false })
  mkdirSync(folder, { recursive: true })
  writeFileSync(folder + '/' + id + '.glb', Buffer.from(result))
}
export const cameras = [...Object.keys(bodies), 'p28', 'p90', 'c6', 'c12', 'twin']
