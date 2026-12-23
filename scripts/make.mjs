import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { cameras, buildBody } from './camera.mjs'
const tmp = path.resolve('.local/models')
fs.mkdirSync(tmp, { recursive: true })
const out = 'public/models'
fs.mkdirSync(out, { recursive: true })
for (const id of cameras) await buildBody(id, tmp)
for (const name of ['lens', 'gear']) {
  const file = path.join(tmp, name + '.mjs')
  fs.copyFileSync('scripts/' + name + '.mjs', file)
  execFileSync(process.execPath, [file], { cwd: tmp, stdio: 'inherit' })
}
for (const name of fs.readdirSync(tmp).filter((n) => n.endsWith('.glb'))) {
  execFileSync(process.execPath, [
    'node_modules/gltfpack/cli.js',
    '-i',
    path.join(tmp, name),
    '-o',
    path.join(out, name),
    '-kn',
    '-km',
    '-cc',
    '-vp',
    '16',
    '-vn',
    '10',
  ])
}
console.log('Prepared', fs.readdirSync(out).length, 'interactive models')
