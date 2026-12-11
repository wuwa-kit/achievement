import assert from 'node:assert/strict'
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { resolve, join } from 'node:path'

const root = resolve(import.meta.dirname, '../..')
const data = join(root, 'artifacts/tauri-smoke')
const directory = join(data, 'frontend/releases/9.0.0')
function run(command: string, args: string[], extra: Record<string, string> = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, ...extra },
  })
  assert.equal(result.status, 0, `${command} failed`)
}
run('cargo', ['build', '--manifest-path', 'src-tauri/Cargo.toml'])
await mkdir(directory, { recursive: true })
await cp(join(root, 'dist'), directory, {
  recursive: true,
})
const manifest = {
  schemaVersion: 2,
  version: '9.0.0',
  notes: 'Local integration test',
  protocolMajor: 3,
  requiredCapabilities: { 'achievement.archives': 1 },
}
await writeFile(join(directory, 'manifest.json'), JSON.stringify(manifest))
await writeFile(join(data, 'frontend/active.json'), JSON.stringify({ pending: '9.0.0' }))
const bundledVersion = (await readFile(join(root, 'dist/version.txt'), 'utf8')).trim()
run(process.execPath, ['scripts/desktop/tauri-smoke.ts'], {
  WUWA_SMOKE_EXPECT_UI: bundledVersion,
})
assert.equal(
  JSON.parse(await readFile(join(data, 'frontend/active.json'), 'utf8')).pending,
  '9.0.0',
)
await writeFile(join(directory, 'index.html'), 'tampered')
run(process.execPath, ['scripts/desktop/tauri-smoke.ts'], {
  WUWA_SMOKE_EXPECT_UI: bundledVersion,
})
console.log('Debug ignored downloaded external UI and used bundled resources.')
