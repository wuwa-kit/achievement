import { lazyHost, type Host } from './host.ts'
import { tr } from '#src/i18n/index.ts'

export function createBrowserHost(): Host {
  return lazyHost(async () => {
    throw new Error(tr('common.previewOnly'))
  })
}
