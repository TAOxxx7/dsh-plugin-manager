import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const manifestPath = resolve(root, 'package.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const required = [
  'lib/index.js',
  'lib/client.js',
  'lib/remote.js',
  'lib/invariant.js',
  'lib/types/index.d.ts',
  'lib/types/types.d.ts',
  'cordis.patch.yml',
  'README.md',
  'README.zh.md',
]
const failures = []

if (!manifest.name || typeof manifest.name !== 'string') failures.push('package.json must declare a package name')
if (manifest.private === true) failures.push('package.json must not be private')
if (manifest.dsh?.bundle?.patch !== './cordis.patch.yml') failures.push('package.json must declare dsh.bundle.patch as ./cordis.patch.yml')
if (manifest.dsh?.client?.platform !== 'web') failures.push('package.json must declare dsh.client.platform as web')
if (!Array.isArray(manifest.dsh?.client?.inject) || manifest.dsh.client.inject.length === 0) failures.push('package.json must declare dsh.client.inject')
if (JSON.stringify(manifest).includes('workspace:')) failures.push('standalone package.json must not contain workspace: ranges')

for (const relative of required) {
  if (!existsSync(resolve(root, relative))) failures.push(`missing ${relative}`)
}

const patch = readFileSync(resolve(root, 'cordis.patch.yml'), 'utf8')
if (!new RegExp(`name:\\s*['"]${escapeRegExp(manifest.name)}['"]`).test(patch)) {
  failures.push('cordis.patch.yml must mount the root package name')
}

const client = readFileSync(resolve(root, 'lib/client.js'), 'utf8')
if (!client.includes('window.__ModuleLoader__.load')) failures.push('lib/client.js is not a DSH browser bundle')
if (!client.includes(`id: ${JSON.stringify(manifest.name)}`)) failures.push('lib/client.js module id does not match package.json name')

const repository = typeof manifest.repository === 'object' ? manifest.repository.url : manifest.repository
if (typeof repository !== 'string' || repository.includes('REPLACE_WITH_OWNER')) {
  console.warn('warning: update package.json repository before publishing')
}

if (failures.length > 0) {
  console.error('Distribution verification failed:')
  for (const failure of failures) console.error(`- ${failure}`)
  process.exitCode = 1
} else {
  console.log(`Distribution verified: ${manifest.name}@${manifest.version}`)
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
