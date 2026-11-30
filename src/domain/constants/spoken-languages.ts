import { MenuItem } from '@/domain/types/menu-item';
import { toIntlLocale } from '@/lib/format-date';

/** Max number of spoken languages a user can store, in order of strength. */
export const MAX_SPOKEN_LANGUAGES = 5;

/**
 * ISO 639-1 codes offered in the spoken-languages picker.
 * Names are resolved at runtime via Intl.DisplayNames so they follow the UI locale.
 */
export const SPOKEN_LANGUAGE_CODES: readonly string[] = [
  'af', 'am', 'ar', 'az', 'be', 'bg', 'bn', 'bs', 'ca', 'cs',
  'cy', 'da', 'de', 'el', 'en', 'eo', 'es', 'et', 'eu', 'fa',
  'fi', 'fr', 'ga', 'gl', 'gu', 'ha', 'he', 'hi', 'hr', 'ht',
  'hu', 'hy', 'id', 'ig', 'is', 'it', 'ja', 'ka', 'kk', 'km',
  'kn', 'ko', 'ku', 'ky', 'lb', 'lo', 'lt', 'lv', 'mk', 'ml',
  'mn', 'mr', 'ms', 'mt', 'my', 'ne', 'nl', 'no', 'pa', 'pl',
  'ps', 'pt', 'ro', 'ru', 'rw', 'si', 'sk', 'sl', 'so', 'sq',
  'sr', 'sv', 'sw', 'ta', 'te', 'th', 'tk', 'tl', 'tr', 'uk',
  'ur', 'uz', 'vi', 'yo', 'zh', 'zu',
];

/** Lowercase ISO 639-1 codes, unique, at most MAX_SPOKEN_LANGUAGES, order preserved. */
export function normalizeSpokenLanguages(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of value) {
    if (typeof item !== 'string') continue;
    const code = item.trim().toLowerCase().split(/[-_]/)[0];
    if (!/^[a-z]{2}$/.test(code) || seen.has(code)) continue;
    seen.add(code);
    result.push(code);
    if (result.length >= MAX_SPOKEN_LANGUAGES) break;
  }

  return result;
}

export function spokenLanguageLabel(code: string, appLocale: string | undefined): string {
  try {
    return new Intl.DisplayNames([toIntlLocale(appLocale)], { type: 'language' }).of(code) || code;
  } catch {
    return code;
  }
}

/** Localized, alphabetically sorted menu of languages that can still be added. */
export function getSpokenLanguageMenus(appLocale: string | undefined, exclude: readonly string[] = []): MenuItem[] {
  const excluded = new Set(exclude);
  const intlLocale = toIntlLocale(appLocale);

  return SPOKEN_LANGUAGE_CODES.filter(code => !excluded.has(code))
    .map(code => ({ value: code, text: spokenLanguageLabel(code, appLocale) }))
    .sort((a, b) => a.text.localeCompare(b.text, intlLocale));
}
