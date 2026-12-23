import { Matrix3, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene } from 'three'

// WebGL-free triangle rasterizer. The shadow and backdrop are outside the transparent framebuffer.
// Keep vertex data in contiguous buffers and shade in view space for lower-powered machines.
function geometry(mesh: Mesh) {
  const g = mesh.geometry,
    pos = g.attributes.position,
    n = g.attributes.normal,
    c = g.attributes.color
  const count = pos.count,
    points = new Float32Array(6 * count),
    screen = new Float32Array(count * 6),
    rgb = c ? new Float32Array(count * 3) : undefined
  for (let i = 0; i < count; i++) {
    points.set([pos.getX(i), pos.getY(i), pos.getZ(i), n.getX(i), n.getY(i), n.getZ(i)], i * 6)
    if (rgb && c) rgb.set([Math.sqrt(c.getX(i)), Math.sqrt(c.getY(i)), Math.sqrt(c.getZ(i))], i * 3)
  }
  return {
    mesh,
    points,
    screen,
    rgb,
    index: g.index?.array || Uint32Array.from({ length: count }, (_, i) => i),
  }
}
const saturate = (v: number) => (v > 255 ? 255 : v < 0 ? 0 : v | 0)
export function software(canvas: HTMLCanvasElement, scene: Scene) {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Rendering unavailable')
  const items: ReturnType<typeof geometry>[] = []
  scene.traverse((o) => {
    if (o instanceof Mesh) items.push(geometry(o))
  })
  let bitmap: ImageData, depth: Float32Array, pixels: Uint32Array
  const mv = new Matrix4(),
    mvp = new Matrix4(),
    normal = new Matrix3()
  return (camera: PerspectiveCamera, dark: boolean, w: number, h: number, fast: boolean) => {
    const resolution = Math.min(fast ? 1 : 1.8, Math.sqrt((fast ? 218000 : 955000) / (w * h)))
    w = Math.round(w * resolution)
    h = Math.round(h * resolution)
    if (!bitmap || w !== canvas.width || h !== canvas.height) {
      canvas.width = w
      canvas.height = h
      bitmap = ctx.createImageData(w, h)
      pixels = new Uint32Array(bitmap.data.buffer)
      depth = new Float32Array(w * h)
    }
    depth.fill(1)
    pixels.fill(0)
    for (const { mesh, points: f, screen: s, rgb, index } of items) {
      const m = mesh.material as MeshStandardMaterial
      const a = mvp.multiplyMatrices(
        camera.projectionMatrix,
        mv.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld),
      ).elements
      const b = normal.getNormalMatrix(mv).elements,
        base = m.color.getHex(),
        R = base >> 16,
        G = (base >> 8) & 255,
        B = base & 255
      const metal = m.metalness || 0,
        gloss = 1 - m.roughness,
        glass = m.name.includes('Glass')
      const mag = 1 / Math.hypot(b[0], b[1], b[2])
      for (let i = 0; i < f.length; i += 6) {
        const x = f[i],
          y = f[i + 1],
          z = f[i + 2],
          q = 1 / (a[3] * x + a[7] * y + a[11] * z + a[15])
        s[i] = (1 + (a[0] * x + a[4] * y + a[8] * z + a[12]) * q) * w * 0.5
        s[i + 1] = (1 - (a[1] * x + a[5] * y + a[9] * z + a[13]) * q) * h * 0.5
        s[i + 2] = (a[2] * x + a[6] * y + a[10] * z + a[14]) * q
        const u = f[i + 3] * mag,
          v = f[i + 4] * mag,
          t = f[i + 5] * mag
        const nx = b[0] * u + b[3] * v + b[6] * t,
          ny = b[1] * u + b[4] * v + b[7] * t,
          nz = b[2] * u + b[5] * v + b[8] * t
        const key = Math.max(0, -nx * 0.44 + ny * 0.77 + nz * 0.45),
          rim = Math.max(0, nx * 0.8 + ny * 0.47 + nz * 0.37)
        const l =
          (dark ? 0.34 : 0.44) + key * 0.63 + rim * 0.45 + Math.max(0, ny) * 0.15 + (glass ? 0.66 : 0)
        const d1 = nx * -0.31 + ny * 0.42 + nz * 0.85,
          d2 = nx * 0.71 + ny * 0.38 + nz * 0.593
        const strip = Math.max(0, 1 - Math.abs(ny + 0.24 * nx - 0.41) * 5)
        const shine =
          (Math.max(0, d1) ** 22 + 0.82 * Math.max(0, d2) ** 32 + strip * strip * 0.32) *
            gloss *
            (28 + 84 * metal) +
          (1 - Math.abs(nz)) ** 4 * (dark ? 56 : 36)
        const j = i / 2
        s[i + 3] = saturate(R * l * (rgb ? rgb[j] : 1) + shine)
        s[i + 4] = saturate(G * l * (rgb ? rgb[j + 1] : 1) + shine)
        s[i + 5] = saturate(B * l * (rgb ? rgb[j + 2] : 1) + shine * (dark ? 1.23 : 1.04))
      }
      for (let i = 0; i < index.length; i += 3) {
        const j = index[i] * 6,
          k = index[i + 1] * 6,
          o = index[i + 2] * 6,
          x0 = s[j],
          y0 = s[j + 1],
          x1 = s[k],
          y1 = s[k + 1],
          x2 = s[o],
          y2 = s[o + 1]
        const dx = x1 - x0,
          dy = y1 - y0,
          ex = x2 - x0,
          ey = y2 - y0,
          area = dx * ey - dy * ex
        if (Math.abs(area) < 0.002 || (area > 0 && m.side === 0)) continue
        const left = Math.max(0, Math.ceil(Math.min(x0, x1, x2))),
          right = Math.min(w - 1, Math.max(x0, x1, x2))
        const top = Math.max(0, Math.ceil(Math.min(y0, y1, y2))),
          bottom = Math.min(h - 1, Math.max(y0, y1, y2))
        if (top > bottom || left > right) continue
        const col =
          0xff000000 |
          (((s[j + 5] + s[k + 5] + s[o + 5]) / 3) << 16) |
          (((s[j + 4] + s[k + 4] + s[o + 4]) / 3) << 8) |
          (((s[j + 3] + s[k + 3] + s[o + 3]) / 3) | 0)
        const h0 = s[j + 2],
          dh = s[k + 2] - h0,
          dh2 = s[o + 2] - h0,
          du = ey / area,
          dv = -dy / area
        for (let row = top; row <= bottom; row++) {
          let u = (left - x0) * du - ((row - y0) * ex) / area,
            v = (left - x0) * dv + ((row - y0) * dx) / area,
            addr = row * w + left
          for (let x = left; x <= right; x++, addr++, u += du, v += dv) {
            if (u < 0 || v < 0 || u + v > 1) continue
            const z = h0 + u * dh + v * dh2
            if (z < depth[addr]) {
              depth[addr] = z
              pixels[addr] = col
            }
          }
        }
      }
    }
    ctx.putImageData(bitmap, 0, 0)
  }
}
