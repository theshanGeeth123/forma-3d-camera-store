// Optional single-host Node deployment. The managed deployment uses worker.ts instead.
import { createServer } from 'node:http'
import { createReadStream, readdirSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { middleware } from './local.ts'

const directory = resolve('dist/client')
const files = new Map<string, string>()
for (const file of readdirSync(directory, { withFileTypes: true, recursive: true })) {
  if (!file.isFile()) continue
  const absolute = join(file.parentPath, file.name)
  files.set(absolute.slice(directory.length).split(sep).join('/'), absolute)
}
if (!files.has('/index.html')) throw Error('Run npm run build before starting the server.')
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}
const handle = middleware()
const app = createServer((req, res) => {
  handle(req, res, (err) => {
    if (err) {
      res.writeHead(500)
      res.end('Request failed')
      return
    }
    if (!['GET', 'HEAD'].includes(req.method || '')) {
      res.writeHead(405)
      res.end()
      return
    }
    const path = (req.url || '/').split('?')[0]
    const file = files.get(path) || (!extname(path) ? files.get('/index.html') : undefined)
    if (!file) {
      res.writeHead(404)
      res.end()
      return
    }
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream')
    res.setHeader(
      'Cache-Control',
      path.startsWith('/assets/')
        ? 'public, max-age=31536000, immutable'
        : extname(file) === '.html'
          ? 'no-cache'
          : 'public, max-age=3600',
    )
    if (req.method === 'HEAD') {
      res.end()
      return
    }
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  })
})
const port = Number(process.env.PORT || 8080)
app.listen(port, process.env.HOST || '127.0.0.1', () => console.log('Forma listening on port', port))
