import { useState, useEffect, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { gallery, genres, imageOf, money, services, slots } from './catalog'
import { api, open } from './store'
import { Icon, Modal, PageTitle, Steps } from './ui'
import { Photos } from './Products'
import captions from './captions.json'

export function Gallery() {
  const [genre, pick] = useState('All')
  return (
    <main className="wrap page">
      <PageTitle tag="Field notes" title="Photography gallery">
        <p>
          Ten frames on light, timing and perspective. Open a photograph to see the full composition and
          artist credit.
        </p>
      </PageTitle>
      <div className="tabs">
        {['All', ...genres].map((name) => (
          <button key={name} aria-pressed={name === genre} onClick={() => pick(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className="gallery-grid">
        <Photos items={gallery.filter((x) => genre === 'All' || x.genre === genre)} />
      </div>
    </main>
  )
}
export function Lightbox({ id }: { id: string }) {
  const i = gallery.findIndex((x) => x.id === id),
    photo = gallery[i]
  const go = (n: number) => open('photo', gallery[(n + gallery.length) % gallery.length].id)
  useEffect(() => {
    function arrow(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') go(i - 1)
      if (e.key === 'ArrowRight') go(i + 1)
    }
    window.addEventListener('keydown', arrow)
    return () => window.removeEventListener('keydown', arrow)
  }, [i])
  return (
    <Modal kind="fullscreen lightbox" title={photo.genre + ' / ' + photo.title}>
      <img className="appear" key={id} alt={photo.description} src={imageOf(id)} />
      <div className="between">
        <div>
          <p>{photo.description}</p>
          <a target="_blank" rel="noreferrer" className="text" href={photo.source}>
            {photo.credit} · Unsplash
            <ArrowUpRight />
          </a>
        </div>
        <Steps i={i} n={gallery.length} go={go} label="photo" />
      </div>
    </Modal>
  )
}
export function useSubmit() {
  const [pending, busy] = useState(false),
    [error, fail] = useState(''),
    [receipt, done] = useState('')
  async function send(
    e: FormEvent<HTMLFormElement>,
    action: string,
    extra: object = {},
    success?: (id: string) => void,
  ) {
    e.preventDefault()
    if (pending) return
    busy(true)
    fail('')
    const values = Object.fromEntries(new FormData(e.currentTarget))
    try {
      const result = await api(action, { ...values, ...extra })
      done(result.id || 'Saved')
      success?.(result.id)
    } catch (e) {
      fail((e as Error).message)
    } finally {
      busy(false)
    }
  }
  return { pending, error, receipt, send, clear: () => done('') }
}
export type Person = { email?: string; name?: string }
export function Identity({ person = {} }: { person?: Person }) {
  return (
    <>
      <label>
        Full name
        <input
          name="name"
          autoComplete="name"
          minLength={2}
          maxLength={80}
          required
          defaultValue={person.name}
        />
      </label>
      <label>
        Email address
        <input
          name="email"
          type="email"
          autoComplete="email"
          maxLength={180}
          required
          defaultValue={person.email}
        />
      </label>
    </>
  )
}
export function Confirmation({ title, code, body }: { title: string; code: string; body: string }) {
  return (
    <div className="empty success" role="status">
      <Check />
      <div className="eyebrow">{code}</div>
      <h2>{title}</h2>
      <p>{body}</p>
      <Link to="/account" className="btn">
        View my account
        <ArrowRight />
      </Link>
    </div>
  )
}
export function Newsletter() {
  const { receipt, pending, error, send } = useSubmit()
  return (
    <section className="newsletter">
      <div className="wrap between">
        <div>
          <h2>Studio letter</h2>
          <p>New equipment, studio openings and monthly field notes.</p>
        </div>
        {receipt ? (
          <div role="status" className="text">
            <Check />
            Subscription saved in your account.
          </div>
        ) : (
          <form onSubmit={(e) => send(e, 'newsletter')}>
            <div className="search-line">
              <input
                name="email"
                type="email"
                maxLength={180}
                placeholder="Email address"
                aria-label="Email address"
                autoComplete="email"
                required
              />
              <Icon label="Subscribe" type="submit" disabled={pending}>
                <ArrowRight />
              </Icon>
            </div>
            <small>{error || 'Demo subscription · No marketing email will be sent.'}</small>
          </form>
        )}
      </div>
    </section>
  )
}
function Credit({ id }: { id: string }) {
  const pic = captions[id as keyof typeof captions]
  return (
    <a className="credit" href={pic.source} target="_blank" rel="noreferrer">
      Photo by {pic.credit} ↗
    </a>
  )
}
export function Studio() {
  return (
    <main className="wrap page">
      <PageTitle tag="Daylight studio" title="Studio services">
        <p>
          Portraits, tabletop work and editorial sessions in one adaptable space. Reserve the studio by
          itself or bring a brief to our team.
        </p>
      </PageTitle>
      {services.map((s) => (
        <section key={s.id} className="service reveal">
          <figure>
            <img loading="lazy" src={imageOf(s.photo)} alt={s.name} />
            <Credit id={s.photo} />
          </figure>
          <div>
            <div className="eyebrow">
              {s.time} · {money(s.cost)}
            </div>
            <h2>{s.name}</h2>
            <p>{s.detail}</p>
            <Link className="btn" to={'/booking?service=' + s.id}>
              Book {s.id === 'hire' ? 'the studio' : 'a session'} <ArrowUpRight />
            </Link>
          </div>
        </section>
      ))}
    </main>
  )
}
const dayString = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
export function Booking() {
  const [sp] = useSearchParams(),
    [choice, choose] = useState(sp.get('service') || ''),
    [day, selectDay] = useState(dayString(1)),
    [time, selectTime] = useState(''),
    [taken, take] = useState<string[] | null>(null),
    [status, notice] = useState('')
  const service = services.find((s) => s.id === choice) || services[0]
  const { receipt, pending, error, send } = useSubmit()
  useEffect(() => {
    let active = true
    take(null)
    notice('')
    selectTime('')
    if (day)
      api<{ taken: string[] }>('availability?day=' + day)
        .then((data) => {
          if (active) take(data.taken)
        })
        .catch((e) => {
          if (active) notice(e.message)
        })
    return () => {
      active = false
    }
  }, [day, error])
  return (
    <main className="wrap page">
      <PageTitle title="Book the studio" tag="Reservations" />
      {receipt ? (
        <Confirmation
          title="Session reserved"
          body={
            service.name +
            ' · ' +
            day +
            ' at ' +
            time +
            ' UTC. You can cancel this demo booking in your account.'
          }
          code={receipt}
        />
      ) : (
        <div className="split">
          <form className="fields" onSubmit={(e) => send(e, 'booking', { time })}>
            <label>
              Session
              <select name="service" value={service.id} onChange={(e) => choose(e.target.value)}>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Session date
              <input
                required
                name="day"
                type="date"
                value={day}
                min={dayString(1)}
                max={dayString(182)}
                onChange={(e) => selectDay(e.target.value)}
              />
            </label>
            <fieldset>
              <legend>Start time · UTC</legend>
              <div className="tabs">
                {slots.map((t) => (
                  <button
                    type="button"
                    key={t}
                    disabled={!taken || taken.includes(t)}
                    aria-pressed={time === t}
                    onClick={() => selectTime(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {status || taken?.length === 4 ? (
                <p>{status || 'Fully reserved. Choose a different day.'}</p>
              ) : null}
            </fieldset>
            <Identity />
            <label>
              Creative brief (optional)
              <textarea name="notes" maxLength={500} rows={3} />
            </label>
            <small>Demo reservation only. Use sample details. No payment or email is sent.</small>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="btn" disabled={!time || pending}>
              {pending ? 'Reserving…' : 'Reserve session'} <ArrowRight />
            </button>
          </form>
          <aside className="summary">
            <img src={imageOf(service.photo)} alt={service.name} />
            <div className="between">
              <h3>{service.name}</h3>
              <strong>{money(service.cost)}</strong>
            </div>
            <p>
              {service.time} · {service.deliver}
            </p>
            <p>{service.detail}</p>
          </aside>
        </div>
      )}
    </main>
  )
}
export function Contact() {
  const { receipt, pending, error, send } = useSubmit()
  return (
    <main className="wrap page">
      <PageTitle tag="Contact" title="Talk to Forma" />
      {receipt ? (
        <Confirmation
          title="Enquiry recorded"
          code={receipt}
          body="Your demo enquiry is saved in your account. No message was forwarded."
        />
      ) : (
        <div className="split">
          <form className="fields" onSubmit={(e) => send(e, 'contact')}>
            <Identity />
            <label>
              Subject
              <select name="topic">
                {['Equipment advice', 'Studio session', 'Delivery & collection', 'Returns', 'Other'].map(
                  (t) => (
                    <option key={t}>{t}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Your message
              <textarea name="message" required minLength={10} maxLength={1800} rows={6} />
            </label>
            <small>Demo inbox. Use sample details. Messages are stored in your account only.</small>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="btn" disabled={pending}>
              {pending ? 'Saving…' : 'Submit enquiry'}
              <ArrowRight />
            </button>
          </form>
          <aside className="summary">
            <h3>Before your visit</h3>
            <details open>
              <summary>Can I test a new camera?</summary>
              <p>
                Compare bodies, swap lenses and turn the equipment through 360° in our{' '}
                <Link className="inline" to="/showroom">
                  interactive showroom
                </Link>
                .
              </p>
            </details>
            <details>
              <summary>How do I change a session?</summary>
              <p>
                Cancel the reservation in{' '}
                <Link className="inline" to="/account">
                  your account
                </Link>{' '}
                and choose a new time on the booking page.
              </p>
            </details>
            <details>
              <summary>What is included in a kit?</summary>
              <p>
                Each interchangeable body ships with the lens selected at checkout. The full kit price
                updates as you change the lens.
              </p>
            </details>
          </aside>
        </div>
      )}
    </main>
  )
}
export function About() {
  return (
    <main className="wrap page">
      <PageTitle tag="About us" title="Forma Camera & Studio">
        <p>
          We design equipment around the way photographers work, from the first test frame to the last
          print.
        </p>
      </PageTitle>
      <section className="service">
        <figure>
          <img src={imageOf('session')} alt="A photographer at work in a studio" />
          <Credit id="session" />
        </figure>
        <div>
          <h2>From the studio floor.</h2>
          <p>
            One hand on the focus ring. The other on a dial you can find by touch. Those small decisions
            guide our F system, a family of cameras and lenses with a shared mount.
          </p>
          <p>
            Our daylight studio brings the equipment into the hands of portrait artists, small brands and
            independent crews.
          </p>
          <Link className="btn" to="/studio">
            Visit the studio <ArrowRight />
          </Link>
        </div>
      </section>
      <section className="section about-notes">
        <h2>About this project</h2>
        <p>
          Forma is an independent portfolio concept. Products, specifications, prices, stock, ratings,
          reviews and services are fictional. The store records demo orders and reservations without taking
          payment or sending email. Use sample details throughout.
        </p>
        <h3>Photography credits</h3>
        <p>
          Editorial images are drawn from Unsplash to illustrate photographic genres. Their creators used
          their own equipment.
        </p>
        <div className="credits">
          {Object.keys(captions).map((id) => (
            <Credit id={id} key={id} />
          ))}
        </div>
      </section>
    </main>
  )
}
