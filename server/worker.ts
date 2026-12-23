import { api } from './api'
declare const __INDEX__: string
type Statement = {
  bind(...params: string[]): Statement
  all(): Promise<{ results: Record<string, string>[] }>
  run(): Promise<{ meta: { changes: number } }>
}
type Env = {
  DB: { prepare: (sql: string) => Statement }
  ASSETS?: { fetch: (r: Request) => Promise<Response> }
}
export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) {
      if (/\.[a-z0-9]+$/i.test(url.pathname) && url.pathname !== '/index.html')
        return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 })
      return new Response(__INDEX__, {
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
      })
    }
    const owner = request.headers.get('oai-authenticated-user-id') || ''
    return api(
      request,
      {
        all: async (sql, ...params) =>
          (
            await env.DB.prepare(sql)
              .bind(...params)
              .all()
          ).results,
        run: async (sql, ...params) =>
          (
            await env.DB.prepare(sql)
              .bind(...params)
              .run()
          ).meta.changes,
      },
      owner,
    )
  },
}
