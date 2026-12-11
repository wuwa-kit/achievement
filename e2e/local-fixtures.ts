import { test } from '@playwright/test'
import { missingLocalFixtures } from '#root/test/local-fixtures.ts'

export function skipIfMissingLocalFixtures(...files: string[]) {
  const reason = missingLocalFixtures(...files)
  if (reason) {
    console.warn(reason)
    test.skip(true, reason)
  }
}
