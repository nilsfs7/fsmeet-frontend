import type { Session } from 'next-auth';
import { AdministrativeUser } from '@/domain/enums/administrative-user';
import { UserType } from '@/domain/enums/user-type';
import { UserVerificationState } from '@/domain/enums/user-verification-state';
import type { TrickpediaAccess } from '@/domain/types/trickpedia-access';
import { getTrickpediaMaintainers } from '@/infrastructure/clients/trickpedia.client';
import { getUser } from '@/infrastructure/clients/user.client';

/** The session holds neither user type nor verification state, so both are read from the profile. */
export async function getTrickpediaAccess(session: Session | null): Promise<TrickpediaAccess> {
  const username = session?.user?.username;

  const [user, maintainers] = username
    ? await Promise.all([getUser(username, session).catch(() => null), getTrickpediaMaintainers(session).catch(() => [] as string[])])
    : [null, []];

  const isAdmin = username === AdministrativeUser.ADMIN;
  const isReviewer = isAdmin || (!!username && maintainers.includes(username));
  const isFreestyler = user?.type === UserType.FREESTYLER;
  const isVerified = user?.verificationState === UserVerificationState.VERIFIED;

  return {
    isLoggedIn: !!username,
    isAdmin,
    isReviewer,
    isFreestyler,
    isVerified,
    isVerificationPending: user?.verificationState === UserVerificationState.VERIFICATION_PENDING,
    canPropose: isFreestyler || isReviewer,
    canRate: isFreestyler && isVerified,
  };
}
