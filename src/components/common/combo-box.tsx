'use client';

import * as React from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MenuItem } from '@/domain/types/menu-item';
import { useTranslations } from 'next-intl';

interface IComboboxProps {
  menus: MenuItem[];
  value: string;
  searchEnabled?: boolean;
  label?: string;
  className?: string;
  id?: string;
  required?: boolean;
  error?: string;
  onChange: (value: any) => void;
}

const ComboBox = ({ menus, value, searchEnabled = false, label, className, id, required, error, onChange }: IComboboxProps) => {
  const t = useTranslations('global/ui');
  const resolvedLabel = label ?? t('select');
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} variant="outline" role="combobox" aria-expanded={open} aria-required={required || undefined} aria-invalid={error ? true : undefined} aria-describedby={error && id ? `${id}-error` : undefined} className={cn('min-w-[140px] justify-between bg-transparent hover:border-primary truncate', error && 'border-critical focus-visible:ring-critical/30', className)}>
          <div className="truncate">{value ? menus.find(menu => menu.value === value)?.text : resolvedLabel}</div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className={cn('w-[140px] p-0', className)}>
        <Command>
          {searchEnabled && <CommandInput placeholder={t('search')} />}
          <CommandEmpty>{t('noData')}</CommandEmpty>
          <CommandGroup className={cn('max-h-[300px] overflow-y-auto', className)}>
            {menus.map(menu => (
              <CommandItem
                key={menu.text}
                value={menu.text}
                onSelect={currentValue => {
                  const menuItem = menus.find(item => {
                    return item.text.toLowerCase() === currentValue.toLowerCase();
                  });

                  setOpen(false);
                  onChange(menuItem?.value);
                }}
              >
                <Check className={cn('mr-2 h-4 w-4', value === menu.value ? 'opacity-100' : 'opacity-0')} />
                {menu.text}
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export default ComboBox;
