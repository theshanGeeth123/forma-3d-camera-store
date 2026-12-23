/**
 * FORMA / grip and lighting workshop. Original millimetre-scale industrial
 * models, Y up, lens and instrument fronts along +Z.
 * Run with Node 22+ and three installed. No environment assets are needed.
 */
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { FontLoader } from 'three/addons/loaders/FontLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const font = new FontLoader().parse(
  JSON.parse(
    readFileSync(
      new URL('../examples/fonts/helvetiker_bold.typeface.json', import.meta.resolve('three')),
      'utf8',
    ),
  ),
)
globalThis.FileReader = class {
  readAsArrayBuffer(b) {
    b.arrayBuffer().then((result) => {
      this.result = result
      this.onloadend()
    })
  }
  readAsDataURL(b) {
    b.arrayBuffer().then((result) => {
      this.result = 'data:' + b.type + ';base64,' + Buffer.from(result).toString('base64')
      this.onloadend()
    })
  }
}
function mat(name, color, metalness, roughness, emissive = 0, emissiveIntensity = 1) {
  const m = new T.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity })
  m.name = name
  return m
}
const finish = mat('Finish - machined graphite', 0x62666a, 0.64, 0.35),
  metal = mat('Satin aluminium', 0xb6b8ba, 0.85, 0.24),
  steel = mat('Chrome pivots', 0x838990, 0.87, 0.21),
  brass = mat('Brass contacts', 0xc3984d, 0.79, 0.24),
  body = mat('Anodized alloy', 0x35393c, 0.58, 0.34),
  shell = mat('Fiber composite', 0x292c30, 0.22, 0.38),
  rubber = mat('Vulcanized grip', 0x17191b, 0.02, 0.67),
  ink = mat('White pad print', 0xf1f0eb, 0.05, 0.44),
  dark = mat('Shadow line', 0x07090b, 0.14, 0.57),
  carbon = mat('Carbon tube', 0x23272c, 0.39, 0.33),
  red = mat('Vermillion index', 0xe84a22, 0.33, 0.32),
  glass = mat('Display glass', 0x101b23, 0.35, 0.11),
  blue = mat('OLED', 0xb8e7ff, 0.13, 0.24, 0x8dd5fd, 0.32),
  green = mat('Level', 0xadcf39, 0.17, 0.22, 0xb0e500, 0.12),
  textile = mat('Black ripstop', 0x23262b, 0.08, 0.66),
  scrim = mat('Diffuser', 0xeae8e3, 0.03, 0.68, 0xffffff, 0.18),
  lamp = mat('Cool emitter', 0xfaf9ec, 0.16, 0.32, 0xe3edff, 0.26),
  warm = mat('Warm emitter', 0xf0d49b, 0.23, 0.34, 0xffdd92, 0.15),
  ir = mat('Infrared window', 0x410c14, 0.3, 0.18)
const TAU = Math.PI * 2,
  Q = Math.PI / 2,
  X = [0, 0, -Q],
  Z = [Q, 0, 0],
  Y = [0, 0, 0],
  B = [0, Math.PI, 0],
  R = [0, Q, 0],
  L = [0, -Q, 0],
  U = [-Q, 0, 0]
const v = (p) => new T.Vector3(...p)
const add = (a, b) => v(a).add(v(b)).toArray(),
  lerp = (a, b, t) => v(a).lerp(v(b), t).toArray()
let assembly, notes, slug
function start(id) {
  slug = id
  assembly = new T.Group()
  assembly.name = 'FORMA ' + id
  notes = []
}
function spot(title, xyz, text) {
  notes.push({ title, xyz, text })
}
function place(o, at, rot = Y, parent = assembly) {
  o.position.set(...at)
  if (rot?.isQuaternion) o.quaternion.copy(rot)
  else o.rotation.set(...rot)
  parent.add(o)
  return o
}
function group(at, rot = Y, parent) {
  return place(new T.Group(), at, rot, parent)
}
function part(geo, m, at, rot = Y, p) {
  return place(new T.Mesh(geo, m), at, rot, p)
}
function box(m, at, size, r = 0, rot = Y, p, detail = 1) {
  const g = r ? new RoundedBoxGeometry(...size, detail, r) : new T.BoxGeometry(...size)
  return part(g, m, at, rot, p)
}
function tube(m, at, r, len, rot = Y, p, seg = 36, r2 = r) {
  return part(new T.CylinderGeometry(r2, r, len, seg, 1, false), m, at, rot, p)
}
function line(m, a, b, r, p, seg = 24, r2 = r) {
  const d = v(b).sub(v(a))
  const len = d.length()
  return tube(
    m,
    lerp(a, b, 0.5),
    r,
    len,
    new T.Quaternion().setFromUnitVectors(v([0, 1, 0]), d.normalize()),
    p,
    seg,
    r2,
  )
}
function between(m, a, b, width, depth = width, r = 0, p) {
  const d = v(b).sub(v(a)),
    len = d.length()
  return box(
    m,
    lerp(a, b, 0.5),
    [width, len, depth],
    r,
    new T.Quaternion().setFromUnitVectors(v([0, 1, 0]), d.normalize()),
    p,
  )
}
function ball(m, at, r, p, seg = 18) {
  return part(new T.SphereGeometry(r, seg, Math.ceil(seg * 0.57)), m, at, Y, p)
}
function ring(m, at, r, s, rot = Y, p, seg = 36) {
  return part(new T.TorusGeometry(r, s, 6, seg), m, at, rot, p)
}
function curve(m, pts, r, p, segments = 26) {
  return part(
    new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v)), segments, r, 8, false),
    m,
    [0, 0, 0],
    Y,
    p,
  )
}
function label(text, at, width, rot = Y, p, m = ink) {
  const g = new T.ShapeGeometry(font.generateShapes(text, 1), 3)
  g.center()
  g.computeBoundingBox()
  const sc = width / (g.boundingBox.max.x - g.boundingBox.min.x)
  g.scale(sc, sc, sc)
  return part(g, m, at, rot, p)
}
function screw(at, r = 2, rot = Y, p, tone = steel) {
  const g = group(at, rot, p)
  tube(tone, [0, 0, 0.09 * r], r, 0.3 * r, Z, g, 14)
  tube(dark, [0, 0, 0.195 * r], r * 0.42, 0.11 * r, Z, g, 6)
}
function dial(m, at, r, len, rot = Y, p, n = 34, grip = r * 0.046) {
  const g = group(at, rot, p)
  tube(m, [0, 0, 0], r, len, Y, g, Math.max(24, n))
  for (let i = 0; i < n; i++) {
    const angle = (TAU * i) / n
    box(m, [r * Math.sin(angle), 0, r * Math.cos(angle)], [grip, len * 0.86, grip], 0, [0, angle, 0], g)
  }
}
function feet(y, w, z, r = 4, p) {
  for (const s of [-1, 1]) for (const d of [-1, 1]) tube(rubber, [s * w, y, d * z], r, 3, Y, p, 12)
}
function rivets(w, y0, y1, z, r = 2, p) {
  for (const x of [w, -w]) for (const y of [y0, y1]) screw([x, y, z], r, Y, p)
}
function screen(at, w, h, p, rot = Y, text = '100') {
  const g = group(at, rot, p)
  box(dark, [0, 0, 0], [w, h, 2], 0.9, Y, g)
  box(glass, [0, 0, 1], [w * 0.9, h * 0.87, 0.4], 0, Y, g)
  label(text, [-0.06 * w, 0, 1.24], Math.min(0.54 * w, 0.97 * h), Y, g, blue)
  for (let i = 0; i < 4; i++)
    box(
      i < 3 ? blue : body,
      [w * 0.336, h * (-0.17 + i * 0.11), 1.23],
      [0.077 * w, h * 0.063, 0.03],
      0,
      Y,
      g,
    )
}
function rail(at, w, d, p, rot = Y) {
  const g = group(at, rot, p)
  box(body, [0, -3, 0], [w, 9, d], 2, Y, g)
  for (const x of [-1, 1]) {
    box(shell, [x * (w / 2 - 3), 3, 0], [7, 6, d - 2], 1.3, Y, g)
    for (let i = 0; i < 10; i++)
      box(
        i % 5 === 0 ? ink : steel,
        [x * (w / 2 - 3), 6.06, d * (i - 4.5) * 0.082],
        [i % 5 ? 2.1 : 4.5, 0.15, 0.63],
        0,
        Y,
        g,
      )
  }
  box(finish, [0, 4.5, 0], [w * 0.68, 7, d - 6], 1.1, Y, g)
  for (const x of [-1, 1]) box(rubber, [x * w * 0.218, 8.5, 0], [w * 0.14, 1.8, d * 0.8], 0.6, Y, g)
  box(dark, [0, 8, 0], [5, 0.25, d * 0.66], 0, Y, g)
  tube(steel, [0, 10, 0], 3.1, 6, Y, g, 12)
  for (const dir of [1, -1]) screw([0, 8, dir * d * 0.36], 2.2, U, g)
}
const manifest = []
async function save(name, price, specs, desc) {
  assembly.updateMatrixWorld(true)
  let bounds = new T.Box3().setFromObject(assembly, true),
    size = bounds.getSize(new T.Vector3())
  const pivot = bounds.getCenter(new T.Vector3())
  pivot.y = bounds.min.y
  const sets = new Map()
  assembly.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(o.matrixWorld)
    g.translate(-pivot.x, -pivot.y, -pivot.z)
    g.deleteAttribute('uv')
    g.clearGroups()
    const gs = sets.get(o.material) || []
    gs.push(g)
    sets.set(o.material, gs)
  })
  const rootGroup = new T.Group()
  rootGroup.name = 'FORMA ' + name
  let tris = 0
  for (const [material, geos] of sets) {
    const gs = mergeGeometries(geos, false)
    let pos = gs.getAttribute('position'),
      norm = gs.getAttribute('normal')
    const p0 = new T.Vector3(),
      p1 = new T.Vector3(),
      p2 = new T.Vector3(),
      vtx = new T.Vector3()
    const vertices = new Map(),
      positions = [],
      normals = [],
      index = []
    for (let i = 0; i < pos.count; i += 3) {
      p0.fromBufferAttribute(pos, i)
      p1.fromBufferAttribute(pos, i + 1)
      p2.fromBufferAttribute(pos, i + 2)
      if (p1.sub(p0).cross(p2.sub(p0)).lengthSq() < 1e-14) continue
      for (let j = i; j < i + 3; j++) {
        vtx.fromBufferAttribute(pos, j)
        const n = new T.Vector3().fromBufferAttribute(norm, j).normalize()
        const key = [vtx.x, vtx.y, vtx.z, n.x, n.y, n.z].map((a) => Math.round(a * 10000)).join(',')
        let id = vertices.get(key)
        if (id === undefined) {
          id = vertices.size
          vertices.set(key, id)
          positions.push(...vtx.toArray())
          normals.push(...n.toArray())
        }
        index.push(id)
      }
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geom.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    geom.setIndex(index)
    const mesh = new T.Mesh(geom, material)
    mesh.name = material.name
    rootGroup.add(mesh)
    tris += index.length / 3
  }
  const raw = await new GLTFExporter().parseAsync(rootGroup, { binary: true, trs: true })
  writeFileSync(path.join(root, slug + '.glb'), new Uint8Array(raw))
  const dims = size.toArray().map(Math.round)
  const hotspots = notes.map((s) => ({
    ...s,
    xyz: v(s.xyz)
      .sub(pivot)
      .toArray()
      .map((x) => +x.toFixed(2)),
  }))
  manifest.push({ slug, name, price, specs, desc, dims, hotspots })
  console.log(slug, tris, dims, raw.byteLength)
}

