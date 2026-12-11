import assert from 'node:assert/strict'
import { test } from 'node:test'
import { updateNotesForLanguage } from './update-notes.ts'
import { appLanguages } from '../i18n/resources.ts'

test('update notes select the current language, fall back to English, and preserve legacy text', () => {
  assert.equal(
    updateNotesForLanguage({ 'zh-CN': '更新说明', en: 'Release notes' }, 'zh-CN'),
    '更新说明',
  )
  assert.equal(
    updateNotesForLanguage({ 'zh-CN': '更新说明', en: 'Release notes' }, 'ja'),
    'Release notes',
  )
  assert.equal(updateNotesForLanguage({ ja: ' ', en: 'Release notes' }, 'ja'), 'Release notes')
  assert.equal(updateNotesForLanguage('Legacy notes', 'ja'), 'Legacy notes')
  assert.equal(updateNotesForLanguage(undefined, 'en'), '')
})

test('update notes select every supported language', () => {
  const notes = Object.fromEntries(
    appLanguages.map((language) => [language, `Release notes: ${language}`]),
  )
  for (const language of appLanguages)
    assert.equal(updateNotesForLanguage(notes, language), `Release notes: ${language}`)
})
