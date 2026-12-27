import { Competition } from '@/domain/types/competition';
import { createRound, type Round } from '@/domain/types/round';
import { Session } from 'next-auth';
import { CreateRoundBodyDto } from './dtos/competition/create-round.body.dto';
import { PutCompetitionOrderBodyDto } from './dtos/competition/put-competition-order.body.dto';
import { CreateMatchBodyDto } from './dtos/competition/create-match.body.dto';
import { ReadPartialUser1ResponseDto } from './dtos/user/read-partial-user-1.response.dto';
import { defaultHeaders } from './default-headers';
import { createMatch } from '@/domain/types/match';
import { CompetitionType } from '@/domain/enums/competition-type';

/** Backend validation errors can be a string or a list of strings. */
function toErrorMessage(error: { message?: unknown } | null): string {
  const message = error?.message;
  if (Array.isArray(message)) return message.filter(m => typeof m === 'string').join(' ');
  return typeof message === 'string' && message ? message : 'Request failed.';
}

export async function getCompetitions(eventId: string | null, compType: CompetitionType | null): Promise<Competition[]> {
  let url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions?`;

  if (eventId) {
    url += `&eventId=${eventId}`;
  }

  if (compType) {
    url += `&type=${compType}`;
  }

  const response = await fetch(url, {
    method: 'GET',
  });

  if (response.ok) {
    return await response.json();
  } else {
    throw Error(`Error fetching competitions.`);
  }
}

export async function getCompetition(compId: string): Promise<Competition> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${compId}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      ...defaultHeaders,
    },
  });

  if (response.ok) {
    console.info('Getting competition successful');
    return await response.json();
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function getCompetitionParticipants(compId: string): Promise<ReadPartialUser1ResponseDto[]> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${compId}/participants`;

  const response = await fetch(url, { method: 'GET' });
  return await response.json();
}

export async function getRounds(compId: string): Promise<Round[]> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${compId}/rounds`;

  const response = await fetch(url, { method: 'GET' });
  const rnds: Round[] = await response.json();

  const rounds: Round[] = rnds.map((rnd: Round) => {
    const matches = [...rnd.matches]
      .map(mtch => createMatch(mtch.matchIndex, mtch.name, mtch.time, mtch.isExtraMatch, mtch.slots, mtch.matchSlots, mtch.id))
      .sort((a, b) => (a.matchIndex > b.matchIndex ? 1 : -1)); // override auto generated matches (TODO: geht besser) TODO #2: keine ahnung ob das hier überhaupt noch gebraucht wird

    return createRound(rnd.roundIndex, rnd.name, rnd.date, rnd.timeLimit, rnd.advancingTotal, matches);
  });

  return rounds;
}

export async function createCompetition(eventId: string, comp: Competition, session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions`;

  const body = JSON.stringify({
    eventId: eventId,
    name: comp?.name.trim(),
    ...(comp.alias?.trim() ? { alias: comp.alias.trim().toLowerCase() } : {}),
    type: comp.type,
    gender: comp.gender,
    maxAge: comp?.maxAge,
    maxAmountParticipants: comp.maxAmountParticipants,
    isFollowUpCompetition: comp.isFollowUpCompetition,
    registrationEnabled: comp.registrationEnabled,
    participationFee: comp.participationFee,
    description: comp?.description.trim(),
    rules: comp?.rules.trim(),
    judges: comp.judges.map(judge => {
      return judge.username;
    }),
  });

  const response = await fetch(url, {
    method: 'POST',
    body: body,
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Creating competition successful');
  } else {
    const error = await response.json().catch(() => null);
    throw Error(toErrorMessage(error));
  }
}

export async function createCompetitionParticipation(compId: string, username: string, session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${compId}/participants`;

  const body = JSON.stringify({
    username: `${username}`,
  });

  const response = await fetch(url, {
    method: 'POST',
    body: body,
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Creating competition participation successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function createRounds(compId: string, rounds: Round[], session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${compId}/rounds`;

  const body = JSON.stringify(
    rounds.map(round => {
      const matchDtos: CreateMatchBodyDto[] = round.matches.map(match => {
        return new CreateMatchBodyDto(match.matchIndex, match.name, match.time, match.isExtraMatch, match.slots);
      });
      return new CreateRoundBodyDto(round.roundIndex, round.name, round.date, round.timeLimit, matchDtos, round.advancingTotal);
    }),
  );

  const response = await fetch(url, {
    method: 'POST',
    body: body,
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Creating rounds successful');
  } else {
    const error = await response.json().catch(() => null);
    throw Error(toErrorMessage(error));
  }
}

export async function updateCompetition(comp: Competition, session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${comp.id}`;

  const body = JSON.stringify({
    name: comp?.name.trim(),
    // omit to leave unchanged; an empty string clears the alias
    ...(comp.alias !== undefined && comp.alias !== null ? { alias: comp.alias.trim().toLowerCase() } : {}),
    maxAge: comp?.maxAge,
    maxAmountParticipants: comp.maxAmountParticipants,
    isFollowUpCompetition: comp.isFollowUpCompetition,
    registrationEnabled: comp.registrationEnabled,
    participationFee: comp.participationFee,
    description: comp?.description.trim(),
    rules: comp?.rules.trim(),
    judges: comp.judges.map(judge => {
      return judge.username;
    }),
  });

  const response = await fetch(url, {
    method: 'PATCH',
    body: body,
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Updating competition successful');
  } else {
    const error = await response.json().catch(() => null);
    throw Error(toErrorMessage(error));
  }
}

/** Replaces the listing order of every competition of an event. The first id receives index 0. */
export async function updateCompetitionOrder(eventId: string, competitionIds: string[], session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/order`;

  const body = new PutCompetitionOrderBodyDto(eventId, competitionIds);

  const response = await fetch(url, {
    method: 'PUT',
    body: JSON.stringify(body),
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Updating competition order successful');
    return;
  }

  const error = await response.json();
  throw Error(error.message);
}

export async function updateRounds(compId: string, rounds: Round[], session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${compId}/rounds`;

  const body = JSON.stringify(rounds);

  const response = await fetch(url, {
    method: 'PUT',
    body: body,
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Updating rounds successful');
  } else {
    const error = await response.json().catch(() => null);
    throw Error(toErrorMessage(error));
  }
}

export async function updateMatchSlots(eventId: string, compId: string, matchId: string, slotIndex: number, username: string, result: number | undefined, session: Session | null): Promise<any> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${compId}/matches/${matchId}/slots`;

  const body = JSON.stringify({
    eventId: eventId,
    slotIndex: slotIndex,
    name: username,
    result: result,
  });

  const response = await fetch(url, {
    method: 'PUT',
    body: body,
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info(`match ${matchId} updated.`);
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
  return response;
}

export async function deleteCompetition(compId: string, session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${compId}`;

  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Deleting competition successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function deleteCompetitionParticipation(compId: string, username: string, session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${compId}/participants`;

  const body = JSON.stringify({
    username: `${username}`,
  });

  const response = await fetch(url, {
    method: 'DELETE',
    body: body,
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Removing competition participation successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function deleteRounds(compId: string, session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/competitions/${compId}/rounds`;

  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Deleting rounds successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}