// Three-section carbon travel support with a ball-and-socket head.
function travel() {
  const h = 885
  for (let i = 0; i < 3; i++) {
    const g = group([0, 0, 0], [0, Math.PI + (i * TAU) / 3, 0])
    const a = [0, h - 13, 38],
      b = [0, 21, 359],
      pt = (t) => lerp(a, b, t)
    for (const sign of [-1, 1]) box(body, [sign * 19, h - 10, 29], [8, 45, 45], 3, Y, g)
    tube(finish, a, 20, 38, X, g)
    for (const sign of [-1, 1]) screw([24 * sign, h - 13, 38], 11, [0, sign * Q, 0], g)
    between(shell, pt(0.01), pt(0.065), 32, 32, 5, g)
    for (let j = 0; j < 3; j++) {
      const start = 0.043 + j * 0.315,
        end = start + 0.313,
        r = 14 - 1.9 * j
      line(j === 0 && i !== 2 ? carbon : body, pt(start), pt(end + 0.019), r, g, 24)
      if (!j) {
        line(rubber, pt(start + 0.02), pt(start + 0.188), r + 2, g)
        for (let k = 0; k < 13; k++)
          line(shell, pt(0.065 + k * 0.012), pt(0.067 + k * 0.012), r + 2.45, g, 18)
      }
      if (j < 2) {
        line(finish, pt(end - 0.036), pt(end + 0.01), r + 2.6, g)
        line(rubber, pt(end - 0.03), pt(end + 0.005), r + 3, g)
        for (let k = 0; k < 6; k++)
          line(shell, pt(end - 0.028 + k * 0.0054), pt(end - 0.026 + k * 0.0054), r + 3.3, g, 18)
        line(metal, pt(end + 0.007), pt(end + 0.01), r + 2.7, g)
      }
    }
    line(rubber, pt(0.956), pt(1.008), 14.7, g, 24, 17.4)
    ball(rubber, [0, 17, 359], 16, g)
    line(finish, pt(0.953), pt(0.962), 15, g)
    box(steel, [0, h - 20, 57], [22, 14, 6], 2, [-0.35, 0, 0], g)
  }
  tube(carbon, [0, 797, 0], 15, 422)
  tube(shell, [0, 582, 0], 21, 26)
  curve(
    steel,
    [
      [0, 570, 0],
      [0, 557, 0],
      [0, 550, 10],
      [0, 559, 18],
    ],
    3,
  )
  tube(body, [0, h - 12, 0], 35, 59, Y, assembly, 42, 38)
  tube(finish, [0, h + 17, 0], 33, 9)
  dial(rubber, [0, h + 36, 0], 31, 30, Y, assembly, 38)
  tube(steel, [0, h + 52, 0], 27, 5)
  label('FORMA', [0, h - 11, 36.85], 32)
  tube(dark, [0, 995, 0], 41, 11)
  dial(finish, [0, 1004, 0], 39, 12)
  for (let i = 0; i < 60; i++) {
    const g = group([0, 0, 0], [0, (i * TAU) / 60, 0])
    box(i % 15 ? ink : red, [0, 995, 41], [0.9, i % 5 === 0 ? 7 : 3, 0.4], 0, Y, g)
  }
  tube(shell, [0, 1026, 0], 32, 35)
  tube(body, [0, 1044, 0], 31, 4)
  ball(steel, [0, 1047, 0], 24, assembly, 34)
  for (let s of [1, -1]) {
    tube(dark, [32 * s, 1029, 0], 7, 19, X)
    dial(s === 1 ? rubber : body, [47 * s, 1029, 0], s === 1 ? 15 : 10, 17, X)
    screw([56 * s, 1029, 0], 6, [0, s * Q, 0])
  }
  tube(steel, [0, 1073, 0], 9, 18)
  rail([0, 1088, 0], 65, 62)
  dial(rubber, [40, 1089, 0], 10, 16, X)
  tube(green, [-28, 1095, 19], 4, 4, Y, assembly, 14)
  spot('Ball head', [0, 1064, 15], 'One locking dial releases the ball for fast framing on uneven ground.')
  spot('Twist locks', [166, 557, 75], 'Short-throw rubber collars clamp each carbon leg separately.')
  spot('Center hook', [0, 562, 5], 'Hang a field bag below the column to steady a long exposure.')
}

