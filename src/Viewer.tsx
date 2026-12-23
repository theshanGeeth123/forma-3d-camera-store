import { useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import {
  Box,
  ChevronDown,
  CircleDot,
  Hand,
  Images,
  Maximize2,
  Minus,
  Plus,
  Rotate3D,
  RotateCcw,
  X,
} from 'lucide-react'
import { byId, preview, type Hotspot, type Config } from './catalog'
import { Icon, Modal } from './ui'
import { useShop } from './store'
import type { Live, Action } from './engine'

type Props = { cfg: Config; hero?: boolean; story?: RefObject<number>; phase?: number; full?: boolean }
const angles = ['Front', 'Back', 'Side', 'Top'] as const
export function Viewer({ cfg, hero = false, story, phase = 0, full = false }: Props) {
  const p = byId[cfg.id],
    dark = useShop((s) => s.dark)
  const [expand, setExpand] = useState(false),
    [photo, setPhoto] = useState(0),
    [marks, setMarks] = useState(false)
  const [pan, setPan] = useState(false),
    [points, setPoints] = useState<Hotspot[]>([]),
    [selected, setSelected] = useState(-1)
  const [compat, enableCompat] = useState(false)
  const [progress, setProgress] = useState(0),
    [failed, fail] = useState(false),
    [renderedKey, setRenderedKey] = useState(''),
    [views, showViews] = useState(false)
  const ref = useRef<HTMLDivElement>(null),
    act = useRef<((a: Action) => void) | undefined>(undefined)
  const markers = phase === 3 || (!phase && marks)
  const live = useRef<Live>({
    config: cfg,
    dark,
    large: full,
    marks: markers,
    pan,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    get story() {
      return story?.current || 0
    },
  })
  Object.assign(live.current, {
    dark,
    config: cfg,
    marks: markers,
    pan,
    large: full,
    paused: expand || !!photo,
  })
  const active = phase === 3 ? points : p.points
  const key = p.id + '/' + cfg.lens + '/' + compat
  // A replacement canvas is transparent until its own first frame is complete.
  const show = renderedKey === key && !failed
  useEffect(() => {
    setSelected(-1)
    setPan(false)
    setMarks(false)
    setPhoto(0)
    showViews(false)
  }, [phase, key])
  useEffect(() => {
    setPhoto(0)
  }, [cfg.color])
  useEffect(() => {
    const host = ref.current!
    if (!host) return
    const abort = new AbortController()
    const canvas = host.querySelector('canvas')!
    const switchToSoftware = (error: unknown) => {
      if (abort.signal.aborted) return
      if (error instanceof Error) console.warn('Switching to software 3D rendering', error)
      setRenderedKey('')
      enableCompat(true)
    }
    canvas.addEventListener('webglcontextlost', switchToSoftware, { signal: abort.signal })
    fail(false)
    setProgress(0)
    setRenderedKey('')
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        import('./engine')
          .then(async (engine) => {
            if (abort.signal.aborted) return
            setPoints(engine.exploded)
            const action = await engine.mount(
              host,
              live.current,
              abort.signal,
              setProgress,
              (visible) => setRenderedKey(visible ? key : ''),
              compat,
              switchToSoftware,
            )
            if (!abort.signal.aborted) act.current = action
          })
          .catch((e) => {
            if (!abort.signal.aborted) {
              console.error(e)
              fail(true)
            }
          })
      },
      { rootMargin: '280px' },
    )
    io.observe(host)
    return () => {
      abort.abort()
      io.disconnect()
      act.current = undefined
    }
  }, [key])
  const command = (a: Action) => {
    setPhoto(0)
    showViews(false)
    setSelected(-1)
    if (a === 'reset') {
      setPan(false)
      setMarks(false)
    }
    act.current?.(a)
  }
  const ready = progress === 100 && !failed
  const hint = pan ? 'Drag to pan' : 'Drag to rotate'
  return (
    <div
      className={
        'viewer ' + (hero ? 'hero-view ' : '') + (full ? 'large-view ' : '') + (phase ? 'in-story' : '')
      }
    >
      <div className="frame" ref={ref}>
        <i className="contact-shadow" />
        <img
          key={p.id + photo}
          fetchPriority={hero ? 'high' : 'auto'}
          className={'poster ' + (show && !photo ? 'hidden' : '')}
          src={photo === 2 ? '/still/' + p.id + '.webp' : preview(p.id)}
          alt={p.name + (photo === 2 ? ' rear' : '') + ' studio view'}
        />
        <canvas
          key={key}
          inert={!!photo}
          tabIndex={phase || photo || !ready ? -1 : 0}
          className={(show && !photo ? 'rendered ' : '') + (pan ? 'pan' : '')}
          aria-label={p.name + ' interactive 3D. Arrow keys rotate, plus or minus zoom, zero resets.'}
          onKeyDown={(e) => {
            const map: Record<string, Action> = {
              ArrowRight: 'right',
              ArrowLeft: 'left',
              ArrowUp: 'up',
              ArrowDown: 'down',
              '+': 'zoomIn',
              '=': 'zoomIn',
              '-': 'zoomOut',
              '0': 'reset',
            }
            if (map[e.key]) {
              e.preventDefault()
              command(map[e.key])
            }
          }}
        />
        {markers &&
          !photo &&
          ready &&
          active.map((m, i) => (
            <button
              key={i}
              data-point={i}
              aria-label={m.title}
              aria-pressed={selected === i}
              className="hotspot"
              onClick={() => setSelected(i === selected ? -1 : i)}
            >
              {i + 1}
            </button>
          ))}
        {markers && active[selected] && (
          <div className="annotation">
            <Icon label="Hide annotation" onClick={() => setSelected(-1)}>
              <X />
            </Icon>
            <strong>{active[selected].title}</strong>
            <p>{active[selected].text}</p>
          </div>
        )}
        {!ready && (
          <div className="loading" role="status">
            {failed ? (
              '3D unavailable · Studio still'
            ) : (
              <>
                Loading model · {progress}%<b style={{ width: progress + '%' }} />
              </>
            )}
          </div>
        )}
      </div>
      {!phase && (
        <>
          {!hero && (
            <div className="model-switch">
              <button
                aria-pressed={!photo}
                onClick={() => {
                  setPhoto(0)
                  act.current?.('live')
                }}
              >
                <Box />
                3D
              </button>
              <button
                aria-pressed={!!photo}
                onClick={() => {
                  setMarks(false)
                  setSelected(-1)
                  setPhoto(1)
                }}
              >
                <Images />
                Photos
              </button>
            </div>
          )}
          {photo !== 0 ? (
            <div className="tools photo-tools">
              <button className="text" aria-pressed={photo === 1} onClick={() => setPhoto(1)}>
                Front
              </button>
              <button className="text" aria-pressed={photo === 2} onClick={() => setPhoto(2)}>
                Rear
              </button>
              <small>Standard kit & finish</small>
            </div>
          ) : (
            <div className="tools">
              <div className="angle-menu">
                <button
                  className="text drag-hint"
                  aria-expanded={views}
                  aria-label="Viewing angles"
                  onClick={() => showViews(!views)}
                >
                  <Rotate3D />
                  <span>{hint}</span>
                  <ChevronDown size={13} />
                </button>
                {views && (
                  <div className="angles">
                    {angles.map((a) => (
                      <button key={a} onClick={() => command(a.toLowerCase() as Action)}>
                        {a} view
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <i />
              {!hero && (
                <>
                  <Icon
                    label="Show information points"
                    aria-pressed={marks}
                    onClick={() => {
                      setSelected(-1)
                      setMarks(!marks)
                    }}
                  >
                    <CircleDot />
                  </Icon>
                  <Icon label="Pan mode" aria-pressed={pan} onClick={() => setPan(!pan)}>
                    <Hand />
                  </Icon>
                </>
              )}
              <Icon label="Zoom out" onClick={() => command('zoomOut')}>
                <Minus />
              </Icon>
              <Icon label="Zoom in" onClick={() => command('zoomIn')}>
                <Plus />
              </Icon>
              <Icon label="Reset view" onClick={() => command('reset')}>
                <RotateCcw />
              </Icon>
              {!full && (
                <Icon label="Full-screen inspection" onClick={() => setExpand(true)}>
                  <Maximize2 />
                </Icon>
              )}
            </div>
          )}
        </>
      )}
      {/* Keep the full-screen canvas independent of the inline viewer's size and pointer rules. */}
      {expand &&
        createPortal(
          <Modal title={p.name + ' · 3D inspection'} kind="fullscreen" dismiss={() => setExpand(false)}>
            <Viewer cfg={cfg} full />
          </Modal>,
          document.body,
        )}
    </div>
  )
}
