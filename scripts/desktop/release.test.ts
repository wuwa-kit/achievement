import assert from 'node:assert/strict'
import { test } from 'node:test'
import { join } from 'node:path'
import { publishRelease, releaseConfig } from './release.ts'

test('setup releases require stable tags', () => {
  const config = releaseConfig('native', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v0.2.0' })
  assert.equal(config.version, '0.2.0')
  assert.equal(config.packageName, 'wwbox-setup')
  for (const tag of ['main', 'v0.2.0-beta', 'v0.2', 'ui-v0.2.0'])
    assert.throws(() => releaseConfig('native', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: tag }))
  assert.throws(() =>
    releaseConfig('native', { GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'v0.2.0' }),
  )
})

test('manual UI releases use a fixed prefix and reuse the prepared millisecond version', () => {
  const now = 1796993445000
  const config = releaseConfig('frontend', { GITHUB_EVENT_NAME: 'workflow_dispatch' }, now)
  assert.equal(config.version, '0.1.1796993445000')
  assert.equal(config.tag, '')
  assert.equal(config.packageName, 'wwbox-ui')
  assert.equal(
    releaseConfig(
      'frontend',
      { GITHUB_EVENT_NAME: 'workflow_dispatch', UI_VERSION: config.version },
      now + 1000,
    ).version,
    config.version,
  )
  assert.throws(() =>
    releaseConfig('frontend', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'ui-v0.1.1' }),
  )
})

test('both packages publish to npm and only desktop creates a GitHub Release', () => {
  for (const [kind, tag] of [
    ['native', 'v1.2.3'],
    ['frontend', 'ui-v1.2.3'],
  ]) {
    const config = releaseConfig(
      kind,
      kind === 'native'
        ? { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: tag }
        : { GITHUB_EVENT_NAME: 'workflow_dispatch' },
    )
    const calls: [string, string[]][] = []
    publishRelease(config, (command, args) => {
      calls.push([command, args])
      return true
    })
    assert.deepEqual(calls[0], [
      'pnpm',
      [
        'publish',
        join(config.directory, 'package'),
        '--access',
        'public',
        '--registry',
        'https://registry.npmjs.org',
        '--provenance',
        '--no-git-checks',
      ],
    ])
    assert.equal(calls.length, kind === 'native' ? 2 : 1)
    if (kind === 'native')
      assert.deepEqual(calls[1], [
        'gh',
        [
          'release',
          'create',
          tag,
          join(config.directory, config.asset),
          '--verify-tag',
          '--latest',
          '--notes-file',
          join(config.directory, 'release-notes.md'),
        ],
      ])
  }
})
test('publication errors stop subsequent operations', () => {
  const config = releaseConfig('native', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' })
  for (const failedStep of [0, 1]) {
    let step = 0
    assert.throws(() => publishRelease(config, () => step++ !== failedStep), /publish failed/)
    assert.equal(step, failedStep + 1)
  }
})
