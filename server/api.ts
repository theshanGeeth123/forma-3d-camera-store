import { byId, configsValid, slots, services, total, type Line } from '../src/catalog.ts'
export interface DB {
  all: (sql: string, ...args: string[]) => Promise<Record<string, string>[]>
  run: (sql: string, ...args: string[]) => Promise<number>
}
function check(value: unknown, message = 'Check your details and try again.'): asserts value {
  if (!value) throw new RangeError(message)
}
const formText = (v: unknown, min = 1, max = 120) => {
  check(
    typeof v === 'string' && v.trim().length >= min && v.trim().length <= max,
    'A required field is empty or the wrong length.',
  )
  return v.trim()
}
export function asEmail(v: unknown) {
  const email = formText(v, 5, 180).toLowerCase()
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Use a valid email address.')
  return email
}
export function priceOrder(lines: Line[]) {
  check(Array.isArray(lines) && lines.length > 0 && lines.length <= 200, 'Check your bag and try again.')
  const tally = new Map<string, number>()
  const clean = lines.map((line) => {
    check(
      line &&
        typeof line.id === 'string' &&
        typeof line.lens === 'string' &&
        configsValid(line) &&
        Number.isInteger(line.qty) &&
        line.qty > 0,
      'Invalid item or quantity.',
    )
    const { id, lens, color, qty } = line
    const count = (tally.get(id) || 0) + qty
    check(count <= byId[id].stock, 'This quantity is not available.')
    tally.set(id, count)
    return { id, lens, color, qty }
  })
  return { lines: clean, total: total(clean) }
}
const json = (out: object, status = 200) =>
  Response.json(out, { status, headers: { 'Cache-Control': 'no-store' } })
const problem = (error: string, status = 400) => json({ error }, status)
export async function api(req: Request, db: DB, owner: string) {
  if (!owner) return problem('Sign in to access your studio account.', 401)
  const url = new URL(req.url),
    route = url.pathname.slice(5)
  try {
    if (req.method === 'GET' && route === 'account') {
      const records = await db.all(
        'SELECT id,kind,payload,created FROM records WHERE owner=? ORDER BY created DESC LIMIT 100',
        owner,
      )
      const bookings = await db.all('SELECT code,payload FROM slots WHERE owner=? ORDER BY id DESC', owner)
      return json({
        records: records.map((r) => ({
          id: r.id,
          kind: r.kind,
          created: r.created,
          data: JSON.parse(r.payload),
        })),
        bookings: bookings.map((row) => ({ code: row.code, ...JSON.parse(row.payload) })),
      })
    }
    if (req.method === 'GET' && route === 'availability') {
      const day = url.searchParams.get('day') || ''
      check(/^\d{4}-\d\d-\d\d$/.test(day))
      return json({
        taken: (await db.all('SELECT id FROM slots WHERE id LIKE ?', day + '%')).map((s) => s.id.slice(11)),
      })
    }
    if (req.method !== 'POST' || !req.headers.get('content-type')?.startsWith('application/json'))
      return problem('Invalid request.', 405)
    if (req.headers.get('sec-fetch-site') === 'cross-site')
      return problem('Use the store to submit this form.', 403)
    const raw = await req.text()
    check(raw.length <= 34000)
    const b = JSON.parse(raw)
    check(b && typeof b === 'object')
    if (route === 'cancel') {
      const changed = await db.run('DELETE FROM slots WHERE owner=? AND code=?', owner, formText(b.code))
      return changed ? json({ ok: true }) : problem('Reservation not found.', 404)
    }
    if (route === 'unsubscribe') {
      await db.run('DELETE FROM records WHERE owner=? AND kind=?', owner, 'newsletter')
      return json({ ok: true })
    }
    const email = asEmail(b.email)
    const name = route === 'newsletter' ? '' : formText(b.name, 2, 80)
    let data: Record<string, unknown> = { email, name }
    const id = 'FM-' + crypto.randomUUID().slice(0, 8).toUpperCase()
    if (route === 'order') {
      check(['ship', 'collect'].includes(b.delivery))
      data = {
        ...data,
        ...priceOrder(b.lines),
        delivery: b.delivery,
        address: b.delivery === 'ship' ? formText(b.address, 10, 350) : '',
      }
    } else if (route === 'booking') {
      const { day, time, service } = b
      check(
        typeof day === 'string' &&
          /^\d{4}-\d\d-\d\d$/.test(day) &&
          slots.includes(time) &&
          services.some((s) => s.id === service),
      )
      const date = new Date(day + 'T00:00Z')
      check(
        Number.isFinite(date.getTime()) &&
          day === date.toISOString().slice(0, 10) &&
          day > new Date().toISOString().slice(0, 10) &&
          date.getTime() < Date.now() + 183 * 86400000,
        'Choose a valid date in the next six months.',
      )
      const changed = await db.run(
        'INSERT OR IGNORE INTO slots(id,owner,code,payload) VALUES(?,?,?,?)',
        day + 'T' + time,
        owner,
        id,
        JSON.stringify({ ...data, day, time, service, notes: formText(b.notes || '', 0, 500) }),
      )
      return changed ? json({ id }) : problem('That time has just been taken. Choose another time.', 409)
    } else if (route === 'contact') {
      data = { ...data, topic: formText(b.topic, 2, 60), message: formText(b.message, 10, 1800) }
    } else if (route !== 'profile' && route !== 'newsletter') return problem('Unknown action.', 404)
    const isSingle = route === 'profile' || route === 'newsletter'
    await db.run(
      'INSERT OR REPLACE INTO records(id,owner,kind,payload,created) VALUES(?,?,?,?,?)',
      isSingle ? route + '-' + owner : id,
      owner,
      route,
      JSON.stringify(data),
      new Date().toISOString(),
    )
    return json({ id, ...(route === 'order' ? { total: data.total } : {}) })
  } catch (e) {
    if (e instanceof RangeError) return problem(e.message)
    if (e instanceof SyntaxError) return problem('Invalid form data.')
    console.error('Store database unavailable', e)
    return problem('The studio is temporarily unavailable. Please try again.', 503)
  }
}