function fluid() {
  for (let i = 0; i < 3; i++) {
    const g = group([0, 0, 0], [0, Math.PI + (i * TAU) / 3, 0])
    const pt = (t) => lerp([0, 1225, 65], [0, 28, 535], t)
    tube(body, pt(0), 34, 98, X, g)
    for (const s of [1, -1]) {
      screw([s * 50, 1225, 65], 16, [0, Q * s, 0], g)
      const q = (t, x) => add(pt(t), [s * x, 0, 0])
      line(body, q(0.024, 28), q(0.535, 25), 12.6, g)
      line(finish, q(0.526, 19), q(0.795, 19), 12, g)
      line(steel, q(0.533, 19), q(0.556, 19), 13, g)
    }
    line(carbon, pt(0.787), pt(1), 17, g)
    line(rubber, pt(0.953), pt(1), 20, g)
    for (const [where, w] of [
      [0.027, 95],
      [0.511, 85],
      [0.789, 74],
      [0.969, 48],
    ]) {
      const center = pt(where)
      const t = group(center, [-0.365, 0, 0], g)
      box(shell, [0, 0, 0], [w, 49, 43], 7, Y, t)
      box(finish, [0, 17, 0], [w + 1, 8, 43.8], 2, Y, t)
      if (where === 0.511 || where === 0.789) {
        box(dark, [0, -5, 23], [w * 0.75, 24, 6], 2, Y, t)
        box(body, [-3, -5, 30], [w * 0.8, 20, 13], 3, Y, t)
        tube(red, [w * 0.32, -5, 30], 5, 23, Y, t, 14)
        screw([-w * 0.29, -5, 37], 4, Y, t)
      }
    }
    const foot = group(pt(1), Y, g)
    box(rubber, [0, -15, 0], [92, 24, 70], 9, Y, foot)
    box(body, [0, 2, 0], [58, 16, 45], 4, Y, foot)
    tube(finish, [0, 2, 0], 12, 72, X, foot)
    for (const s of [-1, 1]) screw([s * 36, 2, 0], 9, [0, s * Q, 0], foot)
    const brace = pt(0.511)
    line(body, [0, 506, 17], brace, 13, g)
    line(steel, [0, 506, 10], lerp([0, 506, 10], brace, 0.67), 14, g)
    line(shell, lerp([0, 506, 10], brace, 0.5), lerp([0, 506, 10], brace, 0.67), 18, g)
  }
  tube(body, [0, 507, 0], 48, 26, Y, assembly, 6)
  tube(steel, [0, 520, 0], 37, 5)
  tube(body, [0, 1230, 0], 70, 50, Y, assembly, 9, 83)
  tube(finish, [0, 1259, 0], 76, 15)
  tube(carbon, [0, 1278, 0], 69, 27)
  dial(body, [0, 1304, 0], 69, 24)
  for (let i = 0; i < 72; i++) {
    const g = group([0, 1290, 0], [0, (i * TAU) / 72, 0])
    box(i % 18 ? ink : red, [0, -6, 69.1], [1.1, i % 6 ? 6 : 14, 1], 0, Y, g)
  }
  box(shell, [0, 1340, 0], [120, 69, 114], 13)
  tube(body, [0, 1365, 0], 65, 136, X)
  for (const side of [-1, 1]) {
    const g = group([side * 67, 1365, 0], [0, Q * side, 0])
    tube(finish, [0, 0, 4], 53, 11, Z, g)
    tube(dark, [0, 0, 11], 43, 5, Z, g)
    dial(rubber, [0, 0, 21], 31, 21, Z, g, 24)
    tube(body, [0, 0, 32], 26, 6, Z, g)
    label('F', [0, 0, 35.1], 19, Y, g)
    for (let i = -2; i < 3; i++)
      box(ink, [34 * Math.sin(i * 0.4), 34 * Math.cos(i * 0.4), 14], [2, 5, 1], 0, [0, 0, -i * 0.4], g)
    screw([0, -47, 10], 4, Y, g)
  }
  box(body, [0, 1419, 0], [100, 24, 164], 6)
  rail([0, 1439, 0], 107, 166)
  dial(finish, [65, 1428, 54], 16, 31, X)
  tube(red, [55, 1418, -47], 8, 17, X)
  tube(shell, [87, 1374, -48], 22, 44, X)
  line(steel, [88, 1374, -53], [171, 1383, -390], 10)
  line(rubber, [161, 1382, -350], [204, 1385, -530], 17)
  ball(rubber, [204, 1385, -530], 16)
  label('FORMA', [0, 1328, 58], 69)
  spot('Fluid drag', [95, 1365, 5], 'Independent drag settings help keep long pans at a constant speed.')
  spot('Twin-tube legs', [-154, 943, 84], 'Paired tubes resist twist under a fully rigged cinema camera.')
  spot('Mid-level spreader', [0, 512, 14], 'Adjustable arms keep the legs connected above rough ground.')
}

