/**
 * Yencode app "lmsclg-web" is configured with Root Directory = backend,
 * but it expects a Vite SPA at dist/index.html. Build the real frontend
 * and copy it here so the static deploy check passes.
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const backendRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const frontendRoot = join(backendRoot, '..', 'frontend')
const frontendDist = join(frontendRoot, 'dist')
const outDir = join(backendRoot, 'dist')

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell: true })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

if (!existsSync(join(frontendRoot, 'package.json'))) {
  console.error('frontend/package.json not found next to backend/')
  process.exit(1)
}

run('npm', ['ci'], frontendRoot)
run('npm', ['run', 'build'], frontendRoot)

if (!existsSync(join(frontendDist, 'index.html'))) {
  console.error('frontend build did not produce dist/index.html')
  process.exit(1)
}

rmSync(outDir, { recursive: true, force: true })
cpSync(frontendDist, outDir, { recursive: true })
console.log('Copied frontend/dist → backend/dist')
