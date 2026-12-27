import { addDays } from 'date-fns';
import type { Round } from '@/domain/types/round';
import { type DateLike, formatLocalDate, isValidDate, toDate, toUtcIso } from '@/lib/date';

/** One day of an event: `value` is the local calendar day (`yyyy-MM-dd`), `iso` the UTC date that is stored for it. */
export type RoundDay = { text: string; value: string; iso: string };

type EventDates = { dateFrom: string; dateTo: string };

function hasValidDate(round: Round | undefined): round is Round & { date: string } {
  return !!round?.date && isValidDate(toDate(round.date));
}

function toRoundDay(date: DateLike): RoundDay {
  return { text: formatLocalDate(date, 'MM/dd'), value: formatLocalDate(date, 'yyyy-MM-dd'), iso: toUtcIso(date) };
}

/** Every day of the event. Contains at least the first day. */
function getEventDays({ dateFrom, dateTo }: EventDates): RoundDay[] {
  const start = toDate(dateFrom);
  const end = toDate(dateTo);
  const days: RoundDay[] = [];
  for (let date = start; days.length === 0 || date <= end; date = addDays(date, 1)) {
    days.push(toRoundDay(date));
  }
  return days;
}

/**
 * Event days a round can take place on: not before the previous round and not after the next one.
 * Use `rounds.length` as index for a new round. Contains at least one day.
 *
 * The backend compares exact timestamps, and rounds of one day can have different times (e.g. created in another time zone).
 * A day that already has a round therefore keeps the timestamp of that round.
 */
export function getSelectableRoundDays(event: EventDates, rounds: Round[], roundIndex: number): RoundDay[] {
  const time = (date: string) => toDate(date).getTime();
  const isWithinEvent = (date: string) => time(date) >= time(event.dateFrom) && time(date) <= time(event.dateTo);

  const own = rounds.slice(roundIndex, roundIndex + 1).find(hasValidDate)?.date;
  const previous = rounds.slice(0, roundIndex).findLast(hasValidDate)?.date;
  let next = rounds.slice(roundIndex + 1).find(hasValidDate)?.date;
  // Ignore a next round that is itself out of order, otherwise the order could not be repaired.
  if (previous && next && time(next) < time(previous)) next = undefined;

  const days = new Map(getEventDays(event).map(day => [day.value, day]));
  const setDay = (date: string | undefined) => {
    if (date && isWithinEvent(date)) days.set(formatLocalDate(date, 'yyyy-MM-dd'), toRoundDay(date));
  };
  setDay(next);
  setDay(previous);
  if (own && (!previous || time(own) >= time(previous)) && (!next || time(own) <= time(next))) setDay(own);

  const sortedDays = [...days.values()].sort((a, b) => a.value.localeCompare(b.value));
  const previousDay = formatLocalDate(previous, 'yyyy-MM-dd');
  const nextDay = formatLocalDate(next, 'yyyy-MM-dd');

  const fromPrevious = sortedDays.filter(day => day.value >= previousDay);
  if (fromPrevious.length === 0) return sortedDays.slice(-1);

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
