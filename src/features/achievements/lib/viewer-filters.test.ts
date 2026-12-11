import assert from 'node:assert/strict'
import { test } from 'node:test'
import { equalViewerFilters, type ViewerFilters } from './viewer-filters.ts'

test('equal filters preserve completion snapshots; every filter change reapplies them', () => {
  const filters: ViewerFilters = {
    query: '',
    category: null,
    group: null,
    hideCompleted: false,
    visibility: 'all',
    versions: ['1.0', '1.1'],
  }
  assert.equal(equalViewerFilters(filters, { ...filters, versions: ['1.0', '1.1'] }), true)
  const changes: Partial<ViewerFilters>[] = [
    { query: '100101' },
    { category: 1 },
    { group: 2 },
    { hideCompleted: true },
    { visibility: 'hidden' },
    { versions: ['1.0'] },
    { versions: ['1.1', '1.0'] },
  ]
  for (const change of changes)
    assert.equal(equalViewerFilters(filters, { ...filters, ...change }), false)
})