// Brushless axes use the same bearing family with different reach and capacity.
function bearing(position, rotation, r, len, p) {
  const g = group(position, rotation, p)
  tube(shell, [0, 0, 0], r, len, Z, g, 48)
  tube(carbon, [0, 0, -len * 0.47], r * 0.92, len * 0.16, Z, g)
  tube(finish, [0, 0, len * 0.36], r * 1.012, len * 0.21, Z, g, 48)
  tube(red, [0, 0, len * 0.214], r * 1.005, len * 0.045, Z, g)
  tube(steel, [0, 0, len * 0.48], r * 0.88, len * 0.048, Z, g)
  tube(body, [0, 0, len * 0.51], r * 0.774, len * 0.071, Z, g)
  tube(dark, [0, 0, len * 0.56], r * 0.61, len * 0.04, Z, g)
  tube(shell, [0, 0, len * 0.59], r * 0.56, len * 0.049, Z, g)
  label('F', [0, 0, len * 0.616], r * 0.29, Y, g)
  for (let i = 0; i < 5; i++) {
    const rad = (i * TAU) / 5
    screw([Math.sin(rad) * r * 0.692, Math.cos(rad) * r * 0.692, len * 0.55], r * 0.048, Y, g)
  }
  box(body, [0, r + 1, 0], [r * 0.626, r * 0.2, len * 0.4], 1.6, Y, g)
  box(rubber, [-3, r * 1.1, 0], [r * 0.33, r * 0.11, len * 0.27], 0.8, Y, g)
}
function wrist(at, p, compact = false) {
  const g = group(at, Y, p),
    a = compact ? 14 : 22,
    span = compact ? 53 : 76
  const reach = compact ? 48 : 67,
    y = compact ? 55 : 79,
    f = compact ? 8 : 14
  bearing([0, 0, 0], U, a, 32, g)
  // Offset the roll motor behind the optical axis, leaving the plate open.
  between(body, [0, 13, 0], [0, y + 5, -reach - 24], a * 1.41, a * 0.78, 4, g)
  between(finish, [0, 19, -3], [0, y + 4, -reach - 17], a * 1.44, a * 0.43, 2, g)
  bearing([0, y, -reach - 9], B, a + 1, 29, g)
  box(body, [0, y, -reach + 7], [29, 32, 11], 3, Y, g)
  box(shell, [span * 0.46, y, -reach + 13], [span + 17, 18, 14], 3, Y, g)
  box(steel, [span * 0.47, y + 7.5, -reach + 15], [span * 0.78, 4, 5], 1, Y, g)
  for (let i = 0; i < 12; i++)
    box(ink, [span * (0.136 + i * 0.062), y - 1, -reach + 20], [0.65, i % 4 ? 2 : 5, 0.23], 0, Y, g)
  between(shell, [span + 1, y, -reach + 12], [span + 1, y + f, 19], 15, 21, 3, g)
  between(finish, [span + 8, y, -reach + 14], [span + 8, y + f, 19], 3, 11, 1, g)
  screw([span + 8, y, -reach + 10], 3, R, g)
  dial(rubber, [span * 0.69, y + 10, -reach + 13], 7, 6, Y, g, 17)
  bearing([span + 2, y + f, 21], R, a * 0.92, 31, g)
  box(body, [span - 15, y + f - 18, 21], [10, 53, 22], 3, Y, g)
  box(body, [span * 0.415, y + f - 38, 21], [span - 9, 12, 25], 3, Y, g)
  rail([0, y + f - 31, 20], compact ? 53 : 64, compact ? 72 : 98, g)
  tube(red, [24, y + f - 32, 2], 4, 23, X, g)
  dial(rubber, [27, y + f - 34, 32], 6, 16, X, g, 15)
}
function gripRidges(g, r0, r1, h) {
  tube(rubber, [0, 0, 0], r0, h, Y, g, 36, r1)
  for (let j = 0; j < 28; j++) {
    const a = (TAU * j) / 28
    line(
      rubber,
      [Math.sin(a) * r0, -h * 0.445, Math.cos(a) * r0],
      [Math.sin(a) * r1, h * 0.445, Math.cos(a) * r1],
      0.7,
      g,
      6,
    )
  }
  tube(finish, [0, -h * 0.49, 0], r0 + 0.85, h * 0.044, Y, g)
  tube(body, [0, h * 0.485, 0], r1 + 0.8, h * 0.052, Y, g)
}
function consoleHead(at, p, flip = false) {
  const g = group(at, flip ? B : Y, p)
  box(shell, [0, 0, 0], [43, 70, 42], 13, Y, g, 3)
  box(body, [0, 1, 11], [40, 60, 24], 9, Y, g, 2)
  screen([0, 9, 23], 29, 22, g, Y, 'PF')
  dial(rubber, [-7, -10, 24], 7, 6, Z, g, 18)
  tube(dark, [-7, -10, 29], 5.5, 5, Z, g)
  tube(red, [8, -7, 23], 3.65, 4, Z, g)
  tube(body, [8, -17, 23], 4, 3, Z, g)
  screw([-13, 24, 23], 1.45, Y, g)
  screw([13, 24, 23], 1.45, Y, g)
  box(rubber, [0, -9, -20], [18, 21, 8], 3, [0.13, 0, 0], g)
  dial(finish, [-22, 5, 3], 11, 8, X, g)
  tube(rubber, [21, 4, 0], 5, 4, X, g)
}
function stabilizer(small) {
  if (!small) {
    for (let i = 0; i < 3; i++) {
      const g = group([0, 0, 0], [0, (i * TAU) / 3 + Math.PI, 0])
      between(shell, [0, 38, 9], [0, 5, 92], 18, 12, 3, g)
      between(rubber, [0, 8, 80], [0, 4, 96], 18, 11, 3, g)
      tube(finish, [0, 38, 10], 8, 18, X, g)
      for (let s of [-1, 1]) screw([9 * s, 38, 10], 3, [0, s * Q, 0], g)
    }
    tube(body, [0, 44, 0], 18, 18)
    const g = group([0, 106, 0])
    gripRidges(g, 16, 19, 111)
    consoleHead([0, 190, 0], assembly, true)
    label('FORMA', [0, 202, 21.1], 26)
    box(body, [0, 217, 0], [40, 16, 40], 5)
    tube(steel, [0, 224, 0], 21, 6)
    wrist([0, 242, 0], assembly)
    spot(
      'Roll motor',
      [0, 321, -93],
      'The offset motor keeps the rear monitor clear during a low tracking shot.',
    )
    spot(
      'Focus wheel',
      [24, 195, 1],
      'Drive a compatible focus motor without taking your hand off the grip.',
    )
  } else {
    box(shell, [0, 30, 0], [318, 21, 24], 6, Y, assembly, 2)
    box(body, [0, 23, 0], [290, 8, 27], 3)
    for (const s of [1, -1]) {
      line(finish, [s * 48, 30, 0], [s * 144, 30, 0], 13)
      line(steel, [s * 119, 30, 0], [s * 122, 30, 0], 13.55)
      box(body, [153 * s, 29, 0], [41, 31, 34], 6)
      box(rubber, [153 * s, 9, 0], [30, 16, 82], 5)
      const g = group([154 * s, 38, 0], [0, 0, -s * 0.13])
      const handle = group([0, 57, 0], Y, g)
      gripRidges(handle, 16, 16.8, 106)
      tube(body, [0, 126, 0], 18, 37, Y, g)
      tube(finish, [0, 144, 0], 17, 5, Y, g)
      tube(shell, [0, 147.5, 0], 15.7, 4, Y, g)
      tube(s > 0 ? red : rubber, [0, 133, 18], 5, 6, Z, g)
      tube(dark, [0, 119, 18], 4.4, 5, Z, g)
      dial(body, [0, 139, -17], 7, 9, Z, g, 17)
      box(body, [0, 117, -18], [15, 14, 6], 2, Y, g)
      screw([0, 145, 0], 5, U, g)
    }
    box(body, [0, 34, 0], [89, 37, 45], 8)
    box(shell, [0, 40, 0], [82, 35, 47], 9)
    screen([0, 38, -24], 45, 22, assembly, B, 'LOCK')
    label('FORMA', [0, 42, 23.7], 44)
    tube(steel, [0, 58, 0], 15, 7)
    wrist([0, 76, 0], assembly, true)
    spot(
      'Dual grips',
      [170, 154, 6],
      'Side handles spread the load across both arms during extended takes.',
    )
    spot('Pan axis', [0, 76, 14], 'The lower brushless axis keeps lateral movement smooth at walking pace.')
  }
  spot(
    'Sliding plate',
    small ? [4, 121, 45] : [0, 301, 41],
    'Lengthwise scales help restore balance after a lens change.',
  )
}

