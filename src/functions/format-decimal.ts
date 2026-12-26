import { htmlLangForLocale } from '@/i18n/locales';

/** Formats a number with at most one decimal for an app locale (e.g. "2.5" or "2,5"), always with latin digits. */
export function formatDecimal(value: number, locale: string): string {
  return new Intl.NumberFormat(htmlLangForLocale(locale), { maximumFractionDigits: 1, numberingSystem: 'latn' }).format(value);
}
