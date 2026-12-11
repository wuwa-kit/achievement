import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseReleaseNotes } from './release-notes.ts'

test('release packaging accepts localized and legacy notes and requires a usable fallback', () => {
  const notes = { 'zh-CN': '更新说明', en: 'Release notes' }
  assert.deepEqual(parseReleaseNotes(notes), notes)
  assert.equal(parseReleaseNotes('Legacy release notes'), 'Legacy release notes')
  for (const value of [{ 'zh-CN': '缺少英文' }, { en: '' }, { en: 'Notes', ja: 123 }, [], null])
    assert.throws(() => parseReleaseNotes(value))
})
