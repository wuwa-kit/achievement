import type { commands, DesktopState_Serialize, UpdateDownload } from './generated/bindings.ts'

type Commands = typeof commands
export type Host = {
  [K in keyof Commands]: (
    ...args: Parameters<Commands[K]>
  ) => Promise<Extract<Awaited<ReturnType<Commands[K]>>, { status: 'ok' }>['data']>
}
export type HostMessage =
  | { event: 'state'; data: DesktopState_Serialize }
  | { event: 'zoom'; data: number }
  | { event: 'updateDownload'; data: UpdateDownload }

// Only this adapter boundary needs a cast; callers retain each command's exact signature.
export function lazyHost(load: () => Promise<Host>): Host {
  return new Proxy({} as Host, {
    get: (_, name: string) =>
      name === 'then'
        ? undefined
        : async (...args: unknown[]) => {
            const host = await load()
            return Reflect.apply(host[name as keyof Host], host, args)
          },
  })
}
