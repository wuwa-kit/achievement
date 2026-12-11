import type {
  DesktopSettings_Serialize as DesktopBootstrap,
  HostInfo,
} from '#src/platform/generated/bindings.ts'
export type { HostInfo, DesktopBootstrap }
declare global {
  interface Window {
    __WUWA_SETTINGS__?: DesktopBootstrap
    __WUWA_TAURI__?: boolean
    __WUWA_HOST__?: HostInfo
  }
}
// This module must remain independent of the bridge and page stores.
export const desktopBootstrap =
  typeof window !== 'undefined' && (window.__WUWA_TAURI__ || window.__WUWA_TEST_HOST__?.webview)
    ? window.__WUWA_SETTINGS__
    : undefined
