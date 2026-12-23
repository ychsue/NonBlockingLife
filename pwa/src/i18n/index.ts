import { useCallback } from 'react'
import { useAppStore } from '../store/appStore'
import { en } from './en'
import { zhTW } from './zh-TW'
import { ja } from './ja'

export type SupportedLocale = 'en' | 'zh-TW' | 'ja'
export type TranslationKey = keyof typeof en

const translations: Record<SupportedLocale, Record<TranslationKey, string>> = {
  en:     en as Record<TranslationKey, string>,
  'zh-TW': zhTW,
  ja,
}

function getStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage
  }

  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    return globalThis.localStorage as Storage | null
  }

  return null
}


/**
 * Returns a `t(key, vars?)` translation function bound to the current locale.
 *
 * Usage:
 *   const t = useT()
 *   t('dialog.cancel')               // → "Cancel" or "取消"
 *   t('candidates.count', { n: 5 })  // → "5 candidates" or "共 5 個候選任務"
 *
 * Adding a new language:
 *   1. Create `src/i18n/<locale>.ts` that satisfies `Record<TranslationKey, string>`
 *   2. Add it to the `translations` map above
 *   3. Add the locale to `SupportedLocale`
 */
export function useT() {
  const locale = useAppStore((s) => s.locale)
  const map = translations[locale] ?? translations['zh-TW']

  return useCallback((key: TranslationKey, vars?: Record<string, string | number>): string => {
    let str: string = map[key] ?? key
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
      }
    }
    return str
  }, [map])
}

/**
 * Returns a translation function that uses the provided maps instead of the default translations.
 * @param maps A record of translations for each supported locale. `{ <locale>: { <key>: <translation> } }`
 * @returns A translation function bound to the current locale.
 */
export function useTWithMaps<T extends string>(maps: Record<SupportedLocale, Record<T, string>>) {
  const locale = useAppStore((s) => s.locale)
  return useCallback((key: T, vars?: Record<string, string | number>): string => {
    let str: string = maps[locale]?.[key] ?? String(key)
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
      }
    }
    return str
  }, [locale])
}

/**
 * Returns a translation function that uses the provided maps instead of the default translations.
 * @param maps A record of translations for each supported locale. `{ <key>: { <locale>: <translation> } }`
 * @returns A translation function bound to the current locale.
 */
export function useTWithKeyLocaleMaps<T extends string>(maps: Record<T, Record<SupportedLocale, string>>) {
  const locale = useAppStore((s) => s.locale)
  return useCallback((key: T, vars?: Record<string, string | number>): string => {
    let str: string = maps[key]?.[locale] ?? String(key)
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
      }
    }
    return str
  }, [locale])
}


/**
 * Non-hook translation function for use outside React components.
 * Reads the current locale directly from the Zustand store state.
 */
export function getT<K extends string=TranslationKey>(tMap?: Record<SupportedLocale, Record<K, string>>) {
  const locale = useAppStore.getState().locale
  const resolveMap = tMap?? (translations as unknown as Record<SupportedLocale, Record<K, string>>)
  const map = resolveMap[locale] ?? resolveMap['zh-TW']

  return function t(key: K, vars?: Record<string, string | number>): string {
    let str: string = map[key] ?? String(key)
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
      }
    }
    return str
  }
}
