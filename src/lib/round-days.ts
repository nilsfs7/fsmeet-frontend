import { addDays, format } from 'date-fns';
import type { Round } from '@/domain/types/round';
import { formatLocalDate, isValidDate, toDate, toUtcIso } from '@/lib/date';

/** One day of an event: `value` is the local calendar day (`yyyy-MM-dd`), `iso` the UTC date that is stored for it. */
export type RoundDay = { text: string; value: string; iso: string };

type EventDates = { dateFrom: string; dateTo: string };

function hasValidDate(round: Round | undefined): round is Round & { date: string } {
  return !!round?.date && isValidDate(toDate(round.date));
}

/** Every day of the event. Contains at least the first day. */
function getEventDays({ dateFrom, dateTo }: EventDates): RoundDay[] {
  const start = toDate(dateFrom);
  const end = toDate(dateTo);
  const days: RoundDay[] = [];
  for (let date = start; days.length === 0 || date <= end; date = addDays(date, 1)) {
    days.push({
      text: format(date, 'MM/dd'),
      value: format(date, 'yyyy-MM-dd'),
      iso: toUtcIso(date),
    });
  }
  return days;
}

/**
 * Event days a round can take place on: not before the previous round and not after the next one.
 * Use `rounds.length` as index for a new round. Contains at least one day.
 */
export function getSelectableRoundDays(event: EventDates, rounds: Round[], roundIndex: number): RoundDay[] {
  const days = getEventDays(event);
  const previousDay = formatLocalDate(rounds.slice(0, roundIndex).findLast(hasValidDate)?.date, 'yyyy-MM-dd');
  const nextDay = formatLocalDate(rounds.slice(roundIndex + 1).find(hasValidDate)?.date, 'yyyy-MM-dd');

  const fromPrevious = days.filter(day => day.value >= previousDay);
  if (fromPrevious.length === 0) return days.slice(-1);

  // Ignore a next round that is itself out of order, otherwise the order could not be repaired.
  const untilNext = fromPrevious.filter(day => !nextDay || day.value <= nextDay);
  return untilNext.length > 0 ? untilNext : fromPrevious;
}

/** The round's own day if it can be selected, otherwise the day of the previous round or the first event day. */
export function getDefaultRoundDay(days: RoundDay[], round?: Round): RoundDay {
  const ownDay = formatLocalDate(round?.date, 'yyyy-MM-dd');
  return days.find(day => day.value === ownDay) ?? days[0];
}

/** Gives rounds without a valid date the day of the previous round, or the first event day. */
export function fillMissingRoundDates(event: EventDates, rounds: Round[]): Round[] {
  return rounds.reduce<Round[]>((filled, round, index) => {
    const date = hasValidDate(round) ? round.date : getSelectableRoundDays(event, [...filled, ...rounds.slice(index)], index)[0].iso;
    return [...filled, { ...round, date }];
  }, []);
}
