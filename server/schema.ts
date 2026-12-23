import { sqliteTable, text, index } from 'drizzle-orm/sqlite-core'
export const records = sqliteTable(
  'records',
  {
    id: text('id').primaryKey(),
    owner: text('owner').notNull(),
    kind: text('kind').notNull(),
    payload: text('payload').notNull(),
    created: text('created').notNull(),
  },
  (t) => [index('records_owner_kind').on(t.owner, t.kind)],
)
export const slots = sqliteTable('slots', {
  id: text('id').primaryKey(),
  owner: text('owner').notNull(),
  code: text('code').notNull(),
  payload: text('payload').notNull(),
})
