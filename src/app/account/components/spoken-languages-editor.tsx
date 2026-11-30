'use client';

import { useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { IconChevronDown, IconChevronUp, IconX } from '@tabler/icons-react';
import ComboBox from '@/components/common/combo-box';
import { Button } from '@/components/ui/button';
import { getSpokenLanguageMenus, MAX_SPOKEN_LANGUAGES, spokenLanguageLabel } from '@/domain/constants/spoken-languages';

interface SpokenLanguagesEditorProps {
  languages: string[];
  onChange: (languages: string[]) => void;
}

/** Ordered list of 0–5 spoken languages with add, remove and up/down controls. */
export function SpokenLanguagesEditor({ languages, onChange }: SpokenLanguagesEditorProps) {
  const t = useTranslations('/account');
  const locale = useLocale();
  const selected = languages;
  const addMenus = useMemo(() => getSpokenLanguageMenus(locale, selected), [locale, selected]);

  const move = (index: number, offset: number) => {
    const nextIndex = index + offset;
    if (nextIndex < 0 || nextIndex >= selected.length) return;
    const next = [...selected];
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item);
    onChange(next);
  };

  const add = (code: string | undefined) => {
    if (!code || selected.includes(code) || selected.length >= MAX_SPOKEN_LANGUAGES) return;
    onChange([...selected, code]);
  };

  const atMax = selected.length >= MAX_SPOKEN_LANGUAGES;

  return (
    <div className="flex flex-col gap-2">
      {selected.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('tabGeneralSpokenLanguagesEmpty')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {selected.map((code, index) => (
            <li key={code} className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-background px-2 py-1.5 sm:px-3">
              <span className="w-5 shrink-0 text-center text-xs tabular-nums text-muted-foreground" aria-hidden>
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{spokenLanguageLabel(code, locale)}</span>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={index === 0}
                  aria-label={t('tabGeneralSpokenLanguagesMoveUp')}
                  title={t('tabGeneralSpokenLanguagesMoveUp')}
                  onClick={() => move(index, -1)}
                >
                  <IconChevronUp className="h-4 w-4" stroke={1.75} />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={index === selected.length - 1}
                  aria-label={t('tabGeneralSpokenLanguagesMoveDown')}
                  title={t('tabGeneralSpokenLanguagesMoveDown')}
                  onClick={() => move(index, 1)}
                >
                  <IconChevronDown className="h-4 w-4" stroke={1.75} />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  aria-label={t('tabGeneralSpokenLanguagesRemove')}
                  title={t('tabGeneralSpokenLanguagesRemove')}
                  onClick={() => onChange(selected.filter(item => item !== code))}
                >
                  <IconX className="h-4 w-4" stroke={1.75} />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {atMax ? (
        <p className="text-sm text-muted-foreground">{t('tabGeneralSpokenLanguagesMaxReached')}</p>
      ) : (
        <ComboBox
          menus={addMenus}
          value=""
          searchEnabled
          label={t('tabGeneralSpokenLanguagesAdd')}
          className="w-full"
          onChange={(value: string) => add(value)}
        />
      )}
    </div>
  );
}
