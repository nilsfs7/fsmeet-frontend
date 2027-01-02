import { toBirthdayDateOnly } from '@/lib/date';
import { UserType } from '@/domain/enums/user-type';
import { UserVerificationState } from '@/domain/enums/user-verification-state';
import { JobProfileState } from '@/domain/enums/job-profile-state';
import { JobPreferredTravelMethod } from '@/domain/enums/job-preferred-travel-method';
import { CurrencyCode } from '@/domain/enums/currency-code';
import { normalizeSpokenLanguages } from '@/domain/constants/spoken-languages';
import { User } from '@/domain/types/user';
import { Session } from 'next-auth';
import { DeleteUserBodyDto } from './dtos/user/delete-user.body.dto';
import { Gender } from '@/domain/enums/gender';
import { CreateUserBodyDto } from './dtos/user/create-user.body.dto';
import { UpdateUserBodyDto } from './dtos/user/update-user.body.dto';
import { UpdatePrivateUserInfoBodyDto } from './dtos/user/update-private-user-info.body.dto';
import { PatchWffaIdBodyDto } from './dtos/user/patch-wffa-id.body.dto';
import { CreateStripeAccountOnboardingLinkBodyDto } from './dtos/user/create-stripe-account-onboarding-link.body.dto';
import { ReadAccountOnboardingLinkResponseDto } from './dtos/user/read-stripe-account-link.response.dto';
import { ReadStripeAccountIdResponseDto } from './dtos/user/read-stripe-account-id.response.dto';
import { ReadStripeLoginLinkResponseDto } from './dtos/user/read-stripe-login-link.response.dto';
import { defaultHeaders } from './default-headers';
import { Platform } from '@/domain/enums/platform';
import { CreateUserConfirmBodyDto } from './dtos/user/create-user-confirm.body.dto';
import { CreateScheduleMapListingRemindersResponseDto } from './dtos/user/create-schedule-map-listing-reminders.response.dto';

export async function getUser(username: string, session?: Session | null): Promise<User> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/${username}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    const data: any = await response.json();

    const user: User = {
      username: data.username,
      type: data.type,
      imageUrl: data.imageUrl,
      firstName: data.firstName,
      lastName: data.lastName,
      nickName: data.nickName,
      gender: data.gender,
      strongFoot: data.strongFoot ?? null,
      countryCode: data.countryCode,
      continentalCode: data.continentalCode,
      spokenLanguages: normalizeSpokenLanguages(data.spokenLanguages),
      age: data.age,
      freestyleSince: data.freestyleSince,
      instagramHandle: data.instagramHandle,
      tikTokHandle: data.tikTokHandle,
      youTubeHandle: data.youTubeHandle,
      website: data.website,
      verificationState: data.verificationState,
      jobProfileState: data.job?.profileState,
      jobOfferShows: data.job?.offerShows,
      jobOfferWalkActs: data.job?.offerWalkActs,
      jobOfferWorkshops: data.job?.offerWorkshops,
      jobBio: data.job?.bio ?? null,
      birthday: toBirthdayDateOnly(data.private?.birthday),
      tShirtSize: data.private?.tShirtSize,
      houseNumber: data.private?.houseNumber,
      street: data.private?.street,
      postCode: data.private?.postCode,
      city: data.private?.city,
      exposeLocation: data.private?.exposeLocation,
      locLatitude: data.private?.locLatitude,
      locLongitude: data.private?.locLongitude,
      phoneCountryCode: data.private?.phoneCountryCode,
      jobAcceptTerms: data.private?.jobAcceptTerms,
      jobShowExperience: data.private?.jobShowExperience,
      jobCarAvailable: data.private?.jobCarAvailable,
      jobPreferredTravelMethod: data.private?.jobPreferredTravelMethod ?? JobPreferredTravelMethod.PUBLIC_TRANSPORT,
      jobMileageFee: data.private?.jobMileageFee != null ? Math.round(Number(data.private.jobMileageFee)) : undefined,
      jobCurrencyCode: data.private?.jobCurrencyCode ?? CurrencyCode.EUR,
      phoneNumber: data.private?.phoneNumber,
      stripeAccountId: data.private?.stripeAccountId,
      preferredLanguageCode: data.private?.preferredLanguageCode,
      pendingEmail: data.private?.pendingEmail ?? null,
      wffaId: data.wffaId,
      isWffaMember: data.isWffaMember,
    };

    return user;
  } else {
    throw Error('Error fetching user.');
  }
}

