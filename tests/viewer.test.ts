import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { configuration, featured, products } from '../src/catalog'
import { mount, type Live } from '../src/engine'

// Exercise the actual camera, pointer handlers, GLBs and software renderer without a browser.
test('all products remain visible on an immediate drag, repeated rotations, resize and reset', async (t) => {
  let frame: FrameRequestCallback
  let time = 0
  class Observer {
    observe() {}
    disconnect() {}
  }
  const globals = {
    window: new EventTarget(),
    document: new EventTarget(),
    IntersectionObserver: Observer,
    ResizeObserver: Observer,
    requestAnimationFrame: (callback: FrameRequestCallback) => {
      frame = callback
      return 1
    },
    cancelAnimationFrame: () => {},
  }
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
  // As with the standalone server, no Content-Length is supplied.
  t.mock.method(
    globalThis,
    'fetch',
    async (path: string) => new Response(new Uint8Array(readFileSync('public' + path))),
  )
  for (const product of products) {
    let pixels = 0
    let shown = false
    const context = {
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (image: ImageData) => {
        pixels = new Uint32Array(image.data.buffer).filter(Boolean).length
      },
    }
    const canvas = Object.assign(new EventTarget(), {
      getContext: () => context,
      setPointerCapture: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: host.clientWidth, height: host.clientHeight }),
    })
    const host = {
      clientWidth: 160,
      clientHeight: 124,
      querySelector: () => canvas,
    } as unknown as HTMLDivElement
    const live: Live = {
      config: configuration(product),
      dark: false,
      large: false,
      marks: false,
      pan: false,
      reduce: false,
      story: 0,
    }
    const controller = new AbortController()
    const act = await mount(
      host,
      live,
      controller.signal,
      () => {},
      (value) => {
        shown = value
      },
      true,
      (error) => {
        throw error
      },
    )
    assert(act)
    const tick = () => frame((time += 80))
    const point = (type: string, x: number, y: number) => {
      canvas.dispatchEvent(
        Object.assign(new Event(type), {
          pointerId: 1,
          pointerType: 'touch',
          button: 0,
          buttons: 1,
          clientX: x,
          clientY: y,
        }),
      )
    }
    const check = (step: string) => {
      pixels = 0
      tick()
      assert(shown && pixels > 10, product.id + ' disappeared on ' + step)
    }
    tick()
    assert.equal(shown, false)
    // No draw has run yet. Deliver both pointer events in the same animation frame.
    point('pointerdown', 25, 40)
    point('pointermove', 84, 45)
    check('first drag')
    for (const x of [140, 240, 352, 460]) {
      point('pointermove', x, 52)
      check('continued rotation')
    }
    Object.assign(host, { clientWidth: 0, clientHeight: 0 })
    point('pointermove', 480, 55)
    tick()
    Object.assign(host, { clientWidth: 110, clientHeight: 195 })
    point('pointermove', 490, 108)
    point('pointercancel', 490, 108)
    check('resizing mid-gesture')
    act('reset')
    tick()
    assert.equal(shown, false)
    act('top')
    check('top view after reset')
    act('front')
    check('front view')
    for (let i = 0; i < 8; i++) act('zoomIn')
    check('maximum zoom')
    live.pan = true
    point('pointerdown', 40, 80)
    point('pointermove', 440, 480)
    point('pointerup', 440, 480)
    check('pan to a corner')
    live.pan = false
    for (let i = 0; i < 6; i++) {
      act('left')
      check('rotation while zoomed and panned')
    }
    if (featured.includes(product.id)) {
      act('reset')
      for (const s of [3, 3.45, 3.6, 3.8, 4, 3.8, 3]) {
        live.story = s
        check('scrolling between parts and collection at ' + s)
        // The final view must frame the camera, with visible space around it.
        if (s === 4) {
          const coverage = pixels / (host.clientWidth * host.clientHeight)
          assert(coverage > 0.08 && coverage < 0.8, product.id + ' is out of frame')
        }
      }
    }
    controller.abort()
  }
})
