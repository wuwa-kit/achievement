import type { UpdateNotes } from '#src/platform/generated/bindings.ts'

export function updateNotesForLanguage(
  notes: UpdateNotes | null | undefined,
  language: string,
): string {
  if (typeof notes === 'string') return notes
  return notes?.[language]?.trim() ? notes[language]! : (notes?.en ?? '')
}