export async function getUsers(type?: UserType, gender?: Gender, countryCode?: string, continentalCode?: string, hasWffaId?: boolean, hasLocation?: boolean, withDeleted?: boolean): Promise<User[]> {
  let url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users?`;

  if (type) {
    url += `type=${type}`;
  }

  if (gender) {
    url += `&gender=${gender}`;
  }

  if (countryCode) {
    url += `&countryCode=${countryCode}`;
  }

  if (continentalCode) {
    url += `&continentalCode=${continentalCode}`;
  }

  if (hasWffaId !== undefined) {
    url += `&hasWffaId=${hasWffaId}`;
  }

  if (hasLocation) {
    url += `&hasLocation=${hasLocation}`;
  }

  if (withDeleted) {
    url += `&withDeleted=${withDeleted}`;
  }

  const response = await fetch(url, {
    method: 'GET',
  });

  const data: any[] = await response.json();
  const users: User[] = [];

  data.map(data => {
    const user: User = {
      username: data.username,
      type: data.type,
      imageUrl: data.imageUrl,
      firstName: data.firstName,
      lastName: data.lastName,
      nickName: data.nickName,
      gender: data.gender,
      strongFoot: data.strongFoot ?? null,
      countryCode: data.countryCode,
      continentalCode: data.continentalCode,
      spokenLanguages: normalizeSpokenLanguages(data.spokenLanguages),
      age: data.age,
      freestyleSince: data.freestyleSince,
      instagramHandle: data.instagramHandle,
      tikTokHandle: data.tikTokHandle,
      youTubeHandle: data.youTubeHandle,
      website: data.website,
      verificationState: data.verificationState,
      jobProfileState: data.job?.profileState,
      jobOfferShows: data.job?.offerShows,
      jobOfferWalkActs: data.job?.offerWalkActs,
      jobOfferWorkshops: data.job?.offerWorkshops,
      jobBio: data.job?.bio ?? null,
      birthday: toBirthdayDateOnly(data.private?.birthday),
      tShirtSize: data.private?.tShirtSize,
      houseNumber: data.private?.houseNumber,
      street: data.private?.street,
      postCode: data.private?.postCode,
      city: data.private?.city,
      exposeLocation: data.private?.exposeLocation,
      locLatitude: data.private?.locLatitude,
      locLongitude: data.private?.locLongitude,
      jobAcceptTerms: data.private?.jobAcceptTerms,
      jobShowExperience: data.private?.jobShowExperience,
      jobCarAvailable: data.private?.jobCarAvailable,
      jobPreferredTravelMethod: data.private?.jobPreferredTravelMethod ?? JobPreferredTravelMethod.PUBLIC_TRANSPORT,
      jobMileageFee: data.private?.jobMileageFee != null ? Math.round(Number(data.private.jobMileageFee)) : undefined,
      jobCurrencyCode: data.private?.jobCurrencyCode ?? CurrencyCode.EUR,
      phoneCountryCode: data.private?.phoneCountryCode,
      phoneNumber: data.private?.phoneNumber,
      stripeAccountId: data.private?.stripeAccountId,
      preferredLanguageCode: data.private?.preferredLanguageCode,
      wffaId: data.wffaId,
      isWffaMember: data.isWffaMember,
    };

    users.push(user);
  });

  return users;
}

export async function createConfirmUser(username: string, requestToken: string): Promise<boolean> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/${username}/confirm`;

  const body = new CreateUserConfirmBodyDto(requestToken);

  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: {
      ...defaultHeaders,
    },
  });

  if (response.status == 201) {
    return true;
  }

  return false;
}

