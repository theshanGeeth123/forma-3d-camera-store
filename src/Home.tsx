import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, ArrowUpRight, Box, ChevronDown } from 'lucide-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  byId,
  featured,
  gallery,
  imageOf,
  money,
  preview,
  products,
  unitPrice,
  type Config,
} from './catalog'
import { Add, Departments, Grid, LensSelect, Photos } from './Products'
import { useConfig, Steps, Finish, Heading } from './ui'
import { Viewer } from './Viewer'
import { Newsletter } from './Services'
gsap.registerPlugin(ScrollTrigger)
const highlights = [
  [
    ['61', 'MP', 'Full-frame sensor', '61 megapixels on a 36 × 24 mm sensor.'],
    ['8K', '30p', 'Video recording', 'Record 8K at 30 frames per second.'],
    ['5', 'Axis', 'Stabilization', 'Five-axis in-body image stabilization.'],
  ],
  [
    ['45', 'MP', 'Stacked sensor', 'A fast 45 MP stacked sensor.'],
    ['8K', '60p', 'Video recording', 'Full resolution at 60 frames per second.'],
    ['8', 'Stops', 'Stabilization', 'Up to eight stops of vibration compensation.'],
  ],
  [
    ['26', 'MP', 'APS-C sensor', 'An APS-C sensor in a compact body.'],
    ['4K', '60p', 'Video recording', '4K video at 60 frames per second.'],
    ['5', 'Axis', 'Stabilization', 'Five-axis stabilization for handheld work.'],
  ],
]
const chapters = [
  ['', '', ''],
  [
    'Precision engineering',
    'Built for touch.',
    'A knurled shutter dial, a deep textured grip and a machined top plate. Find the next setting without lifting your eye from the finder.',
  ],
  [
    'Optical technology',
    'Inside the glass.',
    'Turn the focus ring to shift the optical group. A curved aperture shapes the light that falls on the sensor.',
  ],
  ['Internal engineering', 'Piece by piece.', 'Select a marker to explore the parts of the F system.'],
  [
    'Product collection',
    'One system.',
    'Pair a body with the glass you need, from wide interiors to a distant ridge.',
  ],
]
const chapterBreaks = [0.36, 1.53, 2.52, 3.51]
const lastChapter = chapters.length - 1

