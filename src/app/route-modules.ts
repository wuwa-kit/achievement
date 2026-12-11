import { isDesktop } from '#src/lib/environment.ts'

export const routeModules = {
  home: () => import('./HomePage.tsx'),
  settings: () => import('./SettingsPage.tsx'),
  viewer: () => import('./ViewerRoute.tsx'),
  achievements: () => import('./AchievementsPage.tsx'),
  notFound: () => import('./NotFound.tsx'),
}

let preloaded = false

export function preloadBrowserRoutes() {
  if (isDesktop || preloaded) return
  preloaded = true
  void Promise.allSettled(Object.values(routeModules).map((load) => load()))
}