// Studio mounting bracket, spigot receiver and wing nut.
function yoke(w, h, z, arm, knob, base = 0) {
  const g = group([0, base, z])
  tube(body, [0, 29, 0], 17, 56, Y, g)
  tube(finish, [0, 6, 0], 18, 10, Y, g)
  tube(dark, [0, 0.5, 0], 9, 0.5, Y, g)
  dial(rubber, [23, 21, 0], 9, 22, X, g, 16)
  box(body, [0, 58, 0], [w * 2 + 11, 11, 31], 2.8, Y, g)
  tube(steel, [0, 48, 0], 19, 6, Y, g)
  for (let s of [-1, 1]) {
    box(body, [w * s, (h + 54) / 2, 0], [11, h - 49, 31], 3, Y, g)
    box(finish, [(w + 0.5) * s, (h + 56) / 2, 0], [11.4, h - 75, 14], 3, Y, g)
    tube(shell, [s * w, h, 0], knob, arm, X, g)
    dial(rubber, [(w + arm / 2 + 5) * s, h, 0], knob * 1.09, 11, X, g, 23)
    tube(finish, [s * (w + arm / 2 + 11), h, 0], knob * 0.85, 4, X, g)
    screw([s * (w + arm / 2 + 13), h, 0], knob * 0.328, [0, s * Q, 0], g)
  }
}
function plate(m, a, b, h, t, at, rot, p) {
  const sh = new T.Shape()
  sh.moveTo(-a / 2, 0)
  sh.lineTo(a / 2, 0)
  sh.lineTo(b / 2, h - 8)
  sh.lineTo(b / 2 - 7, h)
  sh.lineTo(-b / 2 + 7, h)
  sh.lineTo(-b / 2, h - 8)
  sh.closePath()
  const geo = new T.ExtrudeGeometry(sh, {
    depth: t,
    bevelEnabled: true,
    bevelThickness: 0.34,
    bevelSize: 0.35,
    bevelSegments: 1,
  })
  part(geo, m, at, rot, p)
}
function broncolor() {
  yoke(105, 218, 1, 41, 20)
  const product = group([0, 218, 0], [-0.045, 0, 0])
  box(shell, [0, 0, -12], [174, 164, 214], 23, Y, product, 3)
  box(body, [0, 0, -63], [171, 167, 95], 18, Y, product, 2)
  // Side cooling channels and cast ribs.
  for (let s of [1, -1]) {
    const g = group([s * 87, 0, -13], [0, s * Q, 0], product)
    box(finish, [0, 0, 0], [174, 130, 4], 1.5, Y, g)
    box(body, [0, 0, 2.8], [159, 120, 3], 1.4, Y, g)
    for (let j = 0; j < 19; j++) box(dark, [(j - 9) * 7.5, -32, 4.52], [3, 42, 0.35], 0, [0, 0, -0.2], g)
    label('FORMA', [-13, 34, 4.54], 93, Y, g)
    label('300 C', [57, 34, 4.54], 34, Y, g, red)
    rivets(74, -53, 53, 4.6, 2.7, g)
  }
  box(body, [0, 0, -123], [146, 139, 29], 12, Y, product, 2)
  const back = group([0, 0, -138], B, product)
  screen([0, 21, 2], 108, 55, back, Y, '5600K')
  for (let s of [-1, 1]) {
    dial(rubber, [s * 37, -31, 5], 19, 16, Z, back, 32)
    tube(finish, [s * 37, -31, 14], 14, 3, Z, back)
    box(ink, [s * 37, -22, 15.6], [1.7, 9, 0.3], 0, Y, back)
    screw([60 * s, 52, 0], 4, Y, back)
  }
  for (let j = 0; j < 4; j++) tube(j === 0 ? red : rubber, [0, -10 - j * 12, 2], 4, 5, Z, back, 20)
  box(body, [0, 83, -28], [132, 5, 135], 2, Y, product)
  for (let j = 0; j < 12; j++) box(dark, [0, 86, (j - 5.5) * 9 - 28], [117, 1.4, 4.5], 0, Y, product)
  for (let s of [-1, 1]) box(body, [0, 96, -33 + s * 60], [28, 30, 15], 3, Y, product)
  box(rubber, [0, 114, -33], [29, 18, 139], 7, Y, product, 2)
  // Fresnel and emitter.
  tube(finish, [0, 0, 99], 80, 26, Z, product, 64, 75)
  tube(shell, [0, 0, 119], 76, 21, Z, product, 64)
  ring(steel, [0, 0, 128], 72, 2, Y, product, 64)
  tube(metal, [0, 0, 132], 65, 12, Z, product, 64)
  tube(lamp, [0, 0, 138], 59, 7, Z, product, 72)
  for (let i = 1; i <= 13; i++)
    ring(i % 3 ? lamp : scrim, [0, 0, 141.9], 5 + 3.96 * i, 0.91, Y, product, 60)
  tube(warm, [0, 0, 142], 18, 1, Z, product, 42)
  tube(lamp, [0, 0, 142.8], 14, 0.75, Z, product, 32)
  for (let i = 0; i < 4; i++) {
    const g = group([0, 0, 129], [0, 0, i * Q], product)
    tube(steel, [0, 74, 0], 4, 107, X, g, 20)
    tube(body, [0, 74, 0], 6, 68, X, g, 20)
    for (let s of [1, -1]) tube(body, [s * 54, 74, 0], 7, 19, X, g, 20)
    const flap = group([0, 75, 0], [i % 2 ? 0.99 : 0.795, 0, 0], g)
    plate(shell, i % 2 ? 121 : 139, i % 2 ? 174 : 246, i % 2 ? 119 : 146, 2.1, [0, 0, 0], Y, flap)
    for (let s of [-1, 1]) screw([s * 42, 9, 2.1], 3.4, Y, flap)
  }
  label('FORMA', [0, 38, 84], 68, Y, product)
  spot('Fresnel front', [0, 223, 143], 'Concentric grooves direct the light into a controlled beam.')
  spot('Barn doors', [0, 361, 194], 'Four hinged flags cut spill off the background and shape the beam.')
  spot(
    'Tilt bracket',
    [135, 218, 0],
    'Lock the head at the required pitch on the standard lighting spigot.',
  )
}
function ledPanel() {
  yoke(232, 241, -6, 57, 20)
  const g = group([0, 241, -6], [-0.125, 0, 0])
  box(shell, [0, 0, 0], [426, 281, 47], 12, Y, g, 2)
  box(finish, [0, 0, 21], [428, 282, 16], 7, Y, g, 2)
  box(body, [0, 0, 29], [417, 271, 7], 3, Y, g)
  box(dark, [0, 0, 34], [394, 235, 4], 1.9, Y, g)
  box(steel, [0, 0, 36], [384, 224, 1], 0, Y, g)
  for (let i = 0; i < 28; i++)
    for (let j = 0; j < 16; j++) {
      const x = (i - 13.5) * 13.5,
        y = (j - 7.5) * 13.5
      box((i + j) % 2 ? warm : lamp, [x, y, 37], [11.8, 11.8, 2.5], 0, Y, g)
    }
  for (let x of [-204, 204]) for (let y of [-121, 0, 121]) screw([x, y, 32.6], 4, Y, g)
  label('FORMA', [0, -125, 32.8], 55, Y, g)
  // Rear heat sinks, battery locks and controls.
  const back = group([0, 0, -23], B, g)
  for (let i = -24; i <= 24; i++) {
    for (let s of [-1, 1]) box(body, [i * 8, 104 * s, 6], [4, 46, 15], 1, Y, back)
  }
  box(body, [0, 0, 8], [399, 158, 19], 7, Y, back)
  for (let s of [-1, 1]) {
    const bt = group([128 * s, 0, 16], Y, back)
    box(dark, [0, 0, 4], [85, 143, 11], 4, Y, bt)
    box(shell, [0, 0, 26], [79, 124, 42], 6, Y, bt, 2)
    box(body, [0, 0, 46], [69, 95, 6], 3, Y, bt)
    label('V 98', [0, 18, 49.3], 47, Y, bt)
    for (let i = 0; i < 4; i++) box(green, [(i - 1.5) * 10, -25, 49.3], [6, 10, 0.9], 0, Y, bt)
    box(red, [0, -63, 9], [26, 8, 6], 1, Y, bt)
  }
  screen([0, 30, 18], 124, 67, back, Y, '4300K')
  for (let i = -1; i <= 1; i++) {
    const x = i * 51
    dial(rubber, [x, -32, 23], 19, 17, Z, back, 24)
    tube(i ? finish : body, [x, -32, 32], 17, 4, Z, back)
    box(ink, [x, -23, 34.1], [2, 9, 0.2], 0, Y, back)
  }
  spot('LED matrix', [0, 241, 32], 'A 448-cell array blends warm and cool emitters with RGB color control.')
  spot('Battery plates', [126, 245, -86], 'Dual V-mount plates supply power on location.')
  spot('Yoke wheels', [-266, 242, -7], 'Large ribbed wheels hold the panel at a repeatable tilt.')
}
function octa() {
  for (let i = 0; i < 3; i++) {
    const g = group([0, 0, 0], [0, Math.PI + (i * TAU) / 3, 0])
    between(body, [0, 405, 16], [0, 19, 406], 24, 27, 4, g)
    line(finish, [0, 144, 27], [0, 222, 202], 10, g, 16)
    box(rubber, [0, 20, 397], [38, 39, 63], 7, Y, g)
    tube(steel, [0, 379, 38], 16, 32, X, g)
    tube(shell, [0, 219, 201], 13, 34, X, g)
    for (let j of [-1, 1]) screw([18 * j, 219, 201], 8, [0, j * Q, 0], g)
  }
  tube(carbon, [0, 427, 0], 24, 632)
  for (const y of [140, 398, 727, 1108]) {
    tube(shell, [0, y, 0], 36, 57)
    tube(finish, [0, y + 23, 0], 37, 9)
    dial(rubber, [41, y, 12], 16, 38, X)
  }
  tube(finish, [0, 928, 0], 20, 368)
  tube(body, [0, 1276, 0], 16, 354)
  tube(brass, [0, 1471, 0], 15, 69)
  const g = group([0, 1560, 0], [-0.072, 0, 0])
  tube(body, [0, 0, 0], 90, 333, Z, g, 36, 96)
  tube(finish, [0, 0, -120], 93, 37, Z, g, 36)
  tube(steel, [0, 0, -168], 83, 9, Z, g, 36)
  screen([0, 7, -173], 117, 67, g, B, '6.0')
  for (let s of [1, -1]) {
    label('FORMA', [92 * s, 7, -6], 131, [0, s * Q, 0], g)
    dial(shell, [s * 36, -41, -180], 17, 18, Z, g, 16)
  }
  box(shell, [0, -80, 0], [86, 94, 74], 12, Y, g)
  dial(rubber, [61, -95, 0], 27, 43, X, g, 22)
  tube(body, [0, 0, 164], 118, 46, Z, g, 32)
  const h = group([0, 0, 0], [0, 0, Math.PI / 8], g)
  tube(textile, [0, 0, 345], 118, 325, Z, h, 8, 483)
  tube(shell, [0, 0, 515], 484, 27, Z, h, 8, 488)
  tube(scrim, [0, 0, 529], 468, 5, Z, h, 8)
  tube(lamp, [0, 0, 531.5], 451, 1.2, Z, h, 8)
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8
    const pt = (r, z) => [Math.sin(a) * r, Math.cos(a) * r, z]
    line(carbon, pt(119, 182.5), pt(484, 508), 4, h, 8)
    line(shell, pt(484, 507), pt(488, 528), 6, h, 10)
    const dest = [Math.sin(a + TAU / 8) * 488, Math.cos(a + TAU / 8) * 488, 528]
    line(body, pt(488, 528), dest, 4, h, 8)
  }
  label('FORMA', [0, 0, 532.25], 172, Y, g, mat('Softbox print', 0xd7d6d1, 0.01, 0.7, 0xffffff, 0.13))
  spot(
    'Octagonal diffuser',
    [0, 1599, 531],
    'Eight tensioned ribs hold a broad diffuser for natural catchlights.',
  )
  spot('Strobe head', [0, 1562, -177], 'Digital power adjustments are available at the back of the head.')
  spot(
    'Air-cushioned stand',
    [0, 1108, 23],
    'Two telescoping risers lower the light gradually when their clamps are open.',
  )
}

