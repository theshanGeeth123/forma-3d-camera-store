import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import type { Connect } from 'vite'
import { api } from './api.ts'
// Local-only adapter. Development accounts use an opaque cookie scoped to this browser.
export function middleware(): Connect.NextHandleFunction {
  mkdirSync('.local', { recursive: true })
  const db = new DatabaseSync('.local/forma.sqlite')
  db.exec('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)')
  for (const name of readdirSync('drizzle')
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    if (!db.prepare('SELECT name FROM migrations WHERE name=?').get(name)) {
      db.exec('BEGIN')
      try {
        db.exec(readFileSync('drizzle/' + name, 'utf8'))
        db.prepare('INSERT INTO migrations VALUES(?)').run(name)
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    }
  }
  return async (req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next()
    try {
      const owner =
        req.headers.cookie?.match(/(?:^|; *)forma_sid=([a-f0-9-]{36})\b/)?.[1] || crypto.randomUUID()
      res.setHeader(
        'Set-Cookie',
        'forma_sid=' + owner + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000',
      )
      const parts: Buffer[] = []
      let bytes = 0
      for await (const part of req) {
        bytes += part.length
        if (bytes > 40000) {
          res.writeHead(413)
          res.end()
          return
        }
        parts.push(part)
      }
      const request = new Request('http://localhost' + req.url, {
        method: req.method,
        body: parts.length ? Buffer.concat(parts) : undefined,
        headers: {
          'content-type': req.headers['content-type'] || '',
          'sec-fetch-site': String(req.headers['sec-fetch-site'] || ''),
        },
      })
      const response = await api(
        request,
        {
          run: async (sql, ...params) => Number(db.prepare(sql).run(...params).changes),
          all: async (sql, ...params) => db.prepare(sql).all(...params) as Record<string, string>[],
        },
        owner,
      )
      res.writeHead(response.status, Object.fromEntries(response.headers.entries()))
      res.end(await response.text())
    } catch (error) {
      next(error)
    }
  }
}
