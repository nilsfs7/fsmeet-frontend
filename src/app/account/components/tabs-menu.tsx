'use client';

import { Button, ctaActionButtonClassName } from '@/components/ui/button';
import { UserType } from '@/domain/enums/user-type';
import { UserVerificationState } from '@/domain/enums/user-verification-state';
import { JobProfileState } from '@/domain/enums/job-profile-state';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSession, signOut } from 'next-auth/react';
import { User } from '@/domain/types/user';
import { onUserSaveBlocked, onUserSaved } from './user-saved-event';
import { normalizeWebsite, validateUserInfo } from '@/functions/validate-user-info';
import { classifyStripeLoginLinkError, forgetDashboardUnavailable, isDashboardKnownUnavailable, openPendingTab, rememberDashboardUnavailable, type StripeDashboardIssue } from './stripe-login-link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Toaster, toast } from 'sonner';
import { routeAbout, routeAccount, routeAccountDeleted, routeAccountPayments, routeHome, routeMap } from '@/domain/constants/routes';
import { JOB_TERMS_VERSION, jobTermsAcceptedVersionStorageKey } from '@/domain/constants/job-terms';
import { JobsTermsAddendumText } from '@/app/account/components/jobs-terms-addendum-text';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import TextInput from '@/components/common/text-input';
import TextInputLarge from '@/components/common/text-input-large';
import { getLabelForFirstName } from '@/functions/get-label-for-first-name';
import { getPlaceholderByUserType } from '@/functions/get-placeholder-by-user-type';
import ComboBox from '@/components/common/combo-box';
import { FieldLabel, FieldVisibilityIcon, type FieldVisibility } from '@/components/common/field-label';
import { menuGender } from '@/domain/constants/menus/menu-gender';
import { StrongFoot } from '@/domain/enums/strong-foot';
import { MenuItem } from '@/domain/types/menu-item';
import { menuCountries } from '@/domain/constants/menus/menu-countries';
import { prefixRequired } from '@/functions/prefix-required';
import CheckBox from '@/components/common/check-box';
import Link from 'next/link';
import Dialog from '@/components/dialog';
import SocialLink from '@/components/user/social-link';
import { SocialPlatform } from '@/domain/enums/social-platform';
import { menuFreestyleSinceWithUnspecified } from '@/domain/constants/menus/menu-freestyle-since';
import { DatePicker } from '@/components/common/date-picker';
import { subYears } from 'date-fns';
import { toBirthdayDateOnly, toDate, toDateOnly } from '@/lib/date';
import { menuTShirtSizesWithUnspecified } from '@/domain/constants/menus/menu-t-shirt-sizes';
import { menuShowExperience } from '@/domain/constants/menus/menu-show-experience';
import { menuJobPreferredTravelMethod } from '@/domain/constants/menus/menu-job-preferred-travel-method';
import { menuCurrencies } from '@/domain/constants/menus/menu-currencies';
import { JobPreferredTravelMethod } from '@/domain/enums/job-preferred-travel-method';
import { menuPhoneCountryCodesWithUnspecified } from '@/domain/constants/menus/menu-phone-county-codes';
import { createStripeAccount, createStripeAccountOnboardingLink, createStripeLoginLink, deleteUser, updateJobProfileState, updateUserVerificationState } from '@/infrastructure/clients/user.client';
import { switchTab } from '@/functions/switch-tab';
import { useTranslations } from 'next-intl';
import Label from '@/components/label';
import { toTitleCase } from '@/functions/string-manipulation';
import { isNaturalPerson } from '@/functions/is-natural-person';
import Separator from '@/components/separator';
import { ActionButtonCopyToClipboard } from '@/components/common/action-button-copy-to-clipboard';
import { menuSupportedLanguages } from '../../../domain/constants/menus/menu-supported-languages';
import { SpokenLanguagesEditor } from './spoken-languages-editor';
import { EmailChangeCard } from './email-change-card';
import { normalizeSpokenLanguages } from '@/domain/constants/spoken-languages';
import { JOB_BIO_MAX_LENGTH } from '@/infrastructure/clients/dtos/user/update-user.body.dto';
import { cn } from '@/lib/utils';
import {
  IconAdjustmentsHorizontal,
  IconAlertTriangle,
  IconLoader2,
  IconArrowUpRight,
  IconBell,
  IconBriefcase,
  IconCar,
  IconCreditCard,
  IconFileText,
  IconLogout,
  IconMap2,
  IconMapPin,
  IconPhone,
  IconRosetteDiscountCheck,
  IconShare,
  IconSparkles,
  IconTrash,
  IconUser,
  IconWorld,
  IconLock,
} from '@tabler/icons-react';
import { buildFreestyleActsFreestylerUrl } from '@/lib/freestyleacts-url';
import CurInput from '@/components/common/currency-input';
import { CurrencyCode } from '@/domain/enums/currency-code';
import { convertCurrencyDecimalToInteger, convertCurrencyIntegerToDecimal } from '@/functions/currency-conversion';

const FIELD_ROW_CLASS = 'flex min-w-0 flex-col gap-1.5';
const FIELD_LABEL_CLASS = 'min-w-0 text-sm font-medium leading-tight text-foreground';
const FIELD_CONTROL_CLASS = 'min-w-0 w-full [&>button]:w-full [&_button[aria-haspopup=dialog]]:w-full';
const FIELD_CONTROL_TALL_INNER = 'flex min-h-10 w-full min-w-0 items-center';
const SECTION_H2 = 'text-base font-semibold leading-tight text-foreground';

