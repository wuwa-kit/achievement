import { create } from 'zustand'
import i18n, {
  initialLanguagePreference,
  isLanguagePreference,
  resolveLanguage,
  type LanguagePreference,
  languageKey,
  type AppLanguage,
} from '#src/i18n/index.ts'
import { isDesktop } from '#src/lib/environment.ts'
import { desktopBootstrap } from '#src/lib/bootstrap.ts'
import { wMessage } from './message.ts'
export type ThemeMode = 'auto' | 'light' | 'dark'
const isTheme = (value: unknown): value is ThemeMode =>
  value === 'auto' || value === 'light' || value === 'dark'
const media = matchMedia('(prefers-color-scheme: dark)')
interface Preferences {
  language: AppLanguage
  languagePreference: LanguagePreference
  mode: ThemeMode
}
interface PreferenceStore extends Preferences {
  ready: boolean
  initialize(): Promise<void>
  setLanguage(language: LanguagePreference): void
  setMode(mode: ThemeMode): void
}
let initialization: Promise<void> | undefined
let writes = Promise.resolve()
let revision = 0
let persisted: Preferences = {
  language: resolveLanguage(initialLanguagePreference()),
  languagePreference: initialLanguagePreference(),
  mode: isTheme(desktopBootstrap?.theme)
    ? desktopBootstrap.theme
    : isTheme(document.documentElement.dataset.themeMode)
      ? document.documentElement.dataset.themeMode
      : 'auto',
}
function save(next: Preferences) {
  const version = ++revision
  if (!isDesktop) {
    try {
      localStorage.setItem(languageKey, next.languagePreference)
      localStorage.setItem('wwbox-theme', next.mode)
    } catch {
      /* Storage may be unavailable. */
    }
    persisted = next
    return
  }
  writes = writes.then(async () => {
    try {
      await (
        await import('#src/platform/bridge.ts')
      ).host.preferencesSave({ language: next.languagePreference, theme: next.mode })
      persisted = next
    } catch (error) {
      if (version === revision) usePreferencesStore.setState(persisted)
      wMessage.error(error instanceof Error ? error.message : String(error))
    }
  })
}
export const usePreferencesStore = create<PreferenceStore>((set, get) => ({
  ...persisted,
  ready: !isDesktop || !!desktopBootstrap,
  initialize() {
    return (initialization ??= (async () => {
      if (isDesktop && !desktopBootstrap) {
        try {
          const { getInitialDesktopSettings } = await import('#src/platform/bridge.ts')
          const settings = await getInitialDesktopSettings()
          persisted = {
            language: resolveLanguage(
              isLanguagePreference(settings.language) ? settings.language : 'auto',
            ),
            languagePreference: isLanguagePreference(settings.language)
              ? settings.language
              : 'auto',
            mode: isTheme(settings.theme) ? settings.theme : 'auto',
          }
          set({ ...persisted, ready: true })
        } catch (error) {
          // Allow the page to show its connection error, without writing defaults to the host.
          wMessage.error(String(error))
        }
      }
    })())
  },
  setLanguage(language) {
    if (!isLanguagePreference(language) || !get().ready) return
    const next = {
      language: resolveLanguage(language),
      languagePreference: language,
      mode: get().mode,
    }
    set(next)
    save(next)
  },
  setMode(mode) {
    if (!isTheme(mode) || !get().ready) return
    set({ mode })
    save({ mode, language: get().language, languagePreference: get().languagePreference })
  },
}))

function apply() {
  const { language, mode } = usePreferencesStore.getState()
  void i18n.changeLanguage(language)
  const dark = mode === 'dark' || (mode === 'auto' && media.matches)
  const root = document.documentElement
  root.lang = language
  root.dataset.themeMode = mode
  root.dataset.theme = dark ? 'dark' : 'light'
  root.style.colorScheme = dark ? 'dark' : 'light'
  root.style.backgroundColor = dark ? '#111521' : '#eef0f5'
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', root.style.backgroundColor)
  window.dispatchEvent(new Event('wwbox-theme-change'))
  if (isDesktop && usePreferencesStore.getState().ready)
    void import('#src/platform/bridge.ts')
      .then(({ host }) => host.themeSet({ dark, auto: mode === 'auto' }))
      .catch((error) => console.error(error instanceof Error ? (error.cause ?? error) : error))
}
const unsubscribe = usePreferencesStore.subscribe(apply)
const onSystemChange = () => {
  if (usePreferencesStore.getState().mode === 'auto') apply()
}
const onStorage = (event: StorageEvent) => {
  if (isDesktop) return
  if (event.key === languageKey || event.key === null)
    usePreferencesStore.setState({
      language: resolveLanguage(isLanguagePreference(event.newValue) ? event.newValue : 'auto'),
      languagePreference: isLanguagePreference(event.newValue) ? event.newValue : 'auto',
    })
  if (event.key === 'wwbox-theme' || event.key === null)
    usePreferencesStore.setState({ mode: isTheme(event.newValue) ? event.newValue : 'auto' })
}
const onLanguageChange = () => {
  if (usePreferencesStore.getState().languagePreference === 'auto')
    usePreferencesStore.setState({ language: resolveLanguage('auto') })
}
window.addEventListener('languagechange', onLanguageChange)
media.addEventListener('change', onSystemChange)
window.addEventListener('storage', onStorage)
apply()
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    unsubscribe()
    window.removeEventListener('languagechange', onLanguageChange)
    media.removeEventListener('change', onSystemChange)
    window.removeEventListener('storage', onStorage)
  })