// Detachable flashes. The round head uses a concentric fresnel, the
// rectangular zoom head has a nested reflector and fluted acrylic.
function flash(round) {
  const height = round ? 139 : 128
  box(dark, [0, 6, 0], [28, 8, 33], 3)
  box(metal, [0, 1, 0], [24, 2, 29], 0.55)
  for (const x of [-6, -3, 0, 3, 6]) tube(brass, [x, 0.1, -6], 1.05, 1, Y, assembly, 9)
  tube(body, [0, 9, 0], 19, 7)
  dial(rubber, [0, 14, 0], 20, 7, Y, assembly, 36)
  tube(finish, [0, 18, 0], 18.6, 4)
  box(shell, [0, 61, 0], [64, 87, 50], 10, Y, assembly, 3)
  box(body, [0, 61, 2], [65.5, 83, 47], 10, Y, assembly, 2)
  box(shell, [0, 61, 3], [63, 83, 49], 10, Y, assembly, 2)
  box(dark, [0, 50, 27], [47, 33, 4], 2)
  box(ir, [0, 50, 29], [43, 29, 3], 1.5)
  for (let i = 0; i < 12; i++) box(ir, [(i - 5.5) * 3.2, 50, 30.6], [1.1, 23, 0.55])
  label('FORMA', [0, 82, 27.65], 37)
  label(round ? 'R1' : 'S6', [0, 73, 27.65], 9, Y, assembly, steel)
  for (let s of [-1, 1]) {
    const side = group([s * 32, 58, 2], [0, s * Q, 0])
    box(rubber, [0, 0, 0.3], [23, 57, 3], 1.5, Y, side)
    for (let i = 0; i < 7; i++) box(body, [0, i * 3 + 1, 1.91], [17, 1.3, 0.68], 0, Y, side)
    box(finish, [0, -15, 2.2], [11, 8, 1.5], 0.6, Y, side)
  }
  const rear = group([0, 60, -25], B)
  screen([0, 17, 1], 53, 30, rear, Y, round ? 'TTL' : '1/8')
  for (let i = 0; i < 4; i++) box(body, [(i - 1.5) * 12, -3, 2], [9, 5, 3], 1.2, Y, rear)
  dial(rubber, [0, -21, 2], 13, 4.3, Z, rear, 29)
  tube(finish, [0, -21, 4.25], 8.5, 1, Z, rear)
  label('SET', [0, -21, 4.92], 10, Y, rear)
  tube(red, [-21, -21, 2], 4.5, 4, Z, rear, 21)
  tube(finish, [20, -17, 2], 5, 4, Z, rear)
  for (let i of [-1, 1]) screw([i * 21, -31, 0.2], 1.6, Y, rear)
  tube(body, [0, 104, 0], 23, 8)
  tube(finish, [0, 108, 0], 22.5, 2)
  tube(dark, [0, 111, 0], 21, 5)
  box(shell, [0, height - 14, -2], [46, 35, 42], 9)
  const g = group([0, height, -2], [-0.155, 0, 0])
  tube(body, [0, 0, 0], 23, 63, X, g, 44)
  for (let s of [-1, 1]) {
    const k = group([s * 32, 0, 0], [0, s * Q, 0], g)
    tube(finish, [0, 0, 0.2], 18, 3, Z, k)
    tube(shell, [0, 0, 2], 15, 2, Z, k)
    tube(body, [0, 0, 3], 11, 1.5, Z, k)
    if (s > 0) label('PUSH', [0, 0, 3.9], 13, Y, k)
    for (let i = -3; i < 4; i++)
      box(
        i === 0 ? red : ink,
        [16 * Math.sin(i * 0.26), 16 * Math.cos(i * 0.26), 1.8],
        [0.58, 2.6, 0.25],
        0,
        [0, 0, -i * 0.26],
        k,
      )
  }
  if (round) {
    tube(shell, [0, 0, 26], 30, 44, Z, g, 58, 38)
    tube(body, [0, 0, 49], 38, 10, Z, g, 58)
    tube(finish, [0, 0, 56], 37.8, 4, Z, g, 58)
    tube(rubber, [0, 0, 59], 38, 4, Z, g, 58)
    tube(metal, [0, 0, 61], 34, 1.6, Z, g, 58)
    tube(scrim, [0, 0, 61.5], 32, 1.5, Z, g, 58)
    for (let j = 0; j < 17; j++) ring(lamp, [0, 0, 62.45], 4 + j * 1.62, 0.437, Y, g, 56)
    tube(lamp, [0, 0, 62.2], 3.5, 0.7, Z, g, 24)
    for (let i = -5; i < 6; i++) box(rubber, [i * 3, 36.6, 42], [1, 2, 7], 0, [-0.16, 0, 0], g)
  } else {
    box(shell, [0, 0, 25], [70, 48, 66], 9, Y, g, 3)
    box(body, [0, 0, 46], [71, 49, 25], 6, Y, g)
    box(finish, [0, 0, 55], [71.3, 49.3, 4], 2, Y, g)
    box(dark, [0, 0, 59], [70, 48, 7], 3, Y, g)
    box(steel, [0, -1, 62.7], [66, 40, 1.7], 0.8, Y, g)
    box(scrim, [0, -1, 64], [64, 38, 2], 1, Y, g)
    for (let i = 0; i < 32; i++) box(lamp, [(i - 15.5) * 1.96, -1, 65.2], [1.02, 36, 0.47], 0, Y, g)
    box(shell, [0, 22, 63], [40, 2, 5], 0.8, Y, g)
    for (let i = 0; i < 8; i++) box(rubber, [(i - 3.5) * 4, 23.8, 37], [1.8, 0.55, 7], 0, Y, g)
  }
  spot(
    round ? 'Magnetic rim' : 'Fluted diffuser',
    [0, height + 8, 61],
    round
      ? 'The front ring accepts snap-on grids, gels and bounce modifiers.'
      : 'A fluted lens distributes the flash across the rectangular image area.',
  )
  spot('Tilt release', [35, height, -2], 'Release the joint to bounce light off a wall or ceiling.')
  spot('Shoe lock', [0, 14, 20], 'A knurled collar holds the foot in place on the camera shoe.')
}
function vertical() {
  // Battery cassette with an integral contact riser.
  box(shell, [0, 22, 0], [139, 42, 62], 11, Y, assembly, 3)
  box(dark, [0, 41, 0], [136, 8, 58], 3)
  box(body, [0, 45, 0], [134, 6, 57], 2)
  box(rubber, [0, 48, 0], [122, 2, 45], 0.8)
  box(body, [-44, 70, 0], [32, 51, 41], 4, Y, assembly, 2)
  box(shell, [-44, 96, 0], [31, 6, 39], 2)
  box(dark, [-44, 99, 0], [22, 1.5, 28], 0.6)
  for (let j = 0; j < 8; j++) box(brass, [-47, 100, (j - 3.5) * 3.2], [11, 1.4, 1.55], 0.46)
  for (let j = 0; j < 3; j++) box(steel, [-22 + j * 10, 49, 0], [7, 3, 27], 0.7)
  tube(steel, [9, 52, 0], 3.13, 11)
  for (let j = 0; j < 7; j++) ring(steel, [9, 50 + j, 0], 3.06, 0.26, Z, assembly, 18)
  tube(metal, [45, 50, 17], 2, 5, Y, assembly, 14)
  box(body, [0, 4, 0], [91, 6, 52], 2)
  tube(steel, [1, 1.2, 0], 8, 2.6)
  tube(dark, [1, -0.1, 0], 3.5, 0.5)
  for (let dx of [-32, -26, 26, 32]) box(rubber, [dx, 0.7, 0], [4.8, 1.3, 35], 0.5)
  box(rubber, [43, 23, 10], [56, 45, 66], 13, Y, assembly, 3)
  box(finish, [59, 23, 12], [34, 45, 64], 10, Y, assembly, 3)
  box(rubber, [41, 22, 13], [40, 43, 63], 11, Y, assembly, 2)
  for (let i = 0; i < 12; i++) line(rubber, [27 + 2.2 * i, 11, 44], [27 + 2.2 * i, 33, 44], 1, assembly, 8)
  const control = group([70, 26, 33], [0.15, 0.72, 0])
  tube(steel, [0, 0, 0], 9, 4, Z, control)
  tube(rubber, [0, 0, 3], 7, 4, Z, control)
  tube(body, [0, 0, 5], 5.7, 1.6, Z, control)
  const back = group([0, 21, -30], B)
  box(rubber, [0, 0, 0], [114, 31, 4], 1.9, Y, back)
  dial(body, [-30, 0, 3.5], 13, 5, Z, back, 32)
  tube(shell, [-30, 0, 6.72], 8, 2, Z, back)
  tube(dark, [-30, 0, 8], 6, 2, Z, back)
  for (let i = 0; i < 3; i++) tube(i === 1 ? red : body, [-8 + i * 14, 4, 3], 5, 4, Z, back, 18)
  label('AF', [-8, 4, 5.15], 6, Y, back)
  box(body, [40, 0, 3], [20, 12, 3], 1, Y, back)
  box(finish, [35, 0, 6], [8, 9, 4], 1, Y, back)
  dial(rubber, [7, 22, 21], 15, 9, Y, assembly, 37)
  const side = group([-69, 22, 0], L)
  box(dark, [0, 0, 0], [47, 29, 3], 1, Y, side)
  box(body, [0, 0, 1.4], [44, 26, 2], 0.9, Y, side)
  tube(shell, [0, 0, 3], 10, 3, Z, side)
  box(finish, [0, 0, 5], [17, 3, 4], 0.9, Y, side)
  label('FORMA', [-31, 21, 31.16], 38)
  spot(
    'Power connector',
    [-44, 100, 1],
    'Gold contacts deliver power from two cells through the camera battery bay.',
  )
  spot(
    'Shutter release',
    [74, 25, 39],
    'A second two-stage shutter button falls under your index finger in portrait orientation.',
  )
  spot('Battery door', [-75, 23, 0], 'Twist the recessed latch to slide out the cell tray.')
}

