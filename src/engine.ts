import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  EquirectangularReflectionMapping,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { byId, configuration, finishes, keyOf, type Config, type Hotspot } from './catalog'

const raw = new Map<string, ArrayBuffer>()
export async function readModel(id: string, signal: AbortSignal, report: (v: number) => void) {
  let data = raw.get(id)
  if (!data) {
    const r = await fetch('/models/' + id + '.glb', { signal })
    if (!r.ok) throw Error('Asset unavailable')
    const length = Number(r.headers.get('content-length'))
    // getReader() locks the stream. Chunked responses must go straight to arrayBuffer().
    if (length > 0 && r.body) {
      const reader = r.body.getReader()
      const parts: Uint8Array<ArrayBuffer>[] = []
      let n = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        parts.push(value)
        n += value.length
        report(Math.min(0.92, (n / length) * 0.92))
      }
      data = await new Blob(parts).arrayBuffer()
    } else data = await r.arrayBuffer()
    if (raw.size >= 8) raw.delete(raw.keys().next().value!)
    raw.set(id, data)
  }
  const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, '')
  report(1)
  return model.scene
}

export const exploded: Hotspot[] = [
  {
    title: 'Control deck',
    xyz: [-40, 100, -90],
    text: 'Machined dials and the electronic finder lift away as one unit.',
  },
  {
    title: 'Image sensor',
    xyz: [0, 0, 5],
    text: 'The imaging plane sits behind the shutter, on a five-axis stabilised carriage.',
  },
  {
    title: 'F mount',
    xyz: [0, 24, 62],
    text: 'The bayonet locks the lens at a repeatable distance from the sensor.',
  },
  {
    title: 'Iris assembly',
    xyz: [0, 0, 172],
    text: 'Overlapping blades set the opening and shape out-of-focus highlights.',
  },
  {
    title: 'Front element',
    xyz: [0, 0, 310],
    text: 'A coated glass surface curbs reflections before light reaches the focus group.',
  },
]
const travel: Record<string, number[]> = {
  Monitor: [-121, 0],
  Chassis: [-66, 0],
  Cover: [-66, 62],
  Controls: [-66, 62],
  Sensor: [29, 0],
  Shutter: [45, 0],
  Mount: [62, 0],
  Rear: [81, 0],
  Barrel: [96, 0],
  Optic: [121, 0],
  OpticIris: [154, 0],
  Focus: [180, 0],
  Front: [217, 0],
  FrontGlass: [241, 0],
}
export type Live = {
  config: Config
  dark: boolean
  story: number
  marks: boolean
  pan: boolean
  large: boolean
  reduce: boolean
  paused?: boolean
}
export type Action =
  | 'zoomIn'
  | 'zoomOut'
  | 'reset'
  | 'front'
  | 'back'
  | 'side'
  | 'top'
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'live'
const smooth = (x: number, a: number, b: number) => MathUtils.smoothstep(x, a, b)
const lerp = MathUtils.lerp
export async function mount(
  host: HTMLDivElement,
  live: Live,
  abort: AbortSignal,
  progress: (v: number) => void,
  ready: (value: boolean) => void,
  forceSoftware: boolean,
  onWebGLFailure: (error: unknown) => void,
) {
  const canvas = host.querySelector('canvas')!
  const ids = [live.config.id, live.config.lens].filter(Boolean)
  const values = ids.map(() => 0)
  const [body, lens] = await Promise.all(
    ids.map((id, i) =>
      readModel(id, abort, (v) => {
        values[i] = v
        if (!abort.aborted) progress(Math.floor((99 * values.reduce((a, b) => a + b, 0)) / ids.length))
      }),
    ),
  )
  const scene = new Scene(),
    group = new Group(),
    camera = new PerspectiveCamera(25, 1, 1, 30000)
  group.add(body)
  if (lens) group.add(lens)
  scene.add(group)
  const product = byId[ids[0]],
    original = configuration(product),
    isLens = product.cat >= 5 && product.cat < 8
  const box = new Box3().setFromObject(group, true),
    center = box.getCenter(new Vector3())
  const size = box.getSize(new Vector3()),
    span = Math.max(size.x, size.y, size.z)
  const length = lens ? byId[ids[1]].points[0].xyz[2] : 76
  const deltaZ = length - 76
  const baseYaw = isLens ? 0.83 : product.id === 'mic' ? -1.15 : -0.51,
    basePitch = isLens ? 0.4 : product.cat >= 8 ? 0.18 : 0.276
  const pieces = Object.entries(travel).flatMap(([name, [z, y]]) => {
    const obj = group.getObjectByName(name)
    return obj ? [{ obj, start: obj.position.clone(), z, y }] : []
  })
  const mats = new Set<MeshStandardMaterial>(),
    meshes: Mesh[] = []
  group.traverse((o) => {
    if (o instanceof Mesh) {
      meshes.push(o)
      mats.add(o.material)
    }
  })
  let gl: WebGLRenderer | undefined, soft: ReturnType<(typeof import('./software'))['software']> | undefined
  const key = new DirectionalLight(0xfffaf4, 2.8),
    edge = new DirectionalLight(0xe1edff, 2),
    fill = new HemisphereLight(0xffffff, 0xc5c1b8, 1.1)
  key.position.set(-3, 5, 3)
  edge.position.set(3, 2, -3)
  scene.add(key, edge, fill)
  let frameId = 0
  const extras: { dispose: () => void }[] = []
  function dispose() {
    cancelAnimationFrame(frameId)
    meshes.forEach((m) => m.geometry.dispose())
    mats.forEach((m) => m.dispose())
    extras.forEach((t) => t.dispose())
    gl?.dispose()
    if (!canvas.isConnected && gl && !gl.getContext().isContextLost()) gl.forceContextLoss()
  }
  if (abort.aborted) {
    dispose()
    return
  }
  abort.addEventListener('abort', dispose, { once: true })
  if (!forceSoftware) {
    try {
      const context = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      })
      if (context) gl = new WebGLRenderer({ canvas, context, antialias: true, alpha: true })
    } catch (error) {
      onWebGLFailure(error)
      return
    }
  }
  let dirty = true
  if (gl) {
    gl.toneMapping = ACESFilmicToneMapping
    const texture = (name: string) =>
      new TextureLoader().load('/studio/' + name + '.png', () => {
        dirty = true
      })
    const env = texture('loft'),
      leather = texture('pebble'),
      grain = texture('grain')
    extras.push(env, leather, grain)
    env.colorSpace = SRGBColorSpace
    env.mapping = EquirectangularReflectionMapping
    scene.environment = env
    for (const map of [leather, grain]) map.wrapS = map.wrapT = RepeatWrapping
    for (const m of meshes) {
      if (!(m.material instanceof MeshStandardMaterial)) continue
      if (!['Finish', 'Leather', 'Rubber', 'Knurl'].includes(m.material.name)) continue
      const p = m.geometry.attributes.position,
        uv = []
      const scale = m.getWorldScale(new Vector3()).x / 24
      for (let i = 0; i < p.count; i++)
        uv.push((p.getX(i) + 0.61 * p.getZ(i)) * scale, (p.getY(i) - 0.73 * p.getZ(i)) * scale)
      m.geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
      m.material.bumpMap = m.material.name === 'Leather' ? leather : grain
      m.material.bumpScale = m.material.name === 'Leather' ? 0.26 : 0.04
    }
  } else soft = (await import('./software')).software(canvas, scene)
  if (abort.aborted) return
  let yaw = baseYaw,
    pitch = basePitch,
    zoom = 1,
    panX = 0,
    panY = 0,
    hoverX = 0,
    hoverY = 0,
    angle = yaw,
    elevation = pitch,
    power = 1
  let lastDark: boolean | undefined,
    lastColor = -1,
    lastMarks = false,
    lastStory = -1,
    lastLarge = false,
    show = false,
    visible = true,
    wasMoving = false,
    active = false
  let lastTime = 0,
    idle = performance.now(),
    quality = 1.75,
    frames = 0
  const fit = new Vector3(),
    world = new Vector3(),
    origin = new Vector3(),
    view = new Vector3()
  // Bounds samples keep small products and long lenses framed at the same scale.
  const samples: Vector3[] = []
  for (const obj of meshes) {
    const pos = obj.geometry.attributes.position
    for (let i = 0; i < pos.count; i += Math.max(1, Math.ceil(pos.count / 140)))
      samples.push(new Vector3().fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld).sub(center))
  }
  function frameCamera(theta: number, tilt: number, magnification: number, s: number, aspect: number) {
    const f = 4.5 / Math.min(1, aspect * 1.31)
    camera.aspect = aspect
    camera.fov = (2 * Math.atan(1 / (f * aspect)) * 180) / Math.PI
    view.setFromSphericalCoords(1, Math.PI / 2 - tilt, theta)
    camera.position.copy(view)
    camera.lookAt(0, 0, 0)
    const inv = camera.quaternion.clone().invert()
    let distance = 0,
      minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity
    const margin = live.large ? 0.88 : 0.945
    for (const sample of samples) {
      const v = world.copy(sample).applyQuaternion(inv)
      const fitDistance = (Math.max(Math.abs(v.x), Math.abs(v.y) * aspect) * f) / margin
      distance = Math.max(distance, Math.max(fitDistance, span * 0.025) + v.z)
    }
    for (const sample of samples) {
      const v = world.copy(sample).applyQuaternion(inv),
        k = distance / (distance - v.z)
      minX = Math.min(minX, v.x * k)
      maxX = Math.max(maxX, v.x * k)
      minY = Math.min(minY, v.y * k)
      maxY = Math.max(maxY, v.y * k)
    }
    const spread = smooth(s, 2.12, 2.9) * (1 - smooth(s, 3.5, 3.96))
    const fitX = (minX + maxX) * 0.5,
      fitY = (minY + maxY) * 0.5
    fit
      .set(fitX, fitY, 0)
      .multiplyScalar(1 - spread)
      .applyQuaternion(camera.quaternion)
    origin
      .copy(center)
      .add(fit)
      .lerp(new Vector3(0, 26, 86 + 0.5 * deltaZ), spread)
    distance = lerp(distance, Math.max(279 + deltaZ * 0.63, aspect * 124) * f, spread)
    camera.zoom = magnification
    camera.position.copy(view).multiplyScalar(distance).add(origin)
    // Pan in viewport units. The corners of a bounding box can be empty, especially
    // on tripods. At the edge, keep a real surface sample inside the viewport.
    const projection = (f * magnification) / distance
    if (s === 0 && (panX || panY || magnification > 1)) {
      const limit = Math.max(0.65, magnification - 0.35)
      panX = clamp(panX, -limit, limit)
      panY = clamp(panY, -limit, limit)
      let best = Infinity,
        adjustX = 0,
        adjustY = 0
      for (const sample of samples) {
        const v = world.copy(sample).applyQuaternion(inv)
        const marginAtDepth = 0.67 * (1 - v.z / distance)
        const x = (v.x - fitX) * projection - panX
        const y = (v.y - fitY) * projection * aspect - panY
        const dx = x - clamp(x, -marginAtDepth, marginAtDepth)
        const dy = y - clamp(y, -marginAtDepth, marginAtDepth)
        const correction = dx * dx + dy * dy
        if (correction < best) {
          best = correction
          adjustX = dx
          adjustY = dy
          if (best === 0) break
        }
      }
      panX += adjustX
      panY += adjustY
    }
    camera.translateX(panX / projection)
    camera.translateY(panY / (projection * aspect))
    camera.near = Math.max(0.18, distance * 0.012)
    camera.far = distance + span * 6
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function paint(color: number, dark: boolean) {
    for (const m of mats) {
      if (m.name.startsWith('Finish')) {
        m.color.set(finishes[color][1])
        m.roughness = color === 0 ? 0.43 : 0.355
      }
      if (m.name === 'Contrast') m.color.set([0, 3, 5].includes(color) ? 0xececec : 0x17181a)
    }
    scene.environmentIntensity = dark ? 1.32 : 1.6
    edge.intensity = dark ? 4.2 : 1.95
    fill.intensity = dark ? 0.82 : 1.2
    if (gl) gl.toneMappingExposure = dark ? 1.03 : 1.12
  }
  function markerPosition(s: number) {
    const marks = s > 2.5 ? exploded : product.points
    host.querySelectorAll<HTMLElement>('[data-point]').forEach((el, i) => {
      const point = marks[i]
      if (!point) return
      const v = world.fromArray(point.xyz)
      if (s > 2.5) v.z += deltaZ * (i === 3 ? 0.38 : i === 4 ? 1 : 0)
      v.project(camera)
      el.style.left = MathUtils.clamp((v.x + 1) * 50, 5, 95) + '%'
      el.style.top = MathUtils.clamp((1 - v.y) * 50, 6, 94) + '%'
    })
  }
  const touches = new Map<number, number[]>()
  const clamp = MathUtils.clamp
  function wake() {
    active = true
    idle = performance.now()
    dirty = true
  }
  function act(action: Action) {
    wake()
    if (action === 'reset') {
      yaw = baseYaw
      pitch = basePitch
      panX = panY = 0
      zoom = 1
      active = false
      hoverX = hoverY = 0
    }
    if (['front', 'back', 'side', 'top'].includes(action)) {
      yaw = action === 'side' ? -Math.PI / 2 : action === 'back' ? Math.PI : 0
      pitch = action === 'top' ? 1.569 : 0
      panX = panY = 0
      zoom = 1
    }
    if (action === 'zoomIn' || action === 'zoomOut')
      zoom = clamp(zoom * (action === 'zoomIn' ? 1.22 : 1 / 1.22), 0.65, 3.8)
    if (action === 'left' || action === 'right') yaw += action === 'right' ? -0.34 : 0.34
    if (action === 'up' || action === 'down')
      pitch = clamp(pitch + (action === 'up' ? 0.23 : -0.23), -1.56, 1.56)
  }
  const opts = { signal: abort }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (live.story > 0.36 || e.button > 2) return
      wake()
      touches.set(e.pointerId, [e.clientX, e.clientY])
      canvas.setPointerCapture(e.pointerId)
    },
    opts,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (live.story > 0.36) return
      const pt = touches.get(e.pointerId)
      if (!pt && (e.pointerType !== 'mouse' || !gl || live.reduce)) return
      // The poster can be interactive for several seconds before the first draw.
      // Measure the displayed canvas here, independently of the render loop and its pixel ratio.
      const rect = canvas.getBoundingClientRect()
      const { width, height } = rect
      if (width <= 0 || height <= 0) return
      if (!pt) {
        dirty = true
        hoverX = clamp((e.clientX - rect.left) / width - 0.5, -0.5, 0.5)
        hoverY = clamp((e.clientY - rect.top) / height - 0.5, -0.5, 0.5)
        return
      }
      wake()
      const dx = e.clientX - pt[0],
        dy = e.clientY - pt[1]
      const second = [...touches.values()].find((v) => v !== pt)
      if (second) {
        const old = Math.hypot(pt[0] - second[0], pt[1] - second[1])
        zoom = clamp(
          (zoom * Math.hypot(e.clientX - second[0], e.clientY - second[1])) / Math.max(1, old),
          0.65,
          3.8,
        )
      } else if (live.pan || e.shiftKey || e.buttons === 2) {
        panX -= (2 * dx) / width
        panY += (2 * dy) / height
      } else {
        yaw -= (dx * 5) / width
        pitch = clamp(pitch + (dy * 3.4) / height, -1.56, 1.56)
      }
      pt[0] = e.clientX
      pt[1] = e.clientY
    },
    opts,
  )
  for (const event of ['pointercancel', 'pointerup', 'lostpointercapture'] as const)
    canvas.addEventListener(
      event,
      (e) => {
        touches.delete(e.pointerId)
        dirty = true
      },
      opts,
    )
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opts)
  function clearPointers() {
    touches.clear()
    hoverX = hoverY = 0
    dirty = true
  }
  window.addEventListener('blur', clearPointers, opts)
  document.addEventListener('visibilitychange', clearPointers, opts)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!live.large && !e.ctrlKey) return
      e.preventDefault()
      wake()
      zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0018), 0.65, 3.8)
    },
    { ...opts, passive: false },
  )
  const ro = new ResizeObserver(() => {
    dirty = true
  })
  ro.observe(host)
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    dirty = true
  })
  io.observe(host)
  abort.addEventListener(
    'abort',
    () => {
      ro.disconnect()
      io.disconnect()
    },
    { once: true },
  )
  function draw(time: number) {
    if (abort.aborted) return
    frameId = requestAnimationFrame(draw)
    if (!visible || document.hidden || live.paused) return
    const width = host.clientWidth,
      height = host.clientHeight
    if (width <= 0 || height <= 0) return
    const s = live.story
    const { dark, config, marks, large, reduce } = live
    const altered = keyOf(config) !== keyOf(original)
    const changed =
      dark !== lastDark ||
      config.color !== lastColor ||
      marks !== lastMarks ||
      s !== lastStory ||
      large !== lastLarge
    const nowLive =
      active || altered || s > 0.008 || marks || large || Boolean(gl && !reduce && time - idle > 3800)
    if (!nowLive) {
      if (show) ready(false)
      show = false
      return
    }
    const dt = Math.min(75, time - lastTime)
    const auto = Boolean(gl && !marks && !reduce && s === 0 && !touches.size && time - idle > 3500)
    if (show && !dirty && !changed && !auto && !wasMoving) return
    if (soft && dt < 39 && show) return
    if (dark !== lastDark || config.color !== lastColor) paint(config.color, dark)
    lastColor = config.color
    lastDark = dark
    lastMarks = marks
    lastLarge = large
    const smoothTo = reduce || soft || !show ? 1 : 1 - Math.exp(-dt * 0.016)
    const follow = !marks && !reduce && s === 0 ? 1 : 0
    const target =
      yaw + follow * (hoverX * 0.11 + (auto ? Math.sin((time - idle - 3500) * 0.00048) * 0.14 : 0))
    const targetP = clamp(pitch - follow * hoverY * 0.07, -1.569, 1.569)
    angle = lerp(angle, target, smoothTo)
    elevation = lerp(elevation, targetP, smoothTo)
    power = lerp(power, zoom, smoothTo)
    const moving =
      touches.size > 0 ||
      Math.abs(angle - target) + Math.abs(power - zoom) + Math.abs(elevation - targetP) > 0.0007 ||
      s !== lastStory
    let theta = angle,
      tilt = elevation,
      scale = power
    if (s > 0) {
      const a = smooth(s, 0, 1),
        b = smooth(s, 1, 2),
        c = smooth(s, 2, 3),
        end = smooth(s, 3.3, 3.98)
      theta = lerp(lerp(lerp(lerp(angle, -1.37, a), -0.18, b), -1.25, c), baseYaw, end)
      tilt = lerp(lerp(lerp(lerp(elevation, 0.39, a), 0.055, b), 0.21, c), basePitch, end)
      scale = lerp(power, 0.985, a) + 0.027 * (b - c)
      panX = panY = 0
      const separation = smooth(s, 2.05, 2.95) * (1 - smooth(s, 3.5, 3.95))
      if (lens) {
        lens.rotation.z = (b - c) * 0.71
        lens.position.z = (b - c) * 9
      }
      for (const part of pieces) {
        part.obj.position.copy(part.start)
        part.obj.position.z += part.z * separation
        part.obj.position.y += part.y * separation
      }
    } else if (lastStory > 0) {
      for (const part of pieces) part.obj.position.copy(part.start)
      if (lens) {
        lens.rotation.z = 0
        lens.position.z = 0
      }
    }
    scene.updateMatrixWorld()
    frameCamera(theta, tilt, scale, s, width / height)
    if (gl) {
      const ratio = Math.min(
        devicePixelRatio || 1,
        moving ? quality : 2,
        Math.sqrt(2300000 / (width * height)),
      )
      try {
        if (
          gl.getPixelRatio() !== ratio ||
          canvas.width !== Math.floor(width * ratio) ||
          canvas.height !== Math.floor(height * ratio)
        ) {
          gl.setDrawingBufferSize(width, height, ratio)
        }
        key.position.x = -3 + Math.sin(theta + s) * 1.2
        gl.render(scene, camera)
      } catch (error) {
        cancelAnimationFrame(frameId)
        onWebGLFailure(error)
        return
      }
      if (moving && dt > 31 && ++frames > 7) {
        quality = Math.max(0.76, quality - 0.22)
        frames = 0
      }
    } else soft!(camera, dark, width, height, moving)
    if (marks) markerPosition(s)
    lastTime = time
    lastStory = s
    wasMoving = moving
    dirty = false
    if (!show) ready(true)
    show = true
  }
  progress(100)
  frameId = requestAnimationFrame(draw)
  return act
}