function HeroCopy({ index, cfg }: { index: number; cfg: Config }) {
  const p = byId[cfg.id]
  return (
    <div className="hero-copy appear" key={cfg.id}>
      <div className="headline">
        <div className="eyebrow">{index === 2 ? 'Compact mirrorless' : 'Full-frame mirrorless'}</div>
        <h1>{p.name}</h1>
        <div className="hero-price">
          {money(unitPrice(cfg))}
          <span>with {byId[cfg.lens].name.slice(2)}</span>
        </div>
      </div>
      <div className="hero-purchase">
        <div className="highlights">
          {highlights[index].map(([value, unit, label, tip]) => (
            <button key={label} aria-label={tip} onClick={(e) => e.currentTarget.focus()}>
              <strong>
                {value}
                <em>{unit}</em>
              </strong>
              <span>{label}</span>
              <i role="tooltip">{tip}</i>
            </button>
          ))}
        </div>
        <Finish cfg={cfg} />
        <div className="row hero-actions">
          <Add cfg={cfg} />
          <Link className="btn outline" to={'/product/' + cfg.id}>
            View details
            <ArrowUpRight />
          </Link>
        </div>
      </div>
    </div>
  )
}
function Intro() {
  const [index, select] = useState(0),
    cfg = useConfig(featured[index])
  const [phase, setPhase] = useState(0),
    root = useRef<HTMLElement>(null),
    progress = useRef(0)
  const [label, title, body] = chapters[phase]
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    const el = root.current!
    const st = ScrollTrigger.create({
      trigger: el,
      start: () => 'top ' + getComputedStyle(document.documentElement).getPropertyValue('--nav').trim(),
      end: () => '+=' + (el.offsetHeight - el.firstElementChild!.clientHeight),
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const s = self.progress * lastChapter
        const step = chapterBreaks.filter((at) => s >= at).length
        progress.current = reduce ? step : s
        setPhase(step)
        const distance = Math.min(...chapterBreaks.map((at) => Math.abs(s - at)))
        el.style.setProperty('--fade', String(reduce ? 1 : 0.76 + 0.24 * Math.min(1, distance * 7)))
      },
    })
    return () => st.kill()
  }, [reduce])
  const jump = (n: number) => {
    const el = root.current!
    const stageHeight = el.firstElementChild!.clientHeight
    const start =
      window.scrollY +
      el.getBoundingClientRect().top -
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav'))
    const target =
      n > lastChapter ? start + el.offsetHeight : start + (n * (el.offsetHeight - stageHeight)) / lastChapter
    window.dispatchEvent(new CustomEvent('forma-scroll', { detail: target }))
  }
  return (
    <section ref={root} className="narrative" aria-label="Interactive camera collection">
      <div className={'pinned stage-' + phase}>
        <div className="hero-layout">
          {phase === 0 ? (
            <HeroCopy index={index} cfg={cfg} />
          ) : (
            <div className="chapter" key={phase}>
              <div className="eyebrow">{label}</div>
              <h2>{title}</h2>
              <p>{body}</p>
              {phase === lastChapter && (
                <Link to="/shop" className="btn">
                  Shop the collection <ArrowRight />
                </Link>
              )}
            </div>
          )}
          <Viewer cfg={cfg} hero story={progress} phase={phase} />
          {phase === 0 ? (
            <div className="hero-steps">
              <Steps i={index} n={featured.length} go={select} label="camera" />
            </div>
          ) : (
            <div className="hero-steps">
              <Steps
                i={phase}
                n={chapters.length}
                go={(n) => jump(phase === lastChapter && n === 0 ? chapters.length : n)}
                label="chapter"
              />
            </div>
          )}
          <button className="explore" onClick={() => jump(phase + 1)}>
            {phase ? 'Continue' : 'Scroll to explore'}
            <ArrowDown />
          </button>
          {phase > 0 && (
            <button className="skip text" onClick={() => jump(chapters.length)}>
              To collection <ChevronDown />
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
export function Kit({ showroom = false }: { showroom?: boolean }) {
  const [id, setId] = useState('x1'),
    cfg = useConfig(id)
  const list = products.filter((p) => showroom || p.defaultLens)
  return (
    <section className="kit">
      <Viewer cfg={cfg} />
      <div className="kit-body">
        <div className="eyebrow">{showroom ? 'Interactive showroom' : 'The F system'}</div>
        {showroom ? <h1>Explore in 3D</h1> : <h2>Build your kit</h2>}
        <label>
          {showroom ? 'Equipment' : 'Camera body'}
          <select value={id} onChange={(e) => setId(e.target.value)}>
            {list.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <LensSelect cfg={cfg} />
        <Finish cfg={cfg} />
        <div className="between">
          <strong className="price">{money(unitPrice(cfg))}</strong>
          <Add cfg={cfg} />
        </div>
        <Link className="text" to={'/product/' + id}>
          Explore {byId[id].name}
          <ArrowUpRight />
        </Link>
      </div>
    </section>
  )
}
export function Showroom() {
  return (
    <main className="wrap page">
      <Kit showroom />
      <p className="fine">
        Drag to turn. Hold Shift and drag to pan. Use the arrow keys to rotate, + / − to zoom and 0 to
        reset. In full screen you can pinch or scroll to zoom.
      </p>
    </main>
  )
}
const quotes = [
  [
    '“I took the X1 and the 35 across Lisbon for a week. One small bag, a spare battery, and no reason to head back before dark.”',
    'Maya Chen',
    'Travel photographer',
  ],
  [
    '“We had six bottles, four different labels and one morning. The studio team already had the first lighting setup waiting.”',
    'Jules Park',
    'Art director',
  ],
  [
    '“At f/1.4 the light from a single window was enough. I got to spend the whole sitting talking to the person in front of me.”',
    'Elena Flores',
    'Portrait photographer',
  ],
]
function Quotes() {
  const [i, next] = useState(0)
  return (
    <section className="wrap quotes section">
      <div className="eyebrow">From the community</div>
      <div key={i} className="appear">
        <blockquote>{quotes[i][0]}</blockquote>
        <strong>{quotes[i][1]}</strong>
        <p>{quotes[i][2]} · Illustrative testimonial</p>
      </div>
      <Steps i={i} n={3} go={next} label="testimonial" />
    </section>
  )
}
export function Home() {
  return (
    <main>
      <Intro />
      <section className="wrap section reveal" id="collection">
        <Heading title="Featured collection" subtitle="Selected equipment" link="/shop" label="Shop all" />
        <Grid ids={['x1', '85', 'd7', 'glide']} />
      </section>
      <section className="wrap section reveal">
        <Heading title="Shop by category" link="/categories" label="All categories" />
        <Departments />
      </section>
      <div className="show-banner reveal">
        <div className="wrap">
          <div>
            <div className="eyebrow">Interactive showroom</div>
            <h2>
              Every angle.
              <br />
              Every detail.
            </h2>
            <Link to="/showroom" className="btn">
              <Box />
              Enter showroom
            </Link>
          </div>
          <img alt="Forma F series 85mm lens" loading="lazy" src={preview('85')} />
        </div>
      </div>
      <section className="wrap section reveal">
        <Heading title="Field notes" subtitle="Photography" link="/gallery" label="Visit the gallery" />
        <Photos items={gallery.filter((pic) => ['portrait', 'landscape', 'street2'].includes(pic.id))} />
      </section>
      <section className="wrap section reveal">
        <Heading title="Best sellers" link="/shop?sort=rating" label="Top rated" />
        <Grid ids={['air', 'zoom', 'trek', 'beam']} />
      </section>
      <div className="wrap section reveal">
        <Kit />
      </div>
      <section className="studio-banner reveal">
        <img loading="lazy" src={imageOf('studio')} alt="White cyclorama and lighting equipment" />
        <div className="wrap">
          <div className="eyebrow">Forma studio</div>
          <h2>Room to create.</h2>
          <p>Book a portrait session or take the daylight studio for your own production.</p>
          <div className="row">
            <Link to="/booking" className="btn">
              Book a session <ArrowUpRight />
            </Link>
            <Link className="btn outline" to="/studio">
              Studio services
            </Link>
          </div>
        </div>
      </section>
      <Quotes />
      <Newsletter />
    </main>
  )
}
