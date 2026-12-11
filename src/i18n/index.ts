import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { desktopBootstrap } from '#src/lib/bootstrap.ts'
import {
  translations,
  appLanguages,
  defaultLanguage,
  detectLanguage,
  isLanguage,
  type AppLanguage,
} from './resources.ts'
export { appLanguages, isLanguage, languageOptions, type AppLanguage } from './resources.ts'
export const languageKey = 'wwbox-language'

export function browserLanguage() {
  if (typeof window === 'undefined') return defaultLanguage
  const { languages, language } = window.navigator
  return detectLanguage(languages?.length ? languages : [language])
}

export type LanguagePreference = AppLanguage | 'auto'
export const isLanguagePreference = (value: unknown): value is LanguagePreference =>
  value === 'auto' || isLanguage(value)

export function initialLanguagePreference(): LanguagePreference {
  if (typeof window === 'undefined') return 'auto'
  if (window.__WUWA_TAURI__ || window.__WUWA_TEST_HOST__?.webview)
    return isLanguagePreference(desktopBootstrap?.language) ? desktopBootstrap.language : 'auto'
  try {
    const saved = localStorage.getItem(languageKey)
    if (isLanguagePreference(saved)) return saved
  } catch {
    /* Browser storage is optional. */
  }
  return 'auto'
}
export const resolveLanguage = (preference: LanguagePreference): AppLanguage =>
  preference === 'auto'
    ? typeof window !== 'undefined' &&
      (window.__WUWA_TAURI__ || window.__WUWA_TEST_HOST__?.webview) &&
      isLanguage(window.__WUWA_HOST__?.systemLanguage)
      ? window.__WUWA_HOST__.systemLanguage
      : browserLanguage()
    : preference

void i18n.use(initReactI18next).init({
  resources: Object.fromEntries(
    appLanguages.map((code) => [code, { translation: translations[code] }]),
  ),
  lng: resolveLanguage(initialLanguagePreference()),
  fallbackLng: defaultLanguage,
  supportedLngs: appLanguages,
  load: 'currentOnly',
  initAsync: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
})
export default i18n
export const tr = (key: string, values?: Record<string, unknown>): string =>
  i18n.t(key, values ?? {})
export const formatDate = (value: string) =>
  new Date(value).toLocaleString(i18n.language, { hour12: false })