export async function createUser(username: string, type: UserType, email: string, password: string, firstName: string, gender: Gender | null, countryCode: string | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users`;

  const body = new CreateUserBodyDto(username, type, email, password, firstName, gender, countryCode);

  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: {
      ...defaultHeaders,
    },
  });

  if (response.ok) {
    console.info('Creating user successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function createPasswordReset(usernameOrEmail: string): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/password/reset`;

  const body = JSON.stringify({
    usernameOrEmail: usernameOrEmail,
  });

  const response = await fetch(url, {
    method: 'POST',
    body: body,
    headers: {
      ...defaultHeaders,
    },
  });

  if (response.ok) {
    console.info('Password reset request successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function updateUser(user: User, session: Session | null): Promise<User> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users`;

  const body = new UpdateUserBodyDto(
    user.username,
    //@ts-ignore TODO
    user.firstName,
    user.lastName,
    user.nickName,
    user.gender,
    user.countryCode,
    normalizeSpokenLanguages(user.spokenLanguages),
    user.strongFoot,
    user.freestyleSince,
    user.instagramHandle,
    user.tikTokHandle,
    user.youTubeHandle,
    user.website,
    user.jobOfferShows,
    user.jobOfferWalkActs,
    user.jobOfferWorkshops,
    user.jobBio?.trim() ? user.jobBio.trim() : null,
    new UpdatePrivateUserInfoBodyDto(
      toBirthdayDateOnly(user.birthday),
      //@ts-ignore TODO
      user.tShirtSize,
      user.houseNumber,
      user.street,
      user.postCode,
      user.city,
      user.exposeLocation,
      user.jobAcceptTerms,
      user.jobShowExperience,
      user.jobCarAvailable,
      user.jobPreferredTravelMethod ?? JobPreferredTravelMethod.PUBLIC_TRANSPORT,
      Number.isFinite(Number(user.jobMileageFee)) ? Math.round(Number(user.jobMileageFee)) : 30,
      user.jobCurrencyCode ?? CurrencyCode.EUR,
      user.phoneCountryCode,
      user.phoneNumber,
      user.preferredLanguageCode,
    ),
  );

  const response = await fetch(url, {
    method: 'PATCH',
    body: JSON.stringify(body),
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    const user: any = await response.json();
    user.tShirtSize = user.private?.tShirtSize;
    user.houseNumber = user.private?.houseNumber;
    user.street = user.private?.street;
    user.postCode = user.private?.postCode;
    user.city = user.private?.city;
    user.exposeLocation = user.private?.exposeLocation;
    user.locLatitude = user.private?.locLatitude;
    user.locLongitude = user.private?.locLongitude;
    user.jobAcceptTerms = user.private?.jobAcceptTerms;
    user.jobOfferShows = user.private?.jobOfferShows;
    user.jobOfferWalkActs = user.private?.jobOfferWalkActs;
    user.jobOfferWorkshops = user.private?.jobOfferWorkshops;
    user.jobBio = user.job?.bio ?? null;
    user.jobShowExperience = user.private?.jobShowExperience;
    user.jobCarAvailable = user.private?.jobCarAvailable;
    user.jobPreferredTravelMethod = user.private?.jobPreferredTravelMethod ?? JobPreferredTravelMethod.PUBLIC_TRANSPORT;
    user.jobMileageFee = user.private?.jobMileageFee != null ? Math.round(Number(user.private.jobMileageFee)) : undefined;
    user.jobCurrencyCode = user.private?.jobCurrencyCode ?? CurrencyCode.EUR;
    user.phoneCountryCode = user.private?.phoneCountryCode;
    user.phoneNumber = user.private?.phoneNumber;
    user.preferredLanguageCode = user.private?.preferredLanguageCode;
    user.pendingEmail = user.private?.pendingEmail ?? null;
    user.spokenLanguages = normalizeSpokenLanguages(user.spokenLanguages);
    user.strongFoot = user.strongFoot ?? null;

    console.info('Updating user info successful');

    return user;
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function updateUserImage(image: any, session: Session | null): Promise<string> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/image`;

  const body = new FormData();
  body.append('file', image);

  const response = await fetch(url, {
    method: 'PUT',
    body: body,
    headers: {
      'x-platform': Platform.WEB,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Updating user image successful');

    const resBody = await response.json();
    return resBody.imageUrl;
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function updateUserPassword(requestToken: string, password: string): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/password/reset`;

  const body = JSON.stringify({ requestToken: requestToken, password: password });

  const response = await fetch(url, {
    method: 'PATCH',
    body: body,
    headers: {
      ...defaultHeaders,
    },
  });

  if (response.ok) {
    console.info('Updating password successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function updateUserVerificationState(session: Session | null, username: string, verificationState: UserVerificationState): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/verification-state`;

  const body = JSON.stringify({
    username: username,
    verificationState: verificationState,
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
    console.info('Updating user verification state successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function updateJobProfileState(session: Session | null, username: string, jobProfileState: JobProfileState): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/job-profile-state`;

  const body = JSON.stringify({
    username,
    jobProfileState,
  });

  const response = await fetch(url, {
    method: 'PATCH',
    body,
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Updating job profile state successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function updateUserWffaId(session: Session | null, username: string, wffaId: string): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/wffaid`;

  const body = new PatchWffaIdBodyDto(username, wffaId);

  const response = await fetch(url, {
    method: 'PATCH',
    body: JSON.stringify(body),
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Updating user WFFA ID successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function deleteUser(username: string, session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users`;

  const body = new DeleteUserBodyDto(username);

  const response = await fetch(url, {
    method: 'DELETE',
    body: JSON.stringify(body),
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Deleting user info successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function deleteUserImage(session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/image`;

  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    console.info('Deleting user image successful');
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function createStripeAccount(session: Session | null): Promise<string> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/stripe/account`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    const dto: ReadStripeAccountIdResponseDto = await response.json();

    console.info('Creating Stripe account successful');
    return dto.stripeAccountId;
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

export async function createStripeAccountOnboardingLink(refreshUrl: string, returnUrl: string, session: Session | null): Promise<string> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/stripe/accountonboardinglink`;

  const body = new CreateStripeAccountOnboardingLinkBodyDto(refreshUrl, returnUrl);

  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    const dto: ReadAccountOnboardingLinkResponseDto = await response.json();
    console.info('Creating Stripe account onboarding link successful');
    return dto.onboardingUrl;
  } else {
    const error = await response.json();
    throw Error(error.message);
  }
}

/** Thrown by `createStripeLoginLink`; carries the HTTP status and (if the backend sends one) a stable error code. */
export class StripeLoginLinkError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'StripeLoginLinkError';
  }
}

export async function createStripeLoginLink(session: Session | null): Promise<string> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/stripe/loginlink`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    const dto: ReadStripeLoginLinkResponseDto = await response.json();
    console.info('Creating Stripe login link successful');
    return dto.loginUrl;
  } else {
    const error = await response.json().catch(() => ({}));
    const message = typeof error?.message === 'string' ? error.message : Array.isArray(error?.message) ? error.message.join(', ') : response.statusText;
    throw new StripeLoginLinkError(message, response.status, typeof error?.code === 'string' ? error.code : undefined);
  }
}

/** App admins only. Schedules reminders for users not listed on the freestyler map. */
export async function scheduleMapListingReminders(session: Session | null): Promise<CreateScheduleMapListingRemindersResponseDto> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/message/map-listing-reminders`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (response.ok) {
    const dto: CreateScheduleMapListingRemindersResponseDto = await response.json();
    console.info('Scheduling map listing reminders successful');
    return dto;
  }

  const error = await response.json();
  throw Error(error.message);
}

export class EmailChangeError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function requestEmailChange(newEmail: string, password: string, session: Session | null): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/email/change`;

  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify({ newEmail: newEmail, password: password }),
    headers: {
      ...defaultHeaders,
      Authorization: `Bearer ${session?.user?.accessToken}`,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new EmailChangeError(response.status, Array.isArray(error.message) ? error.message.join(' ') : error.message);
  }
}

export async function confirmEmailChange(requestToken: string): Promise<void> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/users/email/change/confirm`;

  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify({ requestToken: requestToken }),
    headers: {
      ...defaultHeaders,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new EmailChangeError(response.status, Array.isArray(error.message) ? error.message.join(' ') : error.message);
  }
}
