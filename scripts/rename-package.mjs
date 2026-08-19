import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const nextName = process.argv[2]
const repositoryUrl = process.argv[3]

if (!nextName || !/^(?:@[a-z0-9_.-]+\/)?[a-z0-9_.-]+$/i.test(nextName)) {
  console.error('Usage: node scripts/rename-package.mjs <npm-package-name> [repository-url]')
  process.exit(1)
}

const manifestPath = resolve(root, 'package.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const previousName = manifest.name
manifest.name = nextName
if (repositoryUrl) {
  manifest.repository = { type: 'git', url: repositoryUrl }
  manifest.homepage = `${repositoryUrl.replace(/\.git$/, '')}#readme`
}
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)

const textFiles = [
  'cordis.patch.yml',
  'README.md',
  'README.zh.md',
  'PUBLISH.md',
  'PUBLISH.zh.md',
  'HANDOFF.md',
  'HANDOFF.zh.md',
  'lib/index.js',
  'lib/client.js',
  'lib/remote.js',
  'lib/invariant.js',
  'lib/typert.host.js',
  'lib/types/client/PluginManagerSettingsTab.d.ts',
  'lib/types/invariant.d.ts',
  'src/host/index.ts',
  'src/host/invariant.ts',
  'src/client/index.ts',
  'src/client/invariant.ts',
  'src/client/client/index.ts',
  'src/client/client/PluginManagerSettingsTab.tsx',
  'src/client/client/locales.ts',
  'src/bundle/invariant.ts',
]
const oldNames = [
  previousName,
  '@deepseek-ai/dsh-plugin-manager',
  '@deepseek-ai/dsh-host-plugin-manager',
  '@deepseek-ai/dsh-client-ui-settings-plugin-manager',
]

for (const relative of textFiles) {
  const path = resolve(root, relative)
  let content
  try {
    content = await readFile(path, 'utf8')
  } catch {
    continue
  }
  for (const oldName of oldNames) content = content.split(oldName).join(nextName)
  if (relative === 'lib/client.js') content = content.replace(/\n\/\/# sourceMappingURL=.*\s*$/u, '\n')
  await writeFile(path, content)
}

console.log(`Renamed standalone package to ${nextName}`)
