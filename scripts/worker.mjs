import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
await build({
  entryPoints: ['server/worker.ts'],
  outfile: 'dist/server/index.js',
  platform: 'browser',
  target: 'es2022',
  format: 'esm',
  bundle: true,
  minify: true,
  define: { __INDEX__: JSON.stringify(readFileSync('dist/client/index.html', 'utf8')) },
})