function FieldRow({
  id,
  label,
  tooltip,
  required,
  error,
  visibility,
  visibilityTooltip,
  children,
}: {
  id?: string;
  label: string;
  tooltip?: string;
  required?: boolean;
  error?: string;
  visibility?: FieldVisibility;
  visibilityTooltip?: string;
  children: ReactNode;
}) {
  const errorId = id ? `${id}-error` : undefined;
  const visibilityIcon = visibility && visibilityTooltip ? <FieldVisibilityIcon visibility={visibility} tooltip={visibilityTooltip} /> : null;

  return (
    <div className={FIELD_ROW_CLASS}>
      {id ? (
        <FieldLabel id={id} label={label} tooltip={tooltip} required={required} visibility={visibility} visibilityTooltip={visibilityTooltip} className={FIELD_LABEL_CLASS} />
      ) : (
        <div className={cn(FIELD_LABEL_CLASS, 'inline-flex items-center gap-1')}>
          {label}
          {required && (
            <span className="ms-0.5 text-critical" aria-hidden="true">
              *
            </span>
          )}
          {visibilityIcon}
        </div>
      )}
      <div className={FIELD_CONTROL_CLASS}>{children}</div>
      {error && (
        <p id={errorId} className="text-xs font-medium text-critical" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function SettingsCard({ title, description, icon, tone = 'default', children }: { title: string; description?: ReactNode; icon?: ReactNode; tone?: 'default' | 'danger'; children: ReactNode }) {
  return (
    <section className={cn('flex w-full min-w-0 flex-col gap-4 rounded-3xl border bg-background p-5 shadow-xs sm:p-6', tone === 'danger' ? 'border-destructive/30' : 'border-border')}>
      <div className="flex items-start gap-3">
        {icon && (
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl [&>svg]:h-5 [&>svg]:w-5',
              tone === 'danger' ? 'bg-destructive/10 text-destructive' : 'bg-brand-soft text-brand-strong',
            )}
          >
            {icon}
          </span>
        )}
        <div className="min-w-0 pt-0.5">
          <h2 className={SECTION_H2}>{title}</h2>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}

/** Label/value row with the action on the right on wider screens. */
function SettingsRow({ label, visibility, visibilityTooltip, children }: { label: ReactNode; visibility?: FieldVisibility; visibilityTooltip?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="inline-flex min-w-0 items-center gap-1.5 text-sm text-foreground">
        <span className="min-w-0">{label}</span>
        {visibility && visibilityTooltip && <FieldVisibilityIcon visibility={visibility} tooltip={visibilityTooltip} />}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

const TAB_CONTENT_CLASS = 'flex min-h-0 flex-col gap-4 data-[state=active]:mt-5';

interface ITabsMenu {
  user: User;
}

export const TabsMenu = ({ user }: ITabsMenu) => {
  const t = useTranslations('/account');
  const tf = useTranslations('global/functions/getLabelForFirstName');

  const { data: session, status } = useSession();

  const router = useRouter();
  const pathname = usePathname();

  const searchParams = useSearchParams();
  const tab = searchParams?.get('tab');

  const [userInfo, setUserInfo] = useState<User>(user);
  /** Inline errors show once a field was touched or a save attempt was blocked. */
  const [touched, setTouched] = useState<{ website?: boolean; city?: boolean; firstName?: boolean; gender?: boolean; countryCode?: boolean }>({});
  const validationErrors = validateUserInfo(userInfo);
  const [jobMileageFeeDisplay, setJobMileageFeeDisplay] = useState(() =>
    user.jobMileageFee != null ? String(convertCurrencyIntegerToDecimal(user.jobMileageFee, user.jobCurrencyCode ?? CurrencyCode.EUR)).replace('.', ',') : '',
  );
  const jobTermsVersionChecked = useRef(false);

  const cacheUserInfo = async (userInfo: User) => {
    let firstNameAdjusted = userInfo.firstName;
    let lastNameAdjusted = userInfo.lastName;
    let nickNameAdjusted = userInfo.nickName;
    let websiteAdjusted = userInfo.website;

    if (userInfo.firstName) firstNameAdjusted = userInfo.firstName.trim();
    if (userInfo.lastName) lastNameAdjusted = userInfo.lastName.trim();
    if (userInfo.nickName) nickNameAdjusted = userInfo.nickName.trim();
    if (userInfo.website) {
      websiteAdjusted = userInfo.website.trim();
      if (websiteAdjusted.endsWith('/')) {
        websiteAdjusted = websiteAdjusted.substring(0, websiteAdjusted.length - 1);
      }
    }

    const user: User = {
      username: userInfo.username,
      type: userInfo.type,
      firstName: firstNameAdjusted,
      lastName: lastNameAdjusted,
      nickName: nickNameAdjusted,
      gender: userInfo.gender,
      strongFoot: userInfo.strongFoot ?? null,
      countryCode: userInfo.countryCode,
      spokenLanguages: normalizeSpokenLanguages(userInfo.spokenLanguages),
      freestyleSince: userInfo.freestyleSince,
      instagramHandle: userInfo.instagramHandle,
      tikTokHandle: userInfo.tikTokHandle,
      youTubeHandle: userInfo.youTubeHandle,
      website: websiteAdjusted,
      verificationState: userInfo.verificationState,
      birthday: toBirthdayDateOnly(userInfo.birthday),
      tShirtSize: userInfo.tShirtSize,
      houseNumber: userInfo.houseNumber,
      street: userInfo.street,
      postCode: userInfo.postCode,
      city: userInfo.city,
      exposeLocation: userInfo.exposeLocation,
      locLatitude: userInfo.locLatitude,
      locLongitude: userInfo.locLongitude,
      jobAcceptTerms: userInfo.jobAcceptTerms,
      jobOfferShows: userInfo.jobOfferShows,
      jobOfferWalkActs: userInfo.jobOfferWalkActs,
      jobOfferWorkshops: userInfo.jobOfferWorkshops,
      jobBio: userInfo.jobBio?.trim() ? userInfo.jobBio.trim() : null,
      jobShowExperience: userInfo.jobShowExperience,
      jobCarAvailable: userInfo.jobCarAvailable,
      jobPreferredTravelMethod: userInfo.jobCarAvailable ? userInfo.jobPreferredTravelMethod : JobPreferredTravelMethod.PUBLIC_TRANSPORT,
      jobMileageFee: userInfo.jobMileageFee,
      jobCurrencyCode: userInfo.jobCurrencyCode ?? CurrencyCode.EUR,
      phoneCountryCode: userInfo.phoneCountryCode,
      phoneNumber: userInfo.phoneNumber,
      preferredLanguageCode: userInfo.preferredLanguageCode,
    };

    try {
      sessionStorage.setItem('userInfo', JSON.stringify(user));
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    }
  };

  const handleFirstNameChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);

    if (isNaturalPerson(user.type)) {
      value = toTitleCase(value);
    }

    newUserInfo.firstName = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleLastNameChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);

    if (isNaturalPerson(user.type)) {
      value = toTitleCase(value);
    }

    newUserInfo.lastName = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleNickNameChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.nickName = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleGenderChanged = (value: any) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.gender = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleCountryCodeChanged = (value: any) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.countryCode = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleStrongFootChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.strongFoot = value === StrongFoot.LEFT || value === StrongFoot.RIGHT ? value : null;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleSpokenLanguagesChanged = (value: string[]) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.spokenLanguages = normalizeSpokenLanguages(value);
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };


  const handleFreestyleSinceChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.freestyleSince = +value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleInstagramHandleChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.instagramHandle = prefixRequired(value.toLowerCase(), '@');
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleTikTokHandleChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.tikTokHandle = prefixRequired(value.toLowerCase(), '@');
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleYouTubeHandleChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.youTubeHandle = prefixRequired(value.toLowerCase(), '@');
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleWebsiteBlurred = () => {
    setTouched(prev => ({ ...prev, website: true }));
    const normalized = normalizeWebsite(userInfo.website);
    if (normalized && normalized !== userInfo.website) handleWebsiteChanged(normalized);
  };

  const handleWebsiteChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.website = value.toLowerCase();
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleBirthdayChanged = (value: Date) => {
    if (value) {
      const newUserInfo = Object.assign({}, userInfo);
      newUserInfo.birthday = toDateOnly(value);
      setUserInfo(newUserInfo);
      cacheUserInfo(newUserInfo);
    }
  };

  const handleTShirtSizeChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.tShirtSize = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleCityChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.city = value;
    if (value.trim()) newUserInfo.exposeLocation = true; // when entering a city a user's location should be exposed by default
    newUserInfo.locLatitude = undefined;
    newUserInfo.locLongitude = undefined;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleExposeLocationChanged = (value: boolean) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.exposeLocation = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleAcceptTermsChanged = (value: boolean) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.jobAcceptTerms = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);

    const username = userInfo.username || session?.user?.username;
    if (!username || typeof window === 'undefined') {
      return;
    }
    const key = jobTermsAcceptedVersionStorageKey(username);
    if (value) {
      localStorage.setItem(key, JOB_TERMS_VERSION);
    } else {
      localStorage.removeItem(key);
    }
  };

  const handleOfferShowsChanged = (value: boolean) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.jobOfferShows = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleOfferWalkActsChanged = (value: boolean) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.jobOfferWalkActs = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleOfferWorkshopsChanged = (value: boolean) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.jobOfferWorkshops = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleJobBioChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.jobBio = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleShowExperienceChanged = (value: any) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.jobShowExperience = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleCarAvailableChanged = (value: boolean) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.jobCarAvailable = value;
    if (!value) {
      newUserInfo.jobPreferredTravelMethod = JobPreferredTravelMethod.PUBLIC_TRANSPORT;
    }
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handlePreferredTravelMethodChanged = (value: JobPreferredTravelMethod) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.jobPreferredTravelMethod = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleMileageFeeChanged = (floatValue: number | null | undefined) => {
    const newUserInfo = Object.assign({}, userInfo);
    const currency = userInfo.jobCurrencyCode ?? CurrencyCode.EUR;
    if (floatValue == null || !Number.isFinite(floatValue)) {
      newUserInfo.jobMileageFee = undefined;
    } else {
      newUserInfo.jobMileageFee = convertCurrencyDecimalToInteger(floatValue, currency);
    }
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleMileageFeeInputChanged = (value: string | undefined, values?: { float: number | null }) => {
    setJobMileageFeeDisplay(value ?? '');
    if (value === undefined || value === '') {
      handleMileageFeeChanged(undefined);
      return;
    }
    // Keep display while typing incomplete decimals like "0," — only persist when float is valid.
    if (values?.float != null && Number.isFinite(values.float)) {
      handleMileageFeeChanged(values.float);
    }
  };

  const handleJobCurrencyCodeChanged = (value: CurrencyCode) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.jobCurrencyCode = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handlePhoneCountryCodeChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.phoneCountryCode = +value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handlePhoneNumberChanged = (value: string) => {
    const regex = new RegExp('^[0-9]+$');
    const newUserInfo = Object.assign({}, userInfo);

    if (value === '') {
      newUserInfo.phoneNumber = null;
    } else if (regex.test(value)) {
      newUserInfo.phoneNumber = value;
    }

    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handlePreferredLanguageCodeChanged = (value: string) => {
    const newUserInfo = Object.assign({}, userInfo);
    newUserInfo.preferredLanguageCode = value;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
  };

  const handleTermsAndConditionsClicked = async () => {
    router.replace(`${routeAccount}?tab=jobs&terms=1`);
  };

  const handleCreateStripeAccountClicked = async () => {
    try {
      const id = await createStripeAccount(session);

      const user = structuredClone(userInfo);
      user.stripeAccountId = id;
      setUserInfo(user);

      toast.success(t('toastStripeAccount'));
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    }
  };

  const [stripeBusy, setStripeBusy] = useState<'onboarding' | 'dashboard'>();
  const [stripeDashboardIssue, setStripeDashboardIssue] = useState<StripeDashboardIssue>();
  const [stripeDashboardKnownUnavailable, setStripeDashboardKnownUnavailable] = useState(false);

  const stripeReturned = searchParams?.get('stripeReturn') === '1';
  useEffect(() => {
    if (!userInfo.stripeAccountId) return;
    // back from Stripe onboarding: give the dashboard another try
    if (stripeReturned) forgetDashboardUnavailable(userInfo.stripeAccountId);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is only readable after mount
    setStripeDashboardKnownUnavailable(isDashboardKnownUnavailable(userInfo.stripeAccountId));
  }, [userInfo.stripeAccountId, stripeReturned]);

  const handleCreateStripeAccountOnboardingLinkClicked = async () => {
    if (stripeBusy) return;
    setStripeBusy('onboarding');
    try {
      const url = await createStripeAccountOnboardingLink(
        `${window.location.origin}${pathname}?tab=account&stripeRefresh=1`,
        `${window.location.origin}${pathname}?tab=account&stripeReturn=1`,
        session,
      );
      // same tab: Stripe returns to the account tab when onboarding is done
      window.location.assign(url);
    } catch (error: any) {
      toast.error(error?.message || t('toastStripeDashboardGeneric'));
      console.error(error?.message);
      setStripeBusy(undefined);
    }
  };

  const handleCreateStripeLoginLinkClicked = async () => {
    if (stripeBusy) return;
    setStripeBusy('dashboard');
    setStripeDashboardIssue(undefined);
    const tab = openPendingTab(t('lblStripeDashboardOpening'));
    try {
      const url = await createStripeLoginLink(session);
      tab.go(url);
    } catch (error: unknown) {
      tab.cancel();
      const issue = classifyStripeLoginLinkError(error);
      setStripeDashboardIssue(issue);
      if (issue === 'unavailable' && userInfo.stripeAccountId) {
        rememberDashboardUnavailable(userInfo.stripeAccountId);
        setStripeDashboardKnownUnavailable(true);
      }
      toast.error(
        issue === 'session'
          ? t('toastStripeDashboardSession')
          : issue === 'generic'
            ? t('toastStripeDashboardGeneric')
            : issue === 'onboarding'
              ? t('alertStripeOnboardingIncompleteTitle')
              : t('alertStripeDashboardUnavailableTitle'),
      );
      console.error(error instanceof Error ? error.message : error);
    } finally {
      setStripeBusy(undefined);
    }
  };

  const handleDeleteAccountClicked = async () => {
    router.replace(`${routeAccount}?delete=1`);
  };

  const handleConfirmDeleteAccountClicked = async () => {
    try {
      // Delete user but do not sign out, yet. Fetching the user wil fail after deletion. Handle after router.push().
      await deleteUser(session?.user?.username || '', session);

      router.push(routeAccountDeleted);
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    }
  };

  const handleLogoutClicked = async () => {
    router.replace(`${routeAccount}?logout=1`);
  };

  const handleCancelDialogClicked = async () => {
    router.replace(`${routeAccount}`);
  };

  const handleConfirmLogoutClicked = async () => {
    try {
      // Sign out from NextAuth first
      await signOut({ redirect: false });

      // Clear localStorage after successful logout
      localStorage.removeItem('username');
      localStorage.removeItem('imageUrl');

      /* 
      Navigate to home page with full reload.
      Use "router.push(routeHome);" when google maps issue is resolved.
      More details in login-form.tsx
      */
      window.location.href = routeHome;
    } catch (error) {
      console.error('Logout failed:', error);
      // Handle logout error
    }
  };

  const handleVerificationRequestClicked = async () => {
    router.replace(`${routeAccount}?tab=account&verification=1`);
  };

  const handleConfirmSendVerificationRequestClicked = async () => {
    if (userInfo.instagramHandle) {
      try {
        await updateUserVerificationState(session, session?.user?.username || '', UserVerificationState.VERIFICATION_PENDING);
        toast.success(t('toastVerificationRequested'));
      } catch (error: any) {
        toast.error(error.message);
        console.error(error.message);
      }
    }
  };

  const handleRequestJobProfileStateUpdateClicked = async () => {
    const username = userInfo.username || session?.user?.username || '';
    if (!username) {
      return;
    }

    try {
      await updateJobProfileState(session, username, JobProfileState.PENDING);
      const newUserInfo = Object.assign({}, userInfo);
      newUserInfo.jobProfileState = JobProfileState.PENDING;
      setUserInfo(newUserInfo);
      toast.success(t('toastJobProfileStateRequestSuccess'));
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    }
  };

  // save blocked by validation: show all errors and jump to the first invalid field
  useEffect(
    () =>
      onUserSaveBlocked(errors => {
        setTouched({ website: true, city: true, firstName: true, gender: true, countryCode: true });
        const target = errors.firstName
          ? { tab: 'general', field: 'firstName' }
          : errors.gender
            ? { tab: 'general', field: 'gender' }
            : errors.countryCode
              ? { tab: 'general', field: 'countryCode' }
              : errors.website
                ? { tab: 'general', field: 'website' }
                : errors.city
                  ? { tab: 'map', field: 'city' }
                  : undefined;
        if (!target) return;
        switchTab(router, target.tab);
        setTimeout(() => {
          const el = document.getElementById(target.field);
          el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
          el?.focus({ preventScroll: true });
        }, 150);
      }),
    [router],
  );

  // after a successful save: take over the server-side location (geocoded from the city) so "show my pin" appears without a reload
  useEffect(
    () =>
      onUserSaved(saved => {
        setUserInfo(prev => {
          // the user kept typing after saving: don't attach coordinates that belong to another city
          if ((saved.city ?? '') !== (prev.city ?? '')) return prev;
          const next = { ...prev, exposeLocation: saved.exposeLocation ?? prev.exposeLocation, locLatitude: saved.locLatitude, locLongitude: saved.locLongitude };
          cacheUserInfo(next);
          return next;
        });
      }),
    [],
  );

  useEffect(() => {
    cacheUserInfo(user);
  }, []);

  useEffect(() => {
    if (jobTermsVersionChecked.current) {
      return;
    }
    const username = user.username || session?.user?.username;
    if (!username || typeof window === 'undefined') {
      return;
    }
    jobTermsVersionChecked.current = true;

    if (!user.jobAcceptTerms) {
      return;
    }

    const key = jobTermsAcceptedVersionStorageKey(username);
    if (localStorage.getItem(key) === JOB_TERMS_VERSION) {
      return;
    }

    const newUserInfo = Object.assign({}, user);
    newUserInfo.jobAcceptTerms = false;
    setUserInfo(newUserInfo);
    cacheUserInfo(newUserInfo);
    localStorage.removeItem(key);
    toast.info(t('toastJobTermsUpdated'));
  }, [user, session?.user?.username, t]);

  return (
    <>
      <Toaster richColors />

      <Dialog title={t('dlgJobsTermsTitle')} queryParam="terms" onCancel={handleCancelDialogClicked}>
        <JobsTermsAddendumText />
      </Dialog>

      <Dialog title={t('dlgAccountVerificationTitle')} queryParam="verification" onCancel={handleCancelDialogClicked}>
        <div className="flex flex-col justify-center text-center">
          <p className="text-lg font-bold">{t('dlgAccountVerificationStep1')}</p>
          <p>{t('dlgAccountVerificationStep1Text1')}</p>
          <p>{t('dlgAccountVerificationStep1Text2')}</p>
        </div>

        <div className="mt-4 mb-2">
          <Separator />
        </div>

        <div className="flex flex-col justify-center items-center text-center">
          <p className="text-lg font-bold">{t('dlgAccountVerificationStep2')}</p>
          <p className="flex">{t('dlgAccountVerificationStep2Text1')}</p>
          <p className="flex">{t('dlgAccountVerificationStep2Text2')}</p>
          <div className="flex justify-center items-center gap-2">
            <div className="italic select-text bg-secondary rounded-lg py-1 px-2">{`"Hey there, please verify ${session?.user?.username} on fsmeet."`}</div>

            <ActionButtonCopyToClipboard value={`Hey there, please verify ${session?.user?.username} on fsmeet.`} toastMessage={t('tabAccountBtnCopyMessage')} />
          </div>

          <div className="mt-2">
            <SocialLink platform={SocialPlatform.INSTAGRAM} path="@fsmeet_com" />
          </div>
        </div>

        <div className="mt-4 mb-2">
          <Separator />
        </div>

        <div className="flex flex-col items-center justify-center text-center">
          <p className="text-lg font-bold">{t('dlgAccountVerificationStep3')}</p>
          <p>{t('dlgAccountVerificationStep3Text1')}</p>
          <div className="mt-2">
            <Button type="button" variant="action" className={ctaActionButtonClassName} disabled={!userInfo.instagramHandle} onClick={handleConfirmSendVerificationRequestClicked}>
              {t('dlgAccountVerificationStep3BtnRequestNow')}
            </Button>
          </div>
        </div>

        <div className="mt-4 mb-2">
          <Separator />
        </div>

        <div className="flex flex-col justify-center text-center">
          <p className="text-lg font-bold">{t('dlgAccountVerificationStep4')}</p>
          <p>{t('dlgAccountVerificationStep4Text1')}</p>
          <p>{t('dlgAccountVerificationStep4Text2')}</p>
        </div>
      </Dialog>

      <Dialog title={t('dlgAccountLogoutTitle')} queryParam="logout" onCancel={handleCancelDialogClicked} onConfirm={handleConfirmLogoutClicked}>
        <p>{t('dlgAccountLogoutText')}</p>
      </Dialog>

      <Dialog title={t('dlgAccountDeleteAccountTitle')} queryParam="delete" onCancel={handleCancelDialogClicked} onConfirm={handleConfirmDeleteAccountClicked}>
        <p>{t('dlgAccountDeleteAccountText')}</p>
      </Dialog>

      <ul className="mb-1 flex w-full max-w-2xl flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-5">
        <li className="inline-flex items-center gap-1.5">
          <IconWorld className="h-4 w-4 shrink-0" stroke={1.75} aria-hidden />
          {t('visibilityPublic')}
        </li>
        <li className="inline-flex items-center gap-1.5">
          <IconLock className="h-4 w-4 shrink-0" stroke={1.75} aria-hidden />
          {t('visibilitySharedLegend')}
        </li>
      </ul>

      <Tabs defaultValue={tab || `general`} className="flex w-full max-w-2xl flex-col">
        <TabsList className="max-w-full shrink-0 flex-nowrap justify-start self-center overflow-x-auto scrollbar-none">
          <TabsTrigger
            value="general"
            onClick={() => {
              switchTab(router, 'general');
            }}
          >
            {t('tabGeneralTitle')}
          </TabsTrigger>

          {user.type !== UserType.FAN && (
            <TabsTrigger
              value="map"
              onClick={() => {
                switchTab(router, 'map');
              }}
            >
              {t('tabMapTitle')}
            </TabsTrigger>
          )}

          {/* TODO: only available for Team Germany for now */}
          {userInfo.type === UserType.FREESTYLER && userInfo.countryCode === 'DE' && (
            <TabsTrigger
              value="jobs"
              onClick={() => {
                switchTab(router, 'jobs');
              }}
            >
              {t('tabJobsTitle')}
            </TabsTrigger>
          )}

          <TabsTrigger
            value="account"
            onClick={() => {
              switchTab(router, 'account');
            }}
          >
            {t('tabAccountTitle')}
          </TabsTrigger>
        </TabsList>

        {/* General */}
        <TabsContent value="general" className={TAB_CONTENT_CLASS}>
          <SettingsCard title={t('tabGeneralSectionGeneral')} icon={<IconUser stroke={1.75} aria-hidden />}>
            <p className="text-sm text-muted-foreground">{t('requiredLegend')}</p>

            <TextInput
              id={'firstName'}
              visibility="public"
              visibilityTooltip={t('visibilityPublic')}
              label={getLabelForFirstName(userInfo.type, tf)}
              placeholder={getPlaceholderByUserType(userInfo.type).firstName}
              value={userInfo.firstName}
              required
              error={touched.firstName && validationErrors.firstName ? t('errFirstNameRequired') : undefined}
              onBlur={() => setTouched(prev => ({ ...prev, firstName: true }))}
              onChange={e => {
                handleFirstNameChanged(e.currentTarget.value);
              }}
            />

            {isNaturalPerson(userInfo.type) && (
              <>
                <TextInput
                  id={'lastName'}
                  visibility="public"
                  visibilityTooltip={t('visibilityPublic')}
                  label={t('tabGeneralLastName')}
                  value={userInfo.lastName}
                  onChange={e => {
                    handleLastNameChanged(e.currentTarget.value);
                  }}
                />

                {user.type !== UserType.FAN && (
                  <TextInput
                    id={'nickName'}
                    visibility="public"
                    visibilityTooltip={t('visibilityPublic')}
                    label={t('tabGeneralArtistName')}
                    value={userInfo.nickName}
                    onChange={e => {
                      handleNickNameChanged(e.currentTarget.value);
                    }}
                  />
                )}

                <FieldRow id="gender" visibility="public" visibilityTooltip={t('visibilityPublic')} label={t('tabGeneralGender')} required error={touched.gender && validationErrors.gender ? t('errGenderRequired') : undefined}>
                  <ComboBox
                    id="gender"
                    menus={menuGender}
                    value={userInfo.gender || ''}
                    required
                    error={touched.gender && validationErrors.gender ? t('errGenderRequired') : undefined}
                    onChange={(value: any) => {
                      setTouched(prev => ({ ...prev, gender: true }));
                      handleGenderChanged(value);
                    }}
                  />
                </FieldRow>

                <FieldRow id="countryCode" visibility="public" visibilityTooltip={t('visibilityPublic')} label={t('tabGeneralCountry')} required error={touched.countryCode && validationErrors.countryCode ? t('errCountryRequired') : undefined}>
                  <ComboBox
                    id="countryCode"
                    menus={menuCountries}
                    value={userInfo.countryCode ? userInfo.countryCode : ''}
                    searchEnabled={true}
                    required
                    error={touched.countryCode && validationErrors.countryCode ? t('errCountryRequired') : undefined}
                    onChange={(value: any) => {
                      setTouched(prev => ({ ...prev, countryCode: true }));
                      handleCountryCodeChanged(value);
                    }}
                  />
                </FieldRow>

                <FieldRow id="strongFoot" visibility="public" visibilityTooltip={t('visibilityPublic')} label={t('tabGeneralStrongFoot')}>
                  <ComboBox
                    id="strongFoot"
                    label={t('tabGeneralStrongFootNotSpecified')}
                    menus={
                      [
                        { text: t('tabGeneralStrongFootNotSpecified'), value: '' },
                        { text: t('tabGeneralStrongFootLeft'), value: StrongFoot.LEFT },
                        { text: t('tabGeneralStrongFootRight'), value: StrongFoot.RIGHT },
                      ] satisfies MenuItem[]
                    }
                    value={userInfo.strongFoot || ''}
                    onChange={(value: any) => {
                      handleStrongFootChanged(value);
                    }}
                  />
                </FieldRow>

                <FieldRow id="spokenLanguages" visibility="public" visibilityTooltip={t('visibilityPublic')} label={t('tabGeneralSpokenLanguages')} tooltip={t('tabGeneralSpokenLanguagesTooltip')}>
                  <SpokenLanguagesEditor languages={normalizeSpokenLanguages(userInfo.spokenLanguages)} onChange={handleSpokenLanguagesChanged} />
                </FieldRow>

                <FieldRow label={t('tabGeneralBirthday')} id="birthday" visibility="shared" visibilityTooltip={t('visibilityBirthday')}>
                  <div className={FIELD_CONTROL_TALL_INNER}>
                    <DatePicker
                      date={userInfo.birthday ? toDate(toBirthdayDateOnly(userInfo.birthday) ?? userInfo.birthday) : undefined}
                      defaultMonth={subYears(new Date(), 20)}
                      fromDate={new Date(1970, 0, 1)}
                      toDate={subYears(new Date(), 6)}
                      onChange={value => {
                        handleBirthdayChanged(value);
                      }}
                    />
                  </div>
                </FieldRow>

                {user.type !== UserType.FAN && (
                  <FieldRow label={t('tabGeneralFreestyleSince')} id="freestyleSince" visibility="public" visibilityTooltip={t('visibilityPublic')}>
                    <ComboBox
                      menus={menuFreestyleSinceWithUnspecified}
                      value={userInfo.freestyleSince ? userInfo.freestyleSince.toString() : menuFreestyleSinceWithUnspecified[0].value}
                      onChange={(value: any) => {
                        handleFreestyleSinceChanged(value);
                      }}
                    />
                  </FieldRow>
                )}

                <FieldRow label={t('tabGeneralShirtSize')} id="tShirtSize" visibility="shared" visibilityTooltip={t('visibilitySharedEventHost')}>
                  <ComboBox
                    menus={menuTShirtSizesWithUnspecified}
                    value={userInfo.tShirtSize ? userInfo.tShirtSize : menuTShirtSizesWithUnspecified[0].value}
                    onChange={(value: any) => {
                      handleTShirtSizeChanged(value);
                    }}
                  />
                </FieldRow>
              </>
            )}
          </SettingsCard>

          {user.type !== UserType.FAN && (
            <SettingsCard title={t('tabGeneralSectionSocials')} icon={<IconShare stroke={1.75} aria-hidden />}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  id={'instagramHandle'}
                  visibility="public"
                  visibilityTooltip={t('visibilityPublic')}
                  label={t('tabGeneralInstagramHandle')}
                  placeholder="@dffb_org"
                  value={userInfo.instagramHandle}
                  onChange={e => {
                    handleInstagramHandleChanged(e.currentTarget.value);
                  }}
                />

                <TextInput
                  id={'tikTokHandle'}
                  visibility="public"
                  visibilityTooltip={t('visibilityPublic')}
                  label={t('tabGeneralTikTokHandle')}
                  placeholder="@dffb_org"
                  value={userInfo.tikTokHandle}
                  onChange={e => {
                    handleTikTokHandleChanged(e.currentTarget.value);
                  }}
                />

                <TextInput
                  id={'youTubeHandle'}
                  visibility="public"
                  visibilityTooltip={t('visibilityPublic')}
                  label={t('tabGeneralYouTubeHandle')}
                  placeholder="@dffb_org"
                  value={userInfo.youTubeHandle}
                  onChange={e => {
                    handleYouTubeHandleChanged(prefixRequired(e.currentTarget.value, '@'));
                  }}
                />

                <TextInput
                  id={'website'}
                  visibility="public"
                  visibilityTooltip={t('visibilityPublic')}
                  label={t('tabGeneralWebsite')}
                  placeholder="https://dffb.org"
                  value={userInfo.website}
                  error={touched.website && validationErrors.website ? t('errWebsiteInvalid') : undefined}
                  onBlur={handleWebsiteBlurred}
                  onChange={e => {
                    handleWebsiteChanged(e.currentTarget.value);
                  }}
                />
              </div>
            </SettingsCard>
          )}
        </TabsContent>

        {/* Freestyler Map */}
        {user.type !== UserType.FAN && (
          <TabsContent value="map" className={TAB_CONTENT_CLASS}>
            <SettingsCard title={t('tabMapSectionLocation')} icon={<IconMapPin stroke={1.75} aria-hidden />}>
              <TextInput
                id={'city'}
                visibility="shared"
                visibilityTooltip={t('visibilityCity')}
                label={t('tabMapCity')}
                placeholder="Munich"
                value={userInfo.city}
                error={touched.city && validationErrors.city ? t('errCityRequiredForPin') : undefined}
                onBlur={() => setTouched(prev => ({ ...prev, city: true }))}
                onChange={e => {
                  handleCityChanged(e.currentTarget.value);
                }}
              />

              <CheckBox
                id={'exposeLocation'}
                label={t('tabMapPublish')}
                value={userInfo.exposeLocation}
                onChange={e => {
                  setTouched(prev => ({ ...prev, city: true }));
                  handleExposeLocationChanged(!userInfo.exposeLocation);
                }}
              />

              {userInfo.exposeLocation && userInfo.locLatitude && userInfo.locLongitude && (
                <Button asChild variant="outline" className="h-10 w-fit rounded-xl px-4">
                  <Link href={`${routeMap}?user=${session?.user?.username}&lat=${userInfo.locLatitude}&lng=${userInfo.locLongitude}&zoom=7`}>
                    <IconMap2 className="h-4 w-4" stroke={1.75} aria-hidden />
                    {t('tabMapShowOnMap')}
                  </Link>
                </Button>
              )}
            </SettingsCard>
          </TabsContent>
        )}

        {/* Jobs */}
        {user.type !== UserType.FAN && (
          <TabsContent value="jobs" className={TAB_CONTENT_CLASS}>
            <SettingsCard title={t('tabJobsSectionListing')} icon={<IconBriefcase stroke={1.75} aria-hidden />}>
              <SettingsRow label={t('tabJobsListingStatus')} visibility="public" visibilityTooltip={t('visibilityPublic')}>
                <Label text={userInfo.jobProfileState || JobProfileState.NOT_APPROVED} />
              </SettingsRow>

              {userInfo.jobProfileState !== JobProfileState.PENDING && userInfo.jobProfileState !== JobProfileState.APPROVED && (
                <Button type="button" variant="action" className={cn(ctaActionButtonClassName, 'w-full sm:w-fit')} onClick={handleRequestJobProfileStateUpdateClicked}>
                  {t('tabJobBtnRequestApproval')}
                </Button>
              )}

              {userInfo.jobProfileState === JobProfileState.APPROVED && (
                <SettingsRow label={t('tabJobsViewProfile')}>
                  <Button asChild variant="outline" className="h-10 rounded-xl px-4">
                    <a href={buildFreestyleActsFreestylerUrl(userInfo.username)} target="_blank" rel="noopener noreferrer">
                      {t('tabJobBtnViewProfile')}
                      <IconArrowUpRight className="h-4 w-4 opacity-70" stroke={1.75} aria-hidden />
                    </a>
                  </Button>
                </SettingsRow>
              )}
            </SettingsCard>

            <SettingsCard title={t('tabJobsSectionTerms')} icon={<IconFileText stroke={1.75} aria-hidden />}>
              <SettingsRow label={t('tabJobsTerms')}>
                <Button type="button" variant="outline" className="h-10 rounded-xl px-4" onClick={handleTermsAndConditionsClicked}>
                  {t('tabJobBtnReadTerms')}
                </Button>
              </SettingsRow>

              <CheckBox
                id={'terms'}
                label={t('tabJobAcceptTerms')}
                value={userInfo.jobAcceptTerms}
                onChange={e => {
                  handleAcceptTermsChanged(!userInfo.jobAcceptTerms);
                }}
              />
            </SettingsCard>

            {userInfo.jobAcceptTerms && (
              <>
                <SettingsCard title={t('tabJobSectionOffer')} icon={<IconSparkles stroke={1.75} aria-hidden />}>
                  <CheckBox
                    id={'offeringShow'}
                    visibility="public"
                    visibilityTooltip={t('visibilityPublic')}
                    label={t('tabJobOfferingShow')}
                    value={userInfo.jobOfferShows}
                    onChange={e => {
                      handleOfferShowsChanged(!userInfo.jobOfferShows);
                    }}
                  />

                  <CheckBox
                    id={'offeringWalkAct'}
                    visibility="public"
                    visibilityTooltip={t('visibilityPublic')}
                    label={t('tabJobOfferingWalkact')}
                    value={userInfo.jobOfferWalkActs}
                    onChange={e => {
                      handleOfferWalkActsChanged(!userInfo.jobOfferWalkActs);
                    }}
                  />

                  <CheckBox
                    id={'offeringWorkshop'}
                    visibility="public"
                    visibilityTooltip={t('visibilityPublic')}
                    label={t('tabJobOfferingWorkshop')}
                    value={userInfo.jobOfferWorkshops}
                    onChange={e => {
                      handleOfferWorkshopsChanged(!userInfo.jobOfferWorkshops);
                    }}
                  />

                  <TextInputLarge
                    id="jobBio"
                    label={t('tabJobBio')}
                    placeholder={t('tabJobBioPlaceholder')}
                    value={userInfo.jobBio ?? ''}
                    maxInputLength={JOB_BIO_MAX_LENGTH}
                    resizable
                    visibility="public"
                    visibilityTooltip={t('visibilityPublic')}
                    onChange={e => {
                      handleJobBioChanged(e.currentTarget.value);
                    }}
                  />
                </SettingsCard>

                <SettingsCard title={t('tabJobSectionContact')} icon={<IconPhone stroke={1.75} aria-hidden />}>
                  <FieldRow label={t('tabJobPhoneCountryCode')} id="phoneCountryCode" visibility="shared" visibilityTooltip={t('visibilitySharedEventHost')}>
                    <ComboBox
                      id="phoneCountryCode"
                      menus={menuPhoneCountryCodesWithUnspecified}
                      value={userInfo.phoneCountryCode ? userInfo.phoneCountryCode.toString() : menuPhoneCountryCodesWithUnspecified[0].value}
                      searchEnabled={true}
                      onChange={(value: any) => {
                        handlePhoneCountryCodeChanged(value);
                      }}
                    />
                  </FieldRow>

                  <TextInput
                    id={'phoneNumber'}
                    visibility="shared"
                    visibilityTooltip={t('visibilitySharedEventHost')}
                    label={t('tabJobPhoneNumber')}
                    type="tel"
                    placeholder="1516 123456"
                    value={userInfo.phoneNumber ? userInfo.phoneNumber : ''}
                    onChange={e => {
                      handlePhoneNumberChanged(e.currentTarget.value);
                    }}
                  />
                </SettingsCard>

                <SettingsCard title={t('tabJobSectionTravel')} icon={<IconCar stroke={1.75} aria-hidden />}>
                  <CheckBox
                    id={'carAvailable'}
                    label={t('tabJobCarAvailable')}
                    value={userInfo.jobCarAvailable}
                    onChange={() => {
                      handleCarAvailableChanged(!userInfo.jobCarAvailable);
                    }}
                  />

                  {userInfo.jobCarAvailable && (
                    <>
                      <FieldRow label={t('tabJobPreferredTravelMethod')}>
                        <ComboBox
                          menus={menuJobPreferredTravelMethod.map(item => ({
                            ...item,
                            text: item.value === JobPreferredTravelMethod.CAR ? t('tabJobTravelMethodCar') : t('tabJobTravelMethodPublicTransport'),
                          }))}
                          value={userInfo.jobPreferredTravelMethod || JobPreferredTravelMethod.PUBLIC_TRANSPORT}
                          searchEnabled={false}
                          onChange={(value: JobPreferredTravelMethod) => {
                            handlePreferredTravelMethodChanged(value);
                          }}
                        />
                      </FieldRow>

                      <CurInput
                        id="jobMileageFee"
                        label={t('tabJobMileageFee')}
                        placeholder="0,3"
                        value={jobMileageFeeDisplay}
                        onValueChange={(value, _name, values) => {
                          handleMileageFeeInputChanged(value, values);
                        }}
                      />
                    </>
                  )}
                </SettingsCard>

                <SettingsCard title={t('tabJobSectionOther')} icon={<IconAdjustmentsHorizontal stroke={1.75} aria-hidden />}>
                  <FieldRow label={t('tabJobExperience')}>
                    <ComboBox
                      menus={menuShowExperience}
                      value={userInfo.jobShowExperience ? userInfo.jobShowExperience : menuShowExperience[0].value}
                      searchEnabled={false}
                      onChange={(value: any) => {
                        handleShowExperienceChanged(value);
                      }}
                    />
                  </FieldRow>

                  <FieldRow label={t('tabJobCurrencyCode')}>
                    <ComboBox
                      menus={menuCurrencies}
                      value={userInfo.jobCurrencyCode || CurrencyCode.EUR}
                      searchEnabled={false}
                      onChange={(value: CurrencyCode) => {
                        handleJobCurrencyCodeChanged(value);
                      }}
                    />
                  </FieldRow>
                </SettingsCard>
              </>
            )}
          </TabsContent>
        )}

        {/* Account */}
        <TabsContent value="account" className={TAB_CONTENT_CLASS}>
          <SettingsCard title={t('tabAccountSectionNotification')} icon={<IconBell stroke={1.75} aria-hidden />}>
            <FieldRow label={t('tabAccountLanguagePreference')}>
              <ComboBox
                menus={menuSupportedLanguages}
                value={userInfo.preferredLanguageCode || menuSupportedLanguages[0].value}
                searchEnabled={false}
                onChange={(value: any) => {
                  handlePreferredLanguageCodeChanged(value);
                }}
              />
            </FieldRow>
          </SettingsCard>

          {user.type !== UserType.FAN && (
            <>
              <SettingsCard title={t('tabAccountSectionVerification')} icon={<IconRosetteDiscountCheck stroke={1.75} aria-hidden />}>
                <SettingsRow label={t('tabAccountVerificationStatus')} visibility="public" visibilityTooltip={t('visibilityPublic')}>
                  <Label text={userInfo?.verificationState || 'n/a'} />
                </SettingsRow>

                {userInfo.verificationState !== UserVerificationState.VERIFIED && userInfo.verificationState !== UserVerificationState.VERIFICATION_PENDING && (
                  <Button type="button" variant="action" className={cn(ctaActionButtonClassName, 'w-full sm:w-fit')} onClick={handleVerificationRequestClicked}>
                    {t('tabAccountBtnVerify')}
                  </Button>
                )}
              </SettingsCard>

              <SettingsCard title={t('tabAccountSectionPayments')} icon={<IconCreditCard stroke={1.75} aria-hidden />}>
                {!userInfo.stripeAccountId && (
                  <Button type="button" variant="action" className={cn(ctaActionButtonClassName, 'w-full sm:w-fit')} onClick={handleCreateStripeAccountClicked}>
                    {t('tabAccountBtnRequestPaymentsAccount')}
                  </Button>
                )}

                {userInfo.stripeAccountId && (
                  <>
                    <SettingsRow label={t('tabAccountLblStripeAccount')}>
                      <code className="rounded-lg bg-muted px-2 py-1 font-mono text-xs text-foreground">{userInfo.stripeAccountId}</code>
                    </SettingsRow>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild variant="action" className={cn(ctaActionButtonClassName, 'min-w-0')}>
                        <Link href={routeAccountPayments}>{t('tabAccountBtnManagePayments')}</Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 rounded-xl px-4"
                        disabled={!!stripeBusy}
                        aria-busy={stripeBusy === 'onboarding'}
                        onClick={handleCreateStripeAccountOnboardingLinkClicked}
                      >
                        {stripeBusy === 'onboarding' && <IconLoader2 className="h-4 w-4 animate-spin" stroke={1.75} aria-hidden />}
                        {t('tabAccountBtnEditPaymentsAccount')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 rounded-xl px-4"
                        disabled={!!stripeBusy || stripeDashboardKnownUnavailable}
                        aria-busy={stripeBusy === 'dashboard'}
                        aria-describedby={stripeDashboardKnownUnavailable ? 'stripe-dashboard-hint' : undefined}
                        onClick={handleCreateStripeLoginLinkClicked}
                        data-testid="btn-stripe-dashboard"
                      >
                        {stripeBusy === 'dashboard' ? (
                          <IconLoader2 className="h-4 w-4 animate-spin" stroke={1.75} aria-hidden />
                        ) : (
                          <IconArrowUpRight className="order-last h-4 w-4 opacity-70" stroke={1.75} aria-hidden />
                        )}
                        {t('tabAccountBtnViewPaymentsInStripe')}
                      </Button>
                    </div>

                    {(stripeDashboardIssue || stripeDashboardKnownUnavailable) && (
                      <Alert id="stripe-dashboard-hint" className="rounded-xl border-amber-300/60 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10" data-testid="stripe-dashboard-hint">
                        <IconAlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-300" stroke={1.75} aria-hidden />
                        <AlertTitle>
                          {stripeDashboardIssue === 'onboarding'
                            ? t('alertStripeOnboardingIncompleteTitle')
                            : stripeDashboardIssue === 'session' || stripeDashboardIssue === 'generic'
                              ? t('alertStripeDashboardErrorTitle')
                              : t('alertStripeDashboardUnavailableTitle')}
                        </AlertTitle>
                        <AlertDescription className="flex flex-col gap-3 text-muted-foreground">
                          <p>
                            {stripeDashboardIssue === 'onboarding'
                              ? t('alertStripeOnboardingIncompleteText')
                              : stripeDashboardIssue === 'session'
                                ? t('toastStripeDashboardSession')
                                : stripeDashboardIssue === 'generic'
                                  ? t('toastStripeDashboardGeneric')
                                  : t('alertStripeDashboardUnavailableText')}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {stripeDashboardIssue === 'onboarding' ? (
                              <Button type="button" variant="action" className={cn(ctaActionButtonClassName, 'min-w-0')} disabled={!!stripeBusy} onClick={handleCreateStripeAccountOnboardingLinkClicked}>
                                {t('btnFinishStripeSetup')}
                              </Button>
                            ) : (
                              <Button asChild variant="outline" className="h-9 rounded-xl px-3">
                                <Link href={routeAccountPayments}>{t('tabAccountBtnManagePayments')}</Link>
                              </Button>
                            )}
                            <Button asChild variant="ghost" className="h-9 rounded-xl px-3">
                              <Link href={routeAbout}>{t('btnContactSupport')}</Link>
                            </Button>
                          </div>
                        </AlertDescription>
                      </Alert>
                    )}
                  </>
                )}
              </SettingsCard>
            </>
          )}

          <EmailChangeCard pendingEmail={user.pendingEmail} />

          <SettingsCard title={t('tabAccountSectionAccountManagement')} icon={<IconLogout stroke={1.75} aria-hidden />}>
            <Button type="button" variant="outline" className="h-10 w-full rounded-xl px-4 sm:w-fit" onClick={handleLogoutClicked}>
              <IconLogout className="h-4 w-4" stroke={1.75} aria-hidden />
              {t('tabAccountBtnLogout')}
            </Button>
          </SettingsCard>

          <SettingsCard title={t('tabAccountSectionDangerZone')} description={t('tabAccountDeleteAccountHint')} icon={<IconAlertTriangle stroke={1.75} aria-hidden />} tone="danger">
            <Button type="button" variant="actionCritical" className={cn(ctaActionButtonClassName, 'w-full sm:w-fit')} onClick={handleDeleteAccountClicked}>
              <IconTrash className="h-4 w-4" stroke={1.75} aria-hidden />
              {t('tabAccountBtnDeleteAccount')}
            </Button>
          </SettingsCard>
        </TabsContent>
      </Tabs>
    </>
  );
};
