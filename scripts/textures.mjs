// The rectangular light cards are projected into an equirectangular studio map.
import { writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'
function png(name, w, h, rgb) {
  const n = (x) => {
    const b = Buffer.alloc(4)
    b.writeUInt32BE(x >>> 0)
    return b
  }
  const chunk = (label, d) => {
    const data = Buffer.concat([Buffer.from(label), d])
    return Buffer.concat([n(d.length), data, n(crc32(data))])
  }
  const rows = []
  for (let j = 0; j < h; j++) {
    let bytes = [0]
    for (let i = 0; i < w; i++)
      bytes.push(...rgb(i, j).map((x) => Math.min(255, Math.max(0, Math.round(x)))))
    rows.push(Buffer.from(bytes))
  }
  writeFileSync(
    'public/studio/' + name + '.png',
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', Buffer.concat([n(w), n(h), Buffer.from([8, 2, 0, 0, 0])])),
      chunk('IDAT', deflateSync(Buffer.concat(rows))),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  )
}
let seed = 13904
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
png('pebble', 256, 256, () => {
  const a = 255 * rand()
  return [a, a, a]
})
png('grain', 256, 256, (x, y) => {
  const a = 90 + 27 * rand() + ((y * 1613) % 79)
  return [a, a, a]
})
png('loft', 768, 384, (x, y) => {
  let f = 29 + 0.12 * (384 - y)
  for (const [u, v, w, h, value] of [
    [663, 105, 118, 91, 255],
    [493, 139, 35, 121, 223],
    [323, 114, 73, 90, 246],
    [193, 50, 238, 55, 234],
    [94, 142, 21, 111, 177],
    [656, 253, 84, 18, 101],
    [555, 186, 18, 92, 160],
    [221, 121, 46, 62, 226],
  ]) {
    const d = Math.max(Math.abs(x - u) / w, Math.abs(y - v) / h) * 2
    f += value * Math.exp(-Math.pow(d, 10)) * 0.84
  }
  return [f * 0.993, f * 0.997, f * 1.01]
})