// Weather-sealed transit case. The split, hinges and catches align with the gasket.
function hardcase() {
  const polymer = mat('Finish - molded resin', 0x4a5055, 0.14, 0.56)
  feet(3, 168, 114, 19)
  box(polymer, [0, 70, 0], [425, 130, 282], 17, Y, assembly, 3)
  box(polymer, [0, 163, 0], [425, 50, 282], 13, Y, assembly, 3)
  box(body, [0, 130, 0], [432, 14, 288], 5, Y, assembly, 2)
  box(rubber, [0, 138, 0], [433, 5, 289], 2, Y, assembly, 2)
  box(polymer, [0, 145, 0], [434, 10, 289], 4, Y, assembly, 2)
  for (const x of [-184, -152, -81, 81, 152, 184]) {
    for (const z of [-138, 138]) {
      box(polymer, [x, 70, z], [15, 118, 20], 5)
      box(polymer, [x, 165, z], [15, 35, 20], 4)
    }
    box(polymer, [x, 187, 0], [15, 14, 251], 4)
  }
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      box(shell, [s * 195, 14, d * 122], [48, 24, 46], 7)
      box(polymer, [s * 195, 178, d * 122], [46, 37, 46], 6)
      box(rubber, [s * 195, 196, d * 122], [30, 4, 26], 2)
    }
    for (const z of [-81, -31, 31, 81]) {
      box(polymer, [s * 211, 74, z], [16, 123, 17], 4)
      box(polymer, [s * 211, 165, z], [16, 38, 17], 4)
    }
    box(polymer, [s * 202, 188, 0], [19, 15, 220], 6)
    box(body, [s * 117, 187, 0], [39, 5, 200], 2)
    box(polymer, [s * 117, 191, 0], [35, 6, 194], 2)
    // Double throw latches with cross pins.
    const g = group([s * 119, 136, 145])
    box(dark, [0, -5, 0], [58, 100, 8], 3, Y, g)
    box(body, [0, 23, 3], [49, 35, 12], 4, Y, g)
    box(rubber, [0, -26, 4], [52, 55, 14], 5, Y, g)
    tube(steel, [0, 29, 7], 8, 56, X, g)
    tube(shell, [0, 29, 7], 10, 40, X, g)
    box(shell, [0, 6, 16], [40, 61, 14], 5, Y, g)
    tube(body, [0, -22, 15], 10, 51, X, g)
    for (let d of [-1, 1]) screw([25 * d, -22, 15], 5, [0, d * Q, 0], g)
    box(finish, [0, -36, 20], [43, 28, 14], 4, Y, g)
    for (let j = 0; j < 4; j++) box(rubber, [0, -31 - 4 * j, 27], [31, 1.7, 1], 0, Y, g)
    box(red, [0, 10, 23], [17, 9, 1], 0.4, Y, g)
    const hole = group([s * 167, 139, 140])
    box(polymer, [0, 0, 6], [24, 39, 24], 4, Y, hole)
    tube(steel, [0, 0, 19], 8, 5, Z, hole)
    tube(dark, [0, 0, 22], 5.9, 2, Z, hole)
    // Rear lid hinge and handle bracket.
    box(body, [s * 112, 134, -143], [93, 49, 11], 4)
    tube(steel, [s * 112, 138, -154], 9, 113, X)
    for (let i = 0; i < 3; i++) tube(polymer, [s * 112 + (i - 1) * 34, 138, -154], 12, 31, X)
    box(body, [s * 68, 81, 147], [26, 50, 34], 5)
    tube(steel, [s * 68, 84, 157], 9, 33, X)
    box(shell, [s * 68, 84, 172], [14, 24, 44], 5)
    screw([s * 67, 68, 164], 4)
  }
  box(shell, [0, 84, 193], [147, 34, 29], 10, Y, assembly, 2)
  box(rubber, [0, 84, 195], [111, 35, 31], 9, Y, assembly, 2)
  for (let i = -5; i < 6; i++) box(shell, [i * 9, 84, 209], [2.7, 19, 3], 1)
  tube(body, [0, 147, 151], 21, 11, Z)
  dial(rubber, [0, 147, 159], 16, 14, Z, assembly, 28)
  tube(steel, [0, 147, 166], 8, 2, Z)
  tube(dark, [0, 147, 167], 5, 2, Z)
  box(shell, [0, 189, 0], [146, 4, 80], 2)
  box(body, [0, 191, 0], [133, 3, 67], 1.4)
  label('FORMA', [0, 192.7, -4], 103, U)
  label('TRANSIT   /   42', [0, 192.8, 16], 66, U, assembly, steel)
  for (const x of [-62, 62]) for (const z of [-28, 28]) screw([x, 192.5, z], 2, U)
  spot('Pressure valve', [0, 148, 166], 'A vent equalizes cabin pressure without opening the lid.')
  spot(
    'Lockable catch',
    [118, 126, 173],
    'Double-action catches compress the seal. Adjacent reinforced eyes accept padlocks.',
  )
  spot('Shock ribs', [185, 195, -42], 'Raised ribs protect broad surfaces when the case is stacked.')
}
function microphone() {
  const wire = mat('Suspension elastomer', 0xb5412e, 0.12, 0.39)
  box(steel, [0, 2, 0], [24, 4, 29], 1)
  box(dark, [0, 5, 0], [17, 5, 22], 1)
  dial(rubber, [0, 10, 0], 16, 7, Y, assembly, 25)
  tube(steel, [0, 14, 0], 11, 5)
  box(shell, [0, 21, 0], [30, 15, 105], 4, Y, assembly, 2)
  for (let x of [-11, 11]) box(finish, [x, 21, 0], [1.6, 14, 95], 0.7)
  tube(dark, [0, 0.6, 0], 4, 1)
  // Elastomer lyre supports suspend the capsule above the camera shoe.
  for (let d of [-1, 1]) {
    const z = d * 39
    const g = group([0, 0, z])
    box(body, [0, 28, 0], [32, 8, 14], 2, Y, g)
    ring(wire, [0, 59, 0], 28, 3, Y, g, 54)
    ring(rubber, [0, 59, 0], 17, 2.6, Y, g, 44)
    for (let i = 0; i < 4; i++) {
      const a = i * Q + 0.3
      const p = (r, k) => [Math.sin(a + k) * r, 59 + Math.cos(a + k) * r, 0]
      curve(wire, [p(27, 0), p(23, 0.05), p(22, 0.35), p(18, 0.58)], 1.85, g, 10)
    }
    for (let s of [-1, 1]) screw([s * 9, 28, 7], 1.8, Y, g)
  }
  const g = group([0, 59, 0])
  tube(shell, [0, 0, 18], 15, 212, Z, g, 56)
  tube(body, [0, 0, -60], 15.4, 72, Z, g, 48)
  tube(finish, [0, 0, -88], 15.8, 5, Z, g)
  tube(finish, [0, 0, -15], 15.7, 7, Z, g)
  tube(rubber, [0, 0, -96], 15, 4, Z, g)
  tube(steel, [0, 0, -99], 8, 5, Z, g)
  tube(dark, [0, 0, -102], 6, 4, Z, g)
  for (let side of [-1, 1]) {
    const tag = group([15.5 * side, 0, -60], [0, side * Q, 0], g)
    label('FORMA', [0, 0, 0.01], 28, Y, tag)
  }
  // Interference slots and end grille.
  for (let k = 0; k < 9; k++) {
    const h = group([0, 0, 0], [0, 0, (k * TAU) / 9], g)
    for (let i = 0; i < 21; i++) {
      if (i === 4 || i === 5) continue
      box(dark, [0, 14.94, 5 + 5.45 * i], [6, 0.55, 2.55], 0, Y, h)
    }
  }
  tube(body, [0, 0, 121], 15.2, 5, Z, g, 48)
  tube(rubber, [0, 0, 124], 14.6, 4, Z, g, 52)
  ring(finish, [0, 0, 125], 13.55, 1.31, Y, g, 52)
  tube(dark, [0, 0, 126], 12.1, 0.7, Z, g)
  for (let i = -7; i < 8; i++) {
    const t = i * 1.55,
      len = 2 * Math.sqrt(134 - t * t)
    box(body, [t, 0, 126.47], [0.45, len, 0.3], 0, Y, g)
    box(shell, [0, t, 126.46], [len, 0.45, 0.2], 0, Y, g)
  }
  box(finish, [0, 15, -58], [13, 3, 24], 1, Y, g)
  box(rubber, [0, 17, -54], [10, 3, 13], 1, Y, g)
  tube(green, [0, 17, -65], 1.3, 1, Y, g, 10)
  curve(
    rubber,
    [
      [0, 59, -103],
      [0, 59, -124],
      [11, 46, -132],
      [23, 26, -122],
      [29, 19, -95],
      [24, 18, -69],
      [11, 20, -52],
    ],
    1.94,
  )
  tube(body, [11, 20, -57], 3.9, 10, Z)
  for (let j = 0; j < 5; j++) tube(rubber, [0, 59, -104 - 2 * j], 4 - j * 0.22, 1.4, Z)
  spot('Interference tube', [0, 74, 82], 'Slots along the barrel help reject off-axis sound.')
  spot('Shock suspension', [29, 60, 40], 'Two elastomer rings isolate handling and focus motor vibrations.')
  spot(
    'Shoe mount',
    [0, 10, 16],
    'A locking collar grips the camera shoe. The base also accepts a threaded stand.',
  )
}

