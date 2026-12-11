import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { appLanguages } from '#src/i18n/resources.ts'

export function parseReleaseNotes(value: unknown): string | Record<string, string> {
  if (typeof value === 'string' && value.trim()) return value
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Release notes must be a string or a language map')
  const notes = value as Record<string, unknown>
  if (typeof notes.en !== 'string' || !notes.en.trim())
    throw new Error('Localized release notes require English fallback text')
  for (const [language, text] of Object.entries(notes)) {
    if (
      !appLanguages.some((supported) => supported === language) ||
      typeof text !== 'string' ||
      !text.trim()
    )
      throw new Error(`Invalid release notes for language: ${language}`)
  }
  return notes as Record<string, string>
}

export async function loadReleaseNotes(
  root: string,
  tag: string,
  version: string,
  env = process.env,
) {
  const file = env.RELEASE_NOTES_FILE ?? join(root, 'release-notes', `${tag}.json`)
  if (env.RELEASE_NOTES_FILE || existsSync(file))
    return parseReleaseNotes(JSON.parse(await readFile(file, 'utf8')))
  return parseReleaseNotes(env.RELEASE_NOTES ?? version)
}
