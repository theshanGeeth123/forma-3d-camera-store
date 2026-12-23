import { test } from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { api, priceOrder, type DB } from '../server/api'
import { byId, configuration } from '../src/catalog'

const cfg = { ...configuration(byId.x1), color: 3, lens: '85', qty: 2 }
const identity = { name: 'Studio Tester', email: 'test@example.com' }
function store() {
  const local = new DatabaseSync(':memory:')
  for (const file of readdirSync('drizzle')
    .filter((f) => f.endsWith('sql'))
    .sort())
    local.exec(readFileSync('drizzle/' + file, 'utf8'))
  const db: DB = {
    all: async (sql, ...args) => local.prepare(sql).all(...args) as Record<string, string>[],
    run: async (sql, ...args) => Number(local.prepare(sql).run(...args).changes),
  }
  return async (path: string, data?: object, owner = 'one') => {
    const res = await api(
      new Request(
        'https://forma.example/api/' + path,
        data
          ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }
          : undefined,
      ),
      db,
      owner,
    )
    return { status: res.status, ...(await res.json()) }
  }
}
test('Checkout recomputes kit price, preserves selections and isolates personal receipts', async () => {
  const call = store()
  const result = await call('order', {
    ...identity,
    delivery: 'collect',
    lines: [{ ...cfg, price: 1 }],
    total: 2,
  })
  assert.equal(result.status, 200)
  assert.equal(result.total, 8898)
  const user = await call('account')
  assert.deepEqual(user.records[0].data.lines, [cfg])
  assert.equal(user.records[0].id, result.id)
  assert.equal((await call('account', undefined, 'two')).records.length, 0)
  assert.equal((await call('account', undefined, '')).status, 401)
})
test('Reject invalid contact, stock, lens, quantity, colour and address', async () => {
  const call = store()
  for (const override of [
    { id: 'none' },
    { qty: 0 },
    { qty: 1.5 },
    { qty: 99 },
    { color: 8 },
    { lens: 'x1' },
  ])
    assert.throws(() => priceOrder([{ ...cfg, ...override }]))
  assert.throws(() =>
    priceOrder([
      { ...cfg, qty: 5 },
      { ...cfg, qty: 3, color: 1 },
    ]),
  )
  assert.equal((await call('order', { ...identity, delivery: 'ship', lines: [cfg] })).status, 400)
  assert.equal(
    (
      await call('order', {
        ...identity,
        delivery: 'ship',
        address: '123 Example Road, City 10202',
        lines: [cfg],
      })
    ).status,
    200,
  )
  assert.equal((await call('newsletter', { email: 'xx' })).status, 400)
  assert.equal((await call('contact', { ...identity, message: 'short', topic: 'Returns' })).status, 400)
})
test('Reserve once per slot, restrict cancellation, then release the slot', async () => {
  const call = store(),
    day = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  const data = { ...identity, day, time: '11:30', service: 'portrait' }
  const [a, b] = await Promise.all([call('booking', data), call('booking', data, 'two')])
  assert.equal(a.status, 200)
  assert.equal(b.status, 409)
  assert.deepEqual((await call('availability?day=' + day)).taken, ['11:30'])
  assert.equal((await call('cancel', { code: a.id }, 'two')).status, 404)
  assert.equal((await call('account')).bookings[0].code, a.id)
  assert.equal((await call('cancel', { code: a.id })).status, 200)
  assert.equal((await call('booking', data, 'two')).status, 200)
  assert.equal((await call('booking', { ...data, day: '2001-01-01' })).status, 400)
})
test('Update profile and newsletter, save an enquiry, remove subscription', async () => {
  const call = store()
  await call('profile', identity)
  await call('profile', { ...identity, name: 'Studio Two' })
  await call('newsletter', identity)
  await call('contact', { ...identity, topic: 'Equipment', message: 'Can I try this lens?' })
  const user = await call('account')
  assert.equal(user.records.length, 3)
  assert.equal(user.records.find((x: { kind: string }) => x.kind === 'profile').data.name, 'Studio Two')
  await call('unsubscribe', {})
  assert.equal((await call('account')).records.length, 2)
})