// Product records and display presets for the storefront.
const lineup = [
  [
    'trek',
    travel,
    'Trek 3',
    289,
    {
      Weight: '1.16 kg',
      Payload: '8 kg',
      Legs: 'Three-section carbon',
      Head: 'Arca-compatible ball head',
      'Working height': '1.1 m',
    },
    'Three carbon sections and a compact ball head pack down for trail work. The hook below the column takes a field bag as ballast.',
  ],
  [
    'column',
    fluid,
    'Column 75',
    749,
    {
      Weight: '4.75 kg',
      Payload: '12 kg',
      Head: '75 mm fluid bowl',
      Legs: 'Twin tube',
      'Working height': '1.45 m',
    },
    'A twin-tube support for a cinema rig, with independent pan and tilt resistance and a mid-level spreader for rough ground.',
  ],
  [
    'glide',
    () => stabilizer(false),
    'Glide 3',
    559,
    {
      Weight: '1.04 kg',
      Payload: '3 kg',
      Battery: 'Up to 12 hours',
      Axes: 'Pan, roll, tilt',
      Control: 'Focus wheel and joystick',
    },
    'Follow a subject from waist height to eye level with three brushless motors. An offset rear arm keeps the monitor in view.',
  ],
  [
    'float',
    () => stabilizer(true),
    'Float Duo',
    429,
    {
      Weight: '980 g',
      Payload: '1.5 kg',
      Battery: 'Up to 8 hours',
      Axes: 'Pan, roll, tilt',
      Control: 'Dual grip',
    },
    'A low-slung stabilizer for compact mirrorless kits. Independent handles make it easier to hold a steady line through longer takes.',
  ],
  [
    'beam',
    broncolor,
    'Beam 300C',
    649,
    {
      Power: '300 W',
      'Color temperature': '2700–6500 K',
      Weight: '3.2 kg',
      Dimming: '0–100%',
      Mount: '16 mm spigot',
    },
    'Shape hard light with a Fresnel front and four independently hinged flags. The rear display keeps output and color temperature in reach.',
  ],
  [
    'halo',
    octa,
    'Halo 90',
    389,
    {
      Output: '400 Ws',
      Diameter: '90 cm',
      Weight: '4.2 kg with stand',
      'Recycle time': '0.1–1.4 s',
      Mount: 'Bowens S',
    },
    'An eight-rib portrait modifier, monolight and air-cushioned stand in one kit. The recessed face controls spill and gives a round catchlight.',
  ],
  [
    'panel',
    ledPanel,
    'Panel 448',
    469,
    {
      Power: '120 W',
      LEDs: '448 RGBWW cells',
      'Color temperature': '2500–8500 K',
      'Power supply': 'AC or dual V-mount',
      Weight: '2.4 kg',
    },
    'Use the broad array as a practical key for interviews or dial in saturated color for a background. Twin battery plates support location work.',
  ],
  [
    'speed',
    () => flash(false),
    'Speed S6',
    239,
    {
      'Guide number': '60 m at ISO 100',
      'Recycle time': '0.1–1.7 s',
      Coverage: '24–200 mm',
      Power: '4 AA batteries',
      Weight: '395 g',
    },
    'A folding zoom flash for receptions and events. Bounce the rectangular head off nearby walls, or use direct light with a narrow beam.',
  ],
  [
    'round',
    () => flash(true),
    'Round R1',
    319,
    {
      Output: '76 Ws',
      'Recycle time': '0.1–1.5 s',
      Coverage: '28–105 mm',
      Power: 'Rechargeable Li-ion',
      Weight: '465 g',
    },
    'A circular head with a magnetic modifier rim gives portraits a smooth gradient at the edge of the beam. TTL and manual output are both available.',
  ],
  [
    'grip',
    vertical,
    'Vertical Grip',
    199,
    {
      Capacity: 'Two battery slots',
      Weight: '285 g',
      Controls: 'Two-stage shutter and AF',
      Socket: '1/4-20 UNC',
      Chassis: 'Magnesium alloy',
    },
    'A second shutter and rear dial move the main controls under your fingers for vertical shooting. The removable tray holds two batteries.',
  ],
  [
    'pack',
    hardcase,
    'Transit 42',
    169,
    {
      Interior: '390 × 255 × 155 mm',
      Weight: '2.65 kg',
      Closure: 'Twin locking catches',
      Shell: 'Molded resin',
      Seal: 'Continuous gasket',
    },
    'A ribbed hard shell surrounds a padded camera kit. Dual catches compress the lid seal while the front valve equalizes pressure during flights.',
  ],
  [
    'mic',
    microphone,
    'Vector Mini',
    159,
    {
      Pattern: 'Supercardioid',
      Response: '40 Hz–20 kHz',
      Weight: '142 g',
      Connection: '3.5 mm TRS',
      Mount: 'Isolated shoe',
    },
    'A narrow interference tube keeps dialogue in focus. Twin elastomer supports reduce handling noise when the camera moves.',
  ],
]
for (const [key, build, name, price, specs, desc] of lineup) {
  start(key)
  build()
  await save(name, price, specs, desc)
}
writeFileSync(path.join(root, 'gear.json'), JSON.stringify(manifest, null, 2) + '\n')
