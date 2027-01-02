import { ShowExperience } from '@/domain/enums/show-experience';
import { UserType } from '@/domain/enums/user-type';
import { StrongFoot } from '@/domain/enums/strong-foot';
import { UserVerificationState } from '@/domain/enums/user-verification-state';
import { JobProfileState } from '../enums/job-profile-state';
import { JobPreferredTravelMethod } from '../enums/job-preferred-travel-method';
import { CurrencyCode } from '../enums/currency-code';

export type User = {
  username: string;
  type: UserType;
  imageUrl?: string;
  firstName?: string;
  lastName?: string;
  nickName?: string;
  gender?: string;
  /** Preferred foot ('left' | 'right'), or null if not specified. */
  strongFoot?: StrongFoot | null;
  countryCode?: string;
  continentalCode?: string;
  /** Spoken language codes (ISO 639-1), strongest first. */
  spokenLanguages?: string[];
  age?: number;
  freestyleSince?: number;
  instagramHandle?: string;
  tikTokHandle?: string;
  youTubeHandle?: string;
  website?: string;
  verificationState?: UserVerificationState;
  jobProfileState?: JobProfileState;
  birthday?: string;
  tShirtSize?: string;
  houseNumber?: string;
  street?: string;
  postCode?: string;
  city?: string;
  exposeLocation?: boolean;
  locLatitude?: number;
  locLongitude?: number;
  jobAcceptTerms?: boolean;
  jobOfferShows?: boolean;
  jobOfferWalkActs?: boolean;
  jobOfferWorkshops?: boolean;
  /** Public artist description for FreestyleActs. */
  jobBio?: string | null;
  jobShowExperience?: ShowExperience;
  jobCarAvailable?: boolean;
  jobPreferredTravelMethod?: JobPreferredTravelMethod;
  jobMileageFee?: number;
  jobCurrencyCode?: CurrencyCode;
  phoneCountryCode?: number;
  phoneNumber?: string | null;
  stripeAccountId?: string;
  preferredLanguageCode?: string;
  pendingEmail?: string | null;
  wffaId?: string;
  isWffaMember?: boolean;
};
