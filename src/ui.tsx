import { useEffect, useRef, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  Scale,
  Star,
  X,
} from 'lucide-react'
import { byId, configuration, finishes, type Product, type Config } from './catalog'
import { useShop, close } from './store'
export function Icon({
  label,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} title={label} className={'icon ' + className} {...props}>
      {children}
    </button>
  )
}
export function Modal({
  title,
  children,
  kind = '',
  dismiss = close,
}: {
  title: string
  children: ReactNode
  kind?: string
  dismiss?: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = previous
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={kind}
      data-lenis-prevent=""
      onClick={(e) => {
        if (e.target === ref.current) dismiss()
      }}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      aria-label={title}
    >
      <div
        className="dialog-body"
        onClick={(e) => {
          if (e.target instanceof Element && e.target.closest('a[href^="/"]')) dismiss()
        }}
      >
        <div className="modal-head">
          <strong>{title}</strong>
          <Icon label="Close" onClick={dismiss}>
            <X />
          </Icon>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Steps({
  i,
  n,
  go,
  label = 'slide',
}: {
  i: number
  n: number
  go: (v: number) => void
  label?: string
}) {
  return (
    <div className="steps">
      <Icon label={'Previous ' + label} onClick={() => go((i + n - 1) % n)}>
        <ChevronLeft />
      </Icon>
      <Icon label={'Next ' + label} onClick={() => go((i + 1) % n)}>
        <ChevronRight />
      </Icon>
      <span>{String(i + 1).padStart(2, '0')}</span>
      <i>
        <b style={{ width: ((i + 1) * 100) / n + '%' }} />
      </i>
      <span>{String(n).padStart(2, '0')}</span>
    </div>
  )
}
export function Quantity({ n, change, max }: { n: number; change: (v: number) => void; max: number }) {
  return (
    <div className="qty">
      <Icon label="Decrease quantity" disabled={n === 1} onClick={() => change(n - 1)}>
        <Minus />
      </Icon>
      {n}
      <Icon label="Increase quantity" disabled={n >= max} onClick={() => change(n + 1)}>
        <Plus />
      </Icon>
    </div>
  )
}
export function Chosen({ id }: { id: string }) {
  const active = useShop((s) => s.saved.includes(id))
  return (
    <Icon
      label={active ? 'Remove from wishlist' : 'Save to wishlist'}
      className={active ? 'saved' : ''}
      aria-pressed={active}
      onClick={() => useShop.getState().save(id)}
    >
      <Heart fill={active ? 'currentColor' : 'none'} />
    </Icon>
  )
}
export function Compare({ id }: { id: string }) {
  const selected = useShop((s) => s.compare.includes(id)),
    n = useShop((s) => s.compare.length)
  return (
    <div className="row">
      <button className="text" aria-pressed={selected} onClick={() => useShop.getState().versus(id)}>
        {selected ? <Check /> : <Scale />}
        {selected ? 'In comparison' : 'Compare'}
      </button>
      {n > 0 && (
        <Link to="/compare" className="text">
          View ({n}) <ArrowUpRight />
        </Link>
      )}
    </div>
  )
}
export function useConfig(id: string) {
  const value = useShop((s) => s.choices[id])
  return value || configuration(byId[id])
}
export function Finish({ cfg, compact = false }: { cfg: Config; compact?: boolean }) {
  const p = byId[cfg.id],
    change = useShop((s) => s.change)
  return (
    <div className={'finish' + (compact ? ' small' : '')}>
      {!compact && (
        <div>
          <strong>Finish</strong>
          <span>{finishes[cfg.color][0]}</span>
        </div>
      )}
      <div className="swatches" role="group" aria-label={p.name + ' finishes'}>
        {[...p.colors]
          .sort((a, b) => a - b)
          .map((c) => (
            <button
              type="button"
              title={finishes[c][0]}
              key={c}
              onClick={() => change({ ...cfg, color: c })}
              aria-pressed={c === cfg.color}
              aria-label={finishes[c][0]}
            >
              <i style={{ backgroundColor: finishes[c][1] }} />
            </button>
          ))}
      </div>
    </div>
  )
}
export function Status({ p }: { p: Product }) {
  return (
    <div className="status">
      <span>
        <Star size={14} fill="currentColor" />
        {p.rating.toFixed(1)}
      </span>
      <span>{p.stock > 3 ? 'In stock' : p.stock + ' left'}</span>
    </div>
  )
}
export function Heading({
  title,
  subtitle,
  link,
  label,
}: {
  title: string
  subtitle?: string
  link?: string
  label?: string
}) {
  return (
    <div className="heading">
      <div>
        {subtitle && <div className="eyebrow">{subtitle}</div>}
        <h2>{title}</h2>
      </div>
      {link && (
        <Link className="text more" to={link}>
          {label}
          <ArrowUpRight />
        </Link>
      )}
    </div>
  )
}
export function Empty({
  title,
  body,
  link = '/shop',
  action = 'Explore the shop',
}: {
  title: string
  body: string
  link?: string
  action?: string
}) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{body}</p>
      <Link to={link} className="btn">
        {action}
        <ArrowUpRight />
      </Link>
    </div>
  )
}
export function PageTitle({ title, tag, children }: { title: string; tag: string; children?: ReactNode }) {
  return (
    <div className="page-title">
      <div className="eyebrow">{tag}</div>
      <h1>{title}</h1>
      {children}
    </div>
  )
}
