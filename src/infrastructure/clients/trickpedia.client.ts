import type { Session } from 'next-auth';
import { Platform } from '@/domain/enums/platform';
import type { Trick } from '@/domain/types/trick';
import type { TrickFilter } from '@/domain/types/trick-filter';
import { defaultHeaders } from './default-headers';
import type { CreateTrickProposalBodyDto } from './dtos/trickpedia/create-trick-proposal.body.dto';
import type { CreateTrickProposalResponseDto } from './dtos/trickpedia/create-trick-proposal.response.dto';
import type { PatchTrickBodyDto, PatchTrickProposalBodyDto } from './dtos/trickpedia/patch-trick.body.dto';
import type { ReadTricksResponseDto } from './dtos/trickpedia/read-tricks.response.dto';

const getBaseUrl = () => `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/trickpedia`;

const authHeaders = (session: Session | null) => ({
  ...defaultHeaders,
  Authorization: `Bearer ${session?.user?.accessToken}`,
});

/** Validation errors come as a list of messages. */
async function toError(response: Response): Promise<Error> {
  try {
    const { message } = await response.json();
    return Error(Array.isArray(message) ? message.join(' ') : message || response.statusText);
  } catch {
    return Error(response.statusText || `Error ${response.status}`);
  }
}

async function send(method: string, path: string, session: Session | null, body?: unknown): Promise<Response> {
  const response = await fetch(`${getBaseUrl()}${path}`, {
    method,
    headers: authHeaders(session),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) throw await toError(response);
  return response;
}

async function uploadVideo(path: string, video: File, session: Session | null): Promise<void> {
  const body = new FormData();
  body.append('file', video);

  const response = await fetch(`${getBaseUrl()}${path}`, {
    method: 'PUT',
    body,
    headers: {
      'x-platform': Platform.WEB,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (!response.ok) throw await toError(response);
}

export async function getTricks(filter: Partial<TrickFilter>, limit: number, offset: number): Promise<ReadTricksResponseDto> {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (filter.category) params.set('category', filter.category);
  if (filter.revolutions?.length) params.set('revolutions', filter.revolutions.join(','));
  if (filter.difficultyMin) params.set('difficultyMin', String(filter.difficultyMin));
  if (filter.difficultyMax) params.set('difficultyMax', String(filter.difficultyMax));
  if (filter.search) params.set('search', filter.search);
  if (filter.orderBy) params.set('orderBy', filter.orderBy);
  if (filter.order) params.set('order', filter.order);

  const response = await fetch(`${getBaseUrl()}/tricks?${params}`, { method: 'GET', headers: defaultHeaders });

  if (!response.ok) throw await toError(response);
  return await response.json();
}

/** Returns null if there is no approved trick with this id. */
export async function getTrick(id: string): Promise<Trick | null> {
  const response = await fetch(`${getBaseUrl()}/tricks/${encodeURIComponent(id)}`, { method: 'GET', headers: defaultHeaders });

  // 400: malformed id
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw await toError(response);
  return await response.json();
}

/** Reviewers only: who accepted an approved trick and when. */
export async function getTrickAcceptance(id: string, session: Session | null): Promise<{ acceptedBy: string | null; acceptedAt: string | null }> {
  const response = await send('GET', `/tricks/${encodeURIComponent(id)}/acceptance`, session);
  return await response.json();
}

export async function updateTrick(id: string, body: PatchTrickBodyDto, session: Session | null): Promise<void> {
  await send('PATCH', `/tricks/${id}`, session, body);
}

export async function deleteTrick(id: string, session: Session | null): Promise<void> {
  await send('DELETE', `/tricks/${id}`, session);
}

export async function updateTrickVideo(id: string, video: File, session: Session | null): Promise<void> {
  await uploadVideo(`/tricks/${id}/video`, video, session);
}

export async function deleteTrickVideo(id: string, session: Session | null): Promise<void> {
  await send('DELETE', `/tricks/${id}/video`, session);
}

/** Own rating, null if not rated yet. */
export async function getTrickRating(id: string, session: Session | null): Promise<number | null> {
  const response = await send('GET', `/tricks/${id}/rating`, session);
  return (await response.json()).difficulty;
}

export async function updateTrickRating(id: string, difficulty: number, session: Session | null): Promise<void> {
  await send('PUT', `/tricks/${id}/rating`, session, { difficulty });
}

/** All open proposals for admin and maintainers, only the own ones for everybody else. */
export async function getTrickProposals(session: Session | null): Promise<Trick[]> {
  const response = await send('GET', '/proposals', session);
  return await response.json();
}

/**
 * Creates a proposal together with its optional video in one multipart request.
 * Null values are left out, the backend treats missing fields as null.
 */
export async function createTrickProposal(body: CreateTrickProposalBodyDto, video: File | null, session: Session | null): Promise<CreateTrickProposalResponseDto> {
  const form = new FormData();
  for (const [key, value] of Object.entries(body)) {
    if (value !== null && value !== undefined) form.append(key, String(value));
  }
  if (video) form.append('file', video);

  const response = await fetch(`${getBaseUrl()}/proposals`, {
    method: 'POST',
    body: form,
    headers: {
      'x-platform': Platform.WEB,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (!response.ok) throw await toError(response);
  return await response.json();
}

export async function updateTrickProposal(id: string, body: PatchTrickProposalBodyDto, session: Session | null): Promise<void> {
  await send('PATCH', `/proposals/${id}`, session, body);
}

export async function acceptTrickProposal(id: string, session: Session | null): Promise<void> {
  await send('POST', `/proposals/${id}/accept`, session);
}

export async function rejectTrickProposal(id: string, session: Session | null): Promise<void> {
  await send('DELETE', `/proposals/${id}`, session);
}

export async function updateTrickProposalVideo(id: string, video: File, session: Session | null): Promise<void> {
  await uploadVideo(`/proposals/${id}/video`, video, session);
}

export async function deleteTrickProposalVideo(id: string, session: Session | null): Promise<void> {
  await send('DELETE', `/proposals/${id}/video`, session);
}

export async function getTrickpediaMaintainers(session: Session | null): Promise<string[]> {
  const response = await send('GET', '/maintainers', session);
  const maintainers: { username: string }[] = await response.json();
  return maintainers.map(maintainer => maintainer.username);
}

export async function addTrickpediaMaintainer(username: string, session: Session | null): Promise<void> {
  await send('POST', '/maintainers', session, { username });
}

export async function removeTrickpediaMaintainer(username: string, session: Session | null): Promise<void> {
  await send('DELETE', `/maintainers/${encodeURIComponent(username)}`, session);
}
