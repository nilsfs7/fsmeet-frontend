'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Dialog from '@/components/dialog';
import type { Round } from '@/domain/types/round';
import { formatLocalDate } from '@/lib/date';
import { getDefaultRoundDay, getSelectableRoundDays } from '@/lib/round-days';
import { Input } from '@/components/ui/input';
import { useTranslations } from 'next-intl';
import { DialogDaySelect, DialogField, DialogToggle, dialogFormClassName } from './dialog-fields';

interface IDialogProps {
  title: string;
  queryParam: string;
  onCancel?: () => void;
  onConfirm?: (roundIndex: number, roundName: string, roundDate: string, roundTimeLimit: boolean, advancingTotal: number) => void;
  cancelText?: string;
  confirmText?: string;
  event: { dateFrom: string; dateTo: string };
  rounds: Round[];
}

const DialogEditRound = ({ title, queryParam, onCancel, onConfirm, cancelText, confirmText, event, rounds }: IDialogProps) => {
  const t = useTranslations('/events/eventid/comps/compid/edit/mode');

  const searchParams = useSearchParams();
  const showDialog = searchParams?.get(queryParam);
  const rname = searchParams?.get('rname') || '';
  const rTimeLimit = searchParams?.get('rtimelimit') === 'true';
  const radvancing = +(searchParams?.get('radvancing') || 1);
  const roundIndex = +(searchParams?.get('rid') || 0);

  const [roundName, setRoundName] = useState<string>('');
  const [advancingTotal, setAdvancingTotal] = useState<number>(1);
  const [selectedDay, setSelectedDay] = useState<string>('');
  const [roundTimeLimit, setRoundTimeLimit] = useState<boolean>(false);

  const round = rounds[roundIndex];
  const days = getSelectableRoundDays(event, rounds, roundIndex);
  const day = days.find(d => d.value === selectedDay) ?? getDefaultRoundDay(days, round);
  // Keep the stored date when the day was not changed.
  const roundDate = round?.date && formatLocalDate(round.date, 'yyyy-MM-dd') === day.value ? round.date : day.iso;

  useEffect(() => {
    if (showDialog === '1') {
      setRoundName(rname);
      setSelectedDay('');
      setAdvancingTotal(radvancing);
      setRoundTimeLimit(rTimeLimit);
    }
  }, [showDialog, roundIndex, rname, rTimeLimit, radvancing]);

  return (
    <Dialog
      title={title}
      queryParam={queryParam}
      onCancel={onCancel}
      onConfirm={() => {
        onConfirm && onConfirm(roundIndex, roundName, roundDate, roundTimeLimit, advancingTotal);
      }}
      cancelText={cancelText}
      confirmText={confirmText}
    >
      <div className={dialogFormClassName}>
        <DialogField label={t('dlgEditRoundName')} htmlFor="input-round-name">
          <Input id="input-round-name" value={roundName} onChange={e => setRoundName(e.currentTarget.value)} />
        </DialogField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DialogField label={t('dlgEditRoundDay')} htmlFor="input-round-day">
            <DialogDaySelect id="input-round-day" menus={days} value={day.value} onChange={setSelectedDay} />
          </DialogField>

          <DialogField label={t('dlgEditRoundPlayersAdvancing')} htmlFor="input-advancingTotal">
            <Input
              id="input-advancingTotal"
              type="number"
              inputMode="numeric"
              min={1}
              value={advancingTotal}
              onChange={e => {
                setAdvancingTotal(+e.currentTarget.value);
              }}
            />
          </DialogField>
        </div>

        <DialogToggle id="input-time-limit" label={t('dlgEditRoundTimeLimit')} checked={roundTimeLimit} onCheckedChange={setRoundTimeLimit} />
      </div>
    </Dialog>
  );
};

export default DialogEditRound;
