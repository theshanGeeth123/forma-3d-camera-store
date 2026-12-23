import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { Box3, Mesh, Scene, PerspectiveCamera, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import {
  products,
  byId,
  categories,
  configuration,
  configsValid,
  unitPrice,
  genres,
  services,
  gallery,
} from '../src/catalog'
import { software } from '../src/software'

test('32 unique stock items, 13 complete categories and an image for every use', () => {
  assert.equal(new Set(products.map((p) => p.id)).size, 32)
  assert.equal(readdirSync('public/models').length, products.length)
  categories.forEach((_, i) => assert(products.some((p) => p.cat === i)))
  for (const p of products) {
    const config = configuration(p)
    assert(configsValid(config))
    assert.equal(unitPrice(config), p.price)
    assert(p.points.length >= 2)
    for (const key of ['products', 'still'])
      assert(statSync('public/' + key + '/' + p.id + '.webp').size > 1500)
    if (p.defaultLens)
      for (const lens of products.filter((x) => x.cat >= 5 && x.cat < 8)) {
        const kit = { ...config, lens: lens.id }
        assert(configsValid(kit) && unitPrice(kit) > 0)
      }
  }
  for (const g of genres) assert.equal(gallery.filter((x) => x.genre === g).length, 2)
  for (const id of [...gallery.map((x) => x.id), ...services.map((x) => x.photo)])
    assert(statSync('public/photos/' + id + '.webp').size > 5000)
  assert.equal(unitPrice({ ...configuration(byId.x1), lens: '85' }), 4449)
})
test('decode all compressed GLBs, check actual geometry, surface materials and rasterize each body and accessory', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const shapes = new Set<string>()
  for (const p of products) {
    const data = readFileSync('public/models/' + p.id + '.glb')
    assert(data.includes('EXT_meshopt_compression'))
    const { scene } = await loader.parseAsync(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer,
      '',
    )
    const bounds = new Box3().setFromObject(scene, true),
      center = bounds.getCenter(new Vector3()),
      size = bounds.getSize(new Vector3())
    let faces = 0,
      paint = false
    scene.traverse((o) => {
      if (!(o instanceof Mesh)) return
      faces += o.geometry.index.count / 3
      if (o.material.name.startsWith('Finish')) paint = true
      assert(o.geometry.attributes.normal && Number.isFinite(o.material.roughness), p.id)
    })
    if (p.colors.length > 1) assert(paint, p.id + ' has no finish group')
    assert(faces > 400 && size.toArray().every((v) => isFinite(v) && v > 3), p.id)
    shapes.add(
      size
        .toArray()
        .map((x) => x.toFixed(2))
        .join('/') +
        '@' +
        faces,
    )
    if (p.defaultLens)
      for (const name of ['Sensor', 'Chassis', 'Mount'])
        assert(scene.getObjectByName(name), p.id + ' / ' + name)
    if (p.cat >= 5 && p.cat < 8)
      for (const name of ['FrontGlass', 'Focus', 'OpticIris'])
        assert(scene.getObjectByName(name), p.id + ' / ' + name)
    let coverage = 0
    const ctx = {
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (a: ImageData) => {
        coverage = new Uint32Array(a.data.buffer).filter(Boolean).length
      },
    }
    const canvas = { getContext: () => ctx } as unknown as HTMLCanvasElement
    const camera = new PerspectiveCamera(30, 1, 1, 15000)
    const container = new Scene()
    container.add(scene)
    container.updateMatrixWorld()
    const render = software(canvas, container)
    for (const sign of [1, -1]) {
      camera.position.copy(center).add(new Vector3(-0.43, 0.41, sign).multiplyScalar(size.length() * 2))
      camera.lookAt(center)
      camera.updateMatrixWorld()
      render(camera, sign < 0, 96, 96, true)
      assert(coverage > 60, p.id + ' has no visible geometry')
    }
    scene.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose()
        o.material.dispose()
      }
    })
  }
  assert.equal(shapes.size, products.length)
})
