import type { Filters } from './data.ts'

export type ViewerFilters = Required<
  Pick<Filters, 'query' | 'category' | 'group' | 'hideCompleted' | 'visibility'>
> & { versions: string[] }

export function equalViewerFilters(a: ViewerFilters, b: ViewerFilters) {
  return (
    a.query === b.query &&
    a.category === b.category &&
    a.group === b.group &&
    a.hideCompleted === b.hideCompleted &&
    a.visibility === b.visibility &&
    a.versions.length === b.versions.length &&
    a.versions.every((version, index) => version === b.versions[index])
  )
}
