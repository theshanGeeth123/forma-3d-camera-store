import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Printer, Trash2 } from 'lucide-react'
import { byId, finishes, keyOf, money, preview, services, total, unitPrice, type Line } from './catalog'
import { Empty, Icon, Modal, PageTitle, Quantity } from './ui'
import { Identity, useSubmit, type Person } from './Services'
import { api, close, tell, useShop } from './store'
const variant = (line: Line) => finishes[line.color][0] + (line.lens ? ' · ' + byId[line.lens].name : '')
function Lines({ lines, editable = false }: { lines: Line[]; editable?: boolean }) {
  const update = useShop((s) => s.quantity)
  return (
    <div className="lines">
      {lines.map((l) => {
        const p = byId[l.id],
          id = keyOf(l)
        return (
          <div key={id} className="line">
            <Link
              to={'/product/' + l.id}
              onClick={() => {
                useShop.getState().change({ id: l.id, lens: l.lens, color: l.color })
                close()
              }}
            >
              <img src={preview(l.id)} alt={p.name} />
            </Link>
            <div>
              <div className="between">
                <strong>{p.name}</strong>
                <strong>{money(l.qty * unitPrice(l))}</strong>
              </div>
              <p>
                <span style={{ backgroundColor: finishes[l.color][1] }} />
                {variant(l)}
                {!editable && ' × ' + l.qty}
              </p>
              {editable && (
                <div className="between">
                  <Quantity n={l.qty} max={p.stock} change={(v) => update(id, v)} />
                  <Icon label={'Remove ' + p.name} onClick={() => update(id, 0)}>
                    <Trash2 />
                  </Icon>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
function Total({ lines }: { lines: Line[] }) {
  return (
    <div className="totals">
      <div className="between">
        <span>Standard shipping</span>Included
      </div>
      <div className="between">
        <strong>Total · USD</strong>
        <strong>{money(total(lines))}</strong>
      </div>
    </div>
  )
}
export function Bag({ drawer = false }: { drawer?: boolean }) {
  const lines = useShop((s) => s.lines)
  const body = lines.length ? (
    <div className={drawer ? 'drawer-cart' : 'split'}>
      <Lines lines={lines} editable />
      <div className="summary bag-summary">
        {!drawer && <h2>Order summary</h2>}
        <Total lines={lines} />
        <Link className="btn" to="/checkout">
          Checkout <ArrowRight />
        </Link>
        {drawer ? (
          <Link className="btn outline" to="/cart">
            View bag
          </Link>
        ) : (
          <Link className="btn outline" to="/shop">
            Continue shopping
          </Link>
        )}
      </div>
    </div>
  ) : (
    <Empty title="Your bag is empty" body="Explore cameras, lenses and studio equipment." />
  )
  return drawer ? (
    <Modal kind="drawer" title={'Shopping bag (' + lines.reduce((n, l) => n + l.qty, 0) + ')'}>
      {body}
    </Modal>
  ) : (
    <main className="wrap page">
      <PageTitle title="Shopping bag" tag="Your kit" />
      {body}
    </main>
  )
}
export function Checkout() {
  const { state } = useLocation(),
    direct: Line | undefined = state?.direct
  const cart = useShop((s) => s.lines)
  const [shipping, ship] = useState('ship'),
    [ordered, keep] = useState<Line[]>([]),
    [person, set] = useState<Person>({})
  const { error, send, pending, receipt } = useSubmit()
  const lines = direct ? [direct] : cart
  useEffect(() => {
    api<Records>('account')
      .then((data) => set(data.records.find((x) => x.kind === 'profile')?.data || {}))
      .catch(() => {})
  }, [])
  return (
    <main className="wrap page">
      <PageTitle tag="Demo order" title={receipt ? 'Order confirmed' : 'Checkout'} />
      {receipt ? (
        <div className="split">
          <div className="success">
            <div className="eyebrow">{receipt}</div>
            <h2>Thank you.</h2>
            <p>
              Your demonstration receipt is saved in your account. No payment has been taken and no items
              will be shipped.
            </p>
            <div className="row">
              <Link to="/account" className="btn">
                Order history <ArrowRight />
              </Link>
              <button className="btn outline" onClick={() => window.print()}>
                <Printer />
                Print
              </button>
            </div>
          </div>
          <aside className="summary">
            <Lines lines={ordered} />
            <Total lines={ordered} />
          </aside>
        </div>
      ) : !lines.length ? (
        <Empty title="Your bag is empty" body="Select equipment to begin." />
      ) : (
        <div className="split">
          <form
            className="fields"
            onSubmit={(e) =>
              send(e, 'order', { delivery: shipping, lines }, () => {
                keep(lines)
                if (!direct) useShop.setState({ lines: [] })
                window.scrollTo(0, 0)
              })
            }
          >
            <h3>Contact details</h3>
            <Identity person={person} />
            <fieldset>
              <legend>Delivery</legend>
              <div className="tabs">
                {['ship', 'collect'].map((v) => (
                  <button type="button" key={v} aria-pressed={shipping === v} onClick={() => ship(v)}>
                    {v === 'ship' ? 'Standard shipping' : 'Studio collection'}
                  </button>
                ))}
              </div>
            </fieldset>
            {shipping === 'ship' ? (
              <>
                <label>
                  Shipping address
                  <textarea
                    name="address"
                    autoComplete="street-address"
                    rows={3}
                    required
                    minLength={10}
                    maxLength={350}
                    placeholder="Street, city, postal code and country"
                  />
                </label>
              </>
            ) : (
              <p>Collect your equipment at the studio with your order number.</p>
            )}
            <div className="demo">
              <strong>Demo payment</strong>
              <p>Use sample details. No card, payment, delivery or email is involved.</p>
            </div>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="btn" disabled={pending}>
              {pending ? 'Recording…' : 'Place demo order · ' + money(total(lines))}
              <ArrowRight />
            </button>
          </form>
          <aside className="summary">
            <h3>Order summary</h3>
            <Lines lines={lines} />
            <Total lines={lines} />
          </aside>
        </div>
      )}
    </main>
  )
}
type Records = {
  records: {
    kind: string
    id: string
    created: string
    data: Person & { topic?: string; message?: string; lines?: Line[]; total?: number; delivery?: string }
  }[]
  bookings: { code: string; service: string; day: string; time: string; notes: string }[]
}
export function Account() {
  const [data, set] = useState<Records>(),
    [failure, fail] = useState(''),
    [confirm, ask] = useState('')
  const { send, pending, error } = useSubmit()
  function load() {
    fail('')
    api<Records>('account')
      .then(set)
      .catch((e) => fail(e.message))
  }
  useEffect(load, [])
  const profile = data?.records.find((r) => r.kind === 'profile')?.data
  const subscription = data?.records.find((r) => r.kind === 'newsletter')?.data
  const history = data?.records.filter((r) => ['contact', 'order'].includes(r.kind))
  return (
    <main className="wrap page">
      <PageTitle title={profile ? 'Hello, ' + profile.name : 'My account'} tag="Forma studio" />
      {failure ? (
        <div className="empty">
          <p>{failure}</p>
          <button className="btn" onClick={load}>
            Try again
          </button>
        </div>
      ) : !data ? (
        <p>Loading your account…</p>
      ) : (
        <div className="split account">
          <div>
            <h2>Studio bookings</h2>
            {!data.bookings.length && (
              <p>
                No studio reservations yet.{' '}
                <Link className="inline" to="/booking">
                  Book a session
                </Link>
              </p>
            )}
            {data.bookings.map((b) => (
              <div className="reservation" key={b.code}>
                <h3>{services.find((s) => s.id === b.service)?.name}</h3>
                <p>
                  {b.day} · {b.time} UTC · {b.code}
                </p>
                {b.notes && <p>{b.notes}</p>}
                {confirm === b.code ? (
                  <div className="row">
                    <button
                      className="text"
                      onClick={async () => {
                        try {
                          await api('cancel', { code: b.code })
                          ask('')
                          load()
                          tell('Booking cancelled')
                        } catch (e) {
                          tell((e as Error).message)
                        }
                      }}
                    >
                      Confirm cancellation
                    </button>
                    <button className="text" onClick={() => ask('')}>
                      Keep booking
                    </button>
                  </div>
                ) : (
                  <button className="text" onClick={() => ask(b.code)}>
                    Cancel booking
                  </button>
                )}
              </div>
            ))}
            <h2>Orders & enquiries</h2>
            {!history?.length && <p>Demo receipts and messages will appear here.</p>}
            {history?.map((r) => (
              <details key={r.id}>
                <summary>
                  {r.kind === 'order' ? 'Order · ' + money(r.data.total!) : r.data.topic} · {r.id}
                </summary>
                <p>
                  {new Date(r.created).toLocaleDateString()} · {r.data.email}
                </p>
                {r.data.lines ? (
                  <>
                    <Lines lines={r.data.lines} />
                    <p>
                      {r.data.delivery === 'collect' ? 'Studio collection' : 'Standard delivery'} · Demo
                      order
                    </p>
                  </>
                ) : (
                  <p>{r.data.message}</p>
                )}
              </details>
            ))}
          </div>
          <aside className="summary">
            <form
              className="fields"
              onSubmit={(e) =>
                send(e, 'profile', {}, () => {
                  load()
                  tell('Profile saved')
                })
              }
            >
              <h3>Profile</h3>
              <p>Save sample contact details for your next demo checkout.</p>
              <Identity person={profile} />
              {error && <p role="alert">{error}</p>}
              <button disabled={pending} className="btn">
                Save details
              </button>
            </form>
            {subscription && (
              <div className="reservation">
                <h3>Studio letter</h3>
                <p>{subscription.email}</p>
                <button
                  className="text"
                  onClick={async () => {
                    try {
                      await api('unsubscribe', {})
                      load()
                      tell('Unsubscribed')
                    } catch (e) {
                      tell((e as Error).message)
                    }
                  }}
                >
                  Unsubscribe
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  )
}
