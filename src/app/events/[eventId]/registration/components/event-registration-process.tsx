'use client';

import { routeEvents } from '@/domain/constants/routes';
import Navigation from '@/components/navigation';
import { Button, ctaActionButtonClassName } from '@/components/ui/button';
import { useTranslations } from 'next-intl';
import { useSession } from 'next-auth/react';
import { RegistrationEventHeader, RegistrationStepper, RegistrationSummary, type RegistrationSummaryGroup } from './registration-chrome';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Event } from '@/domain/types/event';
import { User } from '@/domain/types/user';
import { CompetitionGender } from '@/domain/enums/competition-gender';
import { Toaster, toast } from 'sonner';
import { EventRegistrationInfo } from '@/domain/types/event-registration-info';
import Link from 'next/link';
import { EventRegistrationType } from '@/domain/types/event-registration-type';
import { createEventRegistration_v1, createEventRegistration_v2, createEventRegistrationCheckout, deleteEventRegistration, getEventRegistration } from '@/infrastructure/clients/event.client';
import { IconAlertTriangle, IconCircleCheck, IconCircleX, IconHourglass, IconPlaneDeparture, IconUserQuestion } from '@tabler/icons-react';
import { EventRegistrationStatus } from '@/domain/enums/event-registration-status';
import { addDays, differenceInDays, differenceInYears, subDays, subYears } from 'date-fns';
import { toBirthdayDateOnly, toDate, toDateOnly } from '@/lib/date';
import Dialog from '@/components/dialog';
import ActionButton from '@/components/common/action-button';
import { Action } from '@/domain/enums/action';
import { getShortDateString } from '@/lib/format-date';
import { CompetitionList } from './competition-list';
import { PaymentDetails } from './payment-details';
import { AccommodationList } from './accommodation-list';
import { AttendeeChoice } from './attendee-choice';
import { isCompetition } from '@/functions/is-competition';
import { compareByIndex } from '@/functions/compare-by-index';
import { OfferingList } from './offering-list';
import { menuTShirtSizesWithUnspecified } from '@/domain/constants/menus/menu-t-shirt-sizes';
import TextareaAutosize from 'react-textarea-autosize';
import { Accommodation } from '@/domain/types/accommodation';
import TextInput from '@/components/common/text-input';
import { FieldLabel } from '@/components/common/field-label';
import { DatePicker } from '@/components/common/date-picker';
import { prefixRequired } from '@/functions/prefix-required';
import { updateUser } from '@/infrastructure/clients/user.client';
import { EventType } from '@/domain/enums/event-type';
import { UserType } from '@/domain/enums/user-type';
import ComboBox from '@/components/common/combo-box';
import { menuPhoneCountryCodesWithUnspecified } from '@/domain/constants/menus/menu-phone-county-codes';
import { toTitleCase } from '@/functions/string-manipulation';
import { Competition } from '@/domain/types/competition';
import { isNaturalPerson } from '@/functions/is-natural-person';
import { getCompetitionParticipants } from '@/infrastructure/clients/competition.client';
import { Offering } from '../../../../../domain/types/offering';
import { TShirtSize } from '../../../../../domain/enums/t-shirt-size';
import { cn } from '@/lib/utils';
import CheckoutForm from '@/components/stripe-checkout';
import type { ReadStripeCheckoutResponseDto } from '@/infrastructure/clients/dtos/event/read-stripe-checkout.response.dto';

/** @see `competition-editor.tsx` `EDITOR_CARD_CLASS` — same glass card + rhythm */
const registrationStepClass = 'flex w-full min-w-0 max-w-2xl flex-col gap-3 self-center';
const registrationStepIntroTextClass = 'm-0 text-balance text-sm text-foreground/90';
const registrationSectionHeadingClass = 'text-base font-semibold leading-tight text-foreground';
const registrationFormPanelClass = cn(
  'flex w-full max-w-2xl min-w-0 flex-col overflow-y-auto scrollbar-none',
  'gap-4 self-center rounded-2xl border border-border bg-background p-4 sm:gap-5 sm:p-6',
  'shadow-xs',
  'dark:border-border/50 dark:bg-background/60 dark:supports-backdrop-filter:bg-background/50',
);
const FIELD_ROW_CLASS = 'grid min-w-0 grid-cols-1 gap-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:items-center sm:gap-x-4';
const FIELD_LABEL_CLASS = 'min-w-0 text-sm font-medium leading-tight text-foreground/80';
const FIELD_CONTROL_CLASS = 'min-w-0 w-full';

function RegistrationFieldRow({ id, label, required, children }: { id?: string; label: string; required?: boolean; children: ReactNode }) {
  return (
    <div className={FIELD_ROW_CLASS}>
      <FieldLabel id={id ?? ''} label={label} required={required} className={FIELD_LABEL_CLASS} />
      <div className={FIELD_CONTROL_CLASS}>{children}</div>
    </div>
  );
}
function OverviewFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold text-foreground sm:text-right">{children}</span>
    </div>
  );
}

function RegistrationStatusPill({ status }: { status: string }) {
  const t = useTranslations('/events/eventid/registration');
  const config: Record<string, { label: string; className: string; Icon: typeof IconCircleCheck }> = {
    [EventRegistrationStatus.APPROVED]: { label: t('statusApproved'), className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300', Icon: IconCircleCheck },
    [EventRegistrationStatus.PENDING]: { label: t('statusPending'), className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300', Icon: IconHourglass },
    [EventRegistrationStatus.DENIED]: { label: t('statusDenied'), className: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300', Icon: IconCircleX },
  };
  const c = config[status] ?? { label: t('statusUnregistered'), className: 'bg-muted text-muted-foreground', Icon: IconUserQuestion };
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold', c.className)}>
      <c.Icon className="h-4 w-4" stroke={2} aria-hidden />
      {c.label}
    </span>
  );
}

const registrationMainScrollClass = 'min-h-0 min-w-0 flex-1 overflow-y-auto';
const registrationContentColumnClass = cn('mx-auto w-full min-w-0 max-w-content', 'px-4 py-4 sm:px-6 md:px-8');

interface IEventRegistrationProcess {
  event: Event;
  competitions: Competition[];
  attendee: User;
}

enum RegistrationProcessPage {
  REGISTRATION_TYPE = '1',
  COMPETITIONS = '2',
  OFFERINGS = '3',
  ACCOMMODATIONS = '4',
  CHECKOUT_OVERVIEW = '5',
}

export const EventRegistrationProcess = ({ event, competitions, attendee }: IEventRegistrationProcess) => {
  const t = useTranslations('/events/eventid/registration');

  const { data: session } = useSession();
  const router = useRouter();

  const searchParams = useSearchParams();
  const page = searchParams?.get('page');

  const [registrationStatus, setRegistrationStatus] = useState<string>('Unregistered');
  const [user, setUser] = useState<User>(attendee);
  const [userInfoChanged, setUserInfoChanged] = useState<boolean>(false);
  const [existingCompetitionRegistrations, setExistingCompetitionRegistrations] = useState<Map<string, number>>(new Map());
  const [phoneCountryCode, setPhoneCountryCode] = useState<number | undefined | null>(user.phoneCountryCode);
  const [phoneNumber, setPhoneNumber] = useState<string | null | undefined>(user.phoneNumber);
  const [arrivalDate, setArrivalDate] = useState<Date | undefined>();
  const [departureDate, setDepartureDate] = useState<Date | undefined>();
  const [registrationType, setRegistrationType] = useState<EventRegistrationType>();
  const [compSignUps, setCompSignUps] = useState<string[]>([]);
  const [accommodationOrders, setAccommodationOrders] = useState<string[]>([]);
  const [offeringOrders, setOfferingOrders] = useState<string[]>([]);
  const [offeringTShirtSize, setOfferingShirtSize] = useState<string>(user.tShirtSize || menuTShirtSizesWithUnspecified[0].value);
  const [donationAmount, setDonationAmount] = useState<number>(0);
  const [paymentCheckout, setPaymentCheckout] = useState<ReadStripeCheckoutResponseDto | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);

  const pageUrl = `${routeEvents}/${event.id}/registration`;
  const paymentClientSecret = paymentCheckout ? paymentCheckout.clientSecret : null;
  const paymentReturnUrl = typeof window !== 'undefined' ? `${window.location.origin}${pageUrl}/completed?fee=1&checkout=1` : `${pageUrl}/completed?fee=1&checkout=1`;

  const startDirectCheckout = async (): Promise<boolean> => {
    if (!event.id) return false;

    setPaymentLoading(true);
    try {
      const dto = await createEventRegistrationCheckout(event.id, session);
      if (!dto.clientSecret) {
        throw new Error(t('errorMissingSecret'));
      }
      setPaymentCheckout(dto);
      return true;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : t('errorCheckout');
      toast.error(message);
      console.error(message);
      setPaymentCheckout(null);
      return false;
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleFirstNameChanged = (value: string) => {
    const newUser = Object.assign({}, user);
    newUser.firstName = toTitleCase(value);
    setUser(newUser);
    setUserInfoChanged(true);
  };

  const handleLastNameChanged = (value: string) => {
    const newUser = Object.assign({}, user);
    newUser.lastName = toTitleCase(value);
    setUser(newUser);
    setUserInfoChanged(true);
  };

  const handleNickNameChanged = (value: string) => {
    const newUser = Object.assign({}, user);
    newUser.nickName = value;
    setUser(newUser);
    setUserInfoChanged(true);
  };

  const handleBirthdayChanged = (value: Date) => {
    if (value) {
      const newUser = Object.assign({}, user);
      newUser.birthday = toDateOnly(value);
      newUser.age = differenceInYears(new Date(), toDate(newUser.birthday));
      setUser(newUser);
      setUserInfoChanged(true);
    }
  };

  const handlePhoneCountryCodeChanged = (value: string) => {
    const newUser = Object.assign({}, user);
    newUser.phoneCountryCode = +value;

    setPhoneCountryCode(newUser.phoneCountryCode);
    setUser(newUser);
    setUserInfoChanged(true);
  };

  const handlePhoneNumberChanged = (value: string) => {
    const regex = new RegExp('^[0-9]+$');
    const newUser = Object.assign({}, user);

    if (value === '') {
      newUser.phoneNumber = null;
    } else if (regex.test(value)) {
      newUser.phoneNumber = value;
    }

    setPhoneNumber(newUser.phoneNumber);
    setUser(newUser);
    setUserInfoChanged(true);
  };

  const handleInstagramHandleChanged = (value: string) => {
    const newUser = Object.assign({}, user);
    newUser.instagramHandle = prefixRequired(value.toLowerCase(), '@');
    setUser(newUser);
    setUserInfoChanged(true);
  };

  const handleArrivalChanged = (value: Date) => {
    if (value) {
      setArrivalDate(value);
    }
  };

  const handleDepartureChanged = (value: Date) => {
    if (value) {
      setDepartureDate(value);
    }
  };

  const handleRadioItemRegistrationTypeClicked = (type: EventRegistrationType) => {
    if (type === EventRegistrationType.VISITOR) {
      setCompSignUps([]);
    }
    setRegistrationType(type);
  };

  const registrationFeeExists = () => {
    // check event fee
    const eventWithFee = (registrationType === EventRegistrationType.PARTICIPANT && event.participationFee > 0) || (registrationType === EventRegistrationType.VISITOR && event.visitorFee > 0);
    if (eventWithFee) return true;

    // check competition fees
    const compsWithCost = competitions.some((comp, i) => {
      if (comp.id && comp.participationFee > 0 && compSignUps.includes(comp.id)) {
        return comp;
      }
    });
    if (compsWithCost) return true;

    // check offering fees
    const offsWithCost = event.offerings.some((off, i) => {
      if (off.id && off.cost > 0 && offeringOrders.includes(off.id)) {
        return off;
      }
    });
    if (offsWithCost) return true;

    // check accommodation fees
    const accsWithCost = event.accommodations.some((acc, i) => {
      if (acc.id && acc.cost > 0 && accommodationOrders.includes(acc.id)) {
        return acc;
      }
    });
    if (accsWithCost) return true;

    return false;
  };

  const getActiveOfferings = (): Offering[] => {
    return event.offerings
      .filter(off => {
        if (off.enabled) return off;
      })
      .sort(compareByIndex);
  };

  const hasActiveOfferings = (): boolean => {
    return event.offerings.some(off => {
      if (off.enabled) return off;
    });
  };

  const getActiveAccommodations = (): Accommodation[] => {
    return event.accommodations
      .filter(acc => {
        if (acc.enabled) return acc;
      })
      .sort(compareByIndex);
  };

  const hasActiveAccommodations = (): boolean => {
    return event.accommodations.some(acc => {
      if (acc.enabled) return acc;
    });
  };

  const nextButtonDisabled = (): boolean => {
    if (!page) {
      // participant deadline exceeded
      if (toDate(event?.registrationDeadline) < new Date()) {
        if (event.type === EventType.COMPETITION_ONLINE) return true; // disable since only participants can join online competitions

        if (!event.paymentMethodStripe.enabled) return true; // disable since visitors can not can join non-stripe events

        if (!event.enableVisitorRegistration) return true; // no visitor fallback after participant registration ended
      }

      return false;
    }

    if (page === RegistrationProcessPage.REGISTRATION_TYPE) {
      if (!user.firstName) return true;
      if (!user.lastName) return true;
      if (!user.birthday) return true;

      if (event.type === EventType.COMPETITION_ONLINE) {
        if (!phoneCountryCode) return true;
        if (!phoneNumber) return true;
      }

      if (!registrationType) return true;
    }

    if (page === RegistrationProcessPage.COMPETITIONS && compSignUps.length === 0) {
      return true;
    }

    if (
      page === RegistrationProcessPage.OFFERINGS &&
      event.offerings.some(off => {
        if (off.includesShirt && off.id && offeringOrders.includes(off.id)) {
          return off;
        }
      }) &&
      offeringTShirtSize &&
      offeringTShirtSize === menuTShirtSizesWithUnspecified[0].value
    ) {
      return true;
    }

    return false;
  };

  const shirtSizeSelectionRequired = event.offerings.some(off => {
    return Boolean(off.includesShirt && off.id && offeringOrders.includes(off.id));
  });
  const shirtSizeMissing = shirtSizeSelectionRequired && offeringTShirtSize === menuTShirtSizesWithUnspecified[0].value;

  const registrationTypePageHints: string[] = [];
  if (page === RegistrationProcessPage.REGISTRATION_TYPE) {
    const requiredMissing =
      !user.firstName ||
      !user.lastName ||
      !user.birthday ||
      !registrationType ||
      (event.type === EventType.COMPETITION_ONLINE && (!phoneCountryCode || !phoneNumber));
    if (requiredMissing) registrationTypePageHints.push(t('errRequiredMissing'));
  }

  const nextButtonShown = (): boolean => {
    if (page !== RegistrationProcessPage.CHECKOUT_OVERVIEW && registrationStatus === 'Unregistered') {
      return true;
    }

    return false;
  };

  const proceedPaymentButtonShown = (): boolean => {
    if (!page && event.paymentMethodStripe.enabled && registrationStatus === EventRegistrationStatus.PENDING && registrationFeeExists()) {
      return true;
    }

    return false;
  };

  const getRegisterCtaLabel = (): string => {
    if (event.paymentMethodStripe.enabled && registrationFeeExists()) {
      return t('btnRegisterNowWithCheckout');
    }

    return t('btnRegisterNow');
  };

  const addMandatoryOfferings = () => {
    // checks and adds a offerings to the orders when it's mandatory

    if (registrationType === EventRegistrationType.PARTICIPANT) {
      let offIds = Array.from(offeringOrders);

      event.offerings.forEach(offering => {
        if (offering.mandatoryForParticipant)
          if (offering.id && !offeringOrders.includes(offering.id)) {
            offIds.push(offering.id);
          }
      });

      setOfferingOrders(offIds);
    }
  };

  /** Which page follows `current` (mirrors the registration rules for stripe / non-stripe events). */
  const getNextPage = (current: string): RegistrationProcessPage | undefined => {
    switch (current) {
      case RegistrationProcessPage.REGISTRATION_TYPE:
        if (event.paymentMethodStripe.enabled) {
          if (registrationType === EventRegistrationType.PARTICIPANT && isCompetition(event.type)) return RegistrationProcessPage.COMPETITIONS;
          if (hasActiveOfferings()) return RegistrationProcessPage.OFFERINGS;
          if (hasActiveAccommodations()) return RegistrationProcessPage.ACCOMMODATIONS;
          return RegistrationProcessPage.CHECKOUT_OVERVIEW;
        }
        // non-stripe events: only REGISTRATION_TYPE, COMPETITIONS and CHECKOUT_OVERVIEW
        if (registrationType === EventRegistrationType.PARTICIPANT && isCompetition(event.type) && competitions.length > 0) return RegistrationProcessPage.COMPETITIONS;
        return RegistrationProcessPage.CHECKOUT_OVERVIEW;

      case RegistrationProcessPage.COMPETITIONS:
        if (!event.paymentMethodStripe.enabled) return RegistrationProcessPage.CHECKOUT_OVERVIEW;
        if (hasActiveOfferings()) return RegistrationProcessPage.OFFERINGS;
        if (hasActiveAccommodations()) return RegistrationProcessPage.ACCOMMODATIONS;
        return RegistrationProcessPage.CHECKOUT_OVERVIEW;

      case RegistrationProcessPage.OFFERINGS:
        if (hasActiveAccommodations()) return RegistrationProcessPage.ACCOMMODATIONS;
        return RegistrationProcessPage.CHECKOUT_OVERVIEW;

      case RegistrationProcessPage.ACCOMMODATIONS:
        return RegistrationProcessPage.CHECKOUT_OVERVIEW;

      default:
        return undefined;
    }
  };

  /** Steps the current user will walk through, used for the progress indicator. */
  const getStepSequence = (): RegistrationProcessPage[] => {
    const steps: RegistrationProcessPage[] = [RegistrationProcessPage.REGISTRATION_TYPE];
    let next = getNextPage(RegistrationProcessPage.REGISTRATION_TYPE);
    while (next && steps.length < 6) {
      steps.push(next);
      next = getNextPage(next);
    }
    return steps;
  };

  const handleCancelClicked = async () => {
    router.replace(pageUrl);
  };

  const handlePreviousClicked = async () => {
    if (page) {
      let previousPage: string = '';

      switch (page) {
        case RegistrationProcessPage.REGISTRATION_TYPE:
          router.replace(`${pageUrl}`);
          break;

        case RegistrationProcessPage.COMPETITIONS:
          previousPage = RegistrationProcessPage.REGISTRATION_TYPE;
          break;

        case RegistrationProcessPage.OFFERINGS:
          if (registrationType === EventRegistrationType.PARTICIPANT && isCompetition(event.type)) {
            previousPage = RegistrationProcessPage.COMPETITIONS;
          } else {
            previousPage = RegistrationProcessPage.REGISTRATION_TYPE;
          }
          break;

        case RegistrationProcessPage.ACCOMMODATIONS:
          if (hasActiveOfferings()) {
            previousPage = RegistrationProcessPage.OFFERINGS;
          } else {
            if (registrationType === EventRegistrationType.PARTICIPANT && isCompetition(event.type)) {
              previousPage = RegistrationProcessPage.COMPETITIONS;
            } else {
              previousPage = RegistrationProcessPage.REGISTRATION_TYPE;
            }
          }
          break;

        case RegistrationProcessPage.CHECKOUT_OVERVIEW:
          if (event.paymentMethodStripe.enabled) {
            if (hasActiveAccommodations()) {
              previousPage = RegistrationProcessPage.ACCOMMODATIONS;
            } else {
              if (hasActiveOfferings()) {
                previousPage = RegistrationProcessPage.OFFERINGS;
              } else {
                if (registrationType === EventRegistrationType.PARTICIPANT && isCompetition(event.type)) {
                  previousPage = RegistrationProcessPage.COMPETITIONS;
                } else {
                  previousPage = RegistrationProcessPage.REGISTRATION_TYPE;
                }
              }
            }
          } else {
            // non-stripe events: only REGISTRATION_TYPE, COMPETITIONS and CHECKOUT_OVERVIEW
            if (registrationType === EventRegistrationType.PARTICIPANT && isCompetition(event.type) && competitions.length > 0) {
              previousPage = RegistrationProcessPage.COMPETITIONS;
            } else {
              previousPage = RegistrationProcessPage.REGISTRATION_TYPE;
            }
          }
          break;
      }

      if (previousPage) {
        router.replace(`${pageUrl}?page=${previousPage}`);
      }

      cacheRegistrationInfo();
    }
  };

  const handleNextClicked = async () => {
    if (!page) {
      if (event.waiver) {
        router.replace(`${pageUrl}?waiver=1`);
      } else {
        router.replace(`${pageUrl}?page=${RegistrationProcessPage.REGISTRATION_TYPE}`);
      }
    } else {
      let nextPage: string = '';

      if (page === RegistrationProcessPage.REGISTRATION_TYPE && userInfoChanged) {
        // update user profile
        try {
          await updateUser(user, session);
        } catch (error: any) {
          console.error(error);
        } finally {
          setUserInfoChanged(false);
        }
      }

      nextPage = getNextPage(page) ?? '';

      if (nextPage) {
        router.replace(`${pageUrl}?page=${nextPage}`);
      }
    }

    cacheRegistrationInfo();
  };

  const handleRegisterNowClicked = async () => {
    if (event.id) {
      // Lock donation checkbox as soon as register is pressed.
      setPaymentLoading(true);

      const useRegistrationV2 = event.paymentMethodStripe.enabled && registrationType;
      const redirectToCheckout = useRegistrationV2 && registrationFeeExists();

      let successUrl = `${window.location.origin}${pageUrl}/completed?`;
      if (registrationFeeExists()) {
        successUrl += 'fee=1';
      } else {
        successUrl += 'fee=0';
      }

      try {
        if (useRegistrationV2) {
          let phoneCode: number | null = null;
          let phoneNum: string | null = null;

          // collect phone number only for participants
          if (registrationType === EventRegistrationType.PARTICIPANT) {
            phoneCode = phoneCountryCode || null;
            phoneNum = phoneNumber || null;
          }

          await createEventRegistration_v2(
            event.id,
            registrationType,
            arrivalDate ? arrivalDate.toISOString() : null,
            departureDate ? departureDate.toISOString() : null,
            compSignUps,
            accommodationOrders,
            offeringOrders,
            offeringTShirtSize === menuTShirtSizesWithUnspecified[0].value ? null : (offeringTShirtSize as TShirtSize),
            phoneCode,
            phoneNum,
            donationAmount,
            session,
          );
          cleanupCacheRegistrationInfo();
          setRegistrationStatus(EventRegistrationStatus.PENDING);

          if (redirectToCheckout) {
            const started = await startDirectCheckout();
            if (!started) {
              router.replace(pageUrl);
            }
          } else {
            setPaymentLoading(false);
            router.push(successUrl);
          }
        } else {
          // use registration v1
          if (session) {
            await createEventRegistration_v1(event.id, compSignUps, session);
            cleanupCacheRegistrationInfo();
            setPaymentLoading(false);
            router.push(successUrl);
          } else {
            setPaymentLoading(false);
          }
        }
      } catch (error: any) {
        setPaymentLoading(false);
        toast.error(error.message);
        console.error(error.message);
      }
    }
  };

  const handleProceedPaymentClicked = async () => {
    if (event.id && registrationType) {
      await startDirectCheckout();
    }
  };

  const handleUnregisterClicked = async () => {
    if (registrationType === EventRegistrationType.PARTICIPANT && toDate(event?.registrationDeadline) < new Date()) {
      console.error('Registration deadline for participants exceeded.');
      return;
    } else {
      router.replace(`${routeEvents}/${event.id}/registration?unregister=1`);
    }
  };

  const handleConfirmWaiverClicked = async () => {
    router.replace(`${pageUrl}?page=${RegistrationProcessPage.REGISTRATION_TYPE}`);
  };

  const handleConfirmUnregisterClicked = async () => {
    if (session?.user?.username) {
      if (!event?.id || (registrationType === EventRegistrationType.PARTICIPANT && toDate(event?.registrationDeadline) < new Date())) {
        console.error('Registration deadline for participants exceeded.');
        return;
      } else {
        try {
          await deleteEventRegistration(event.id, session.user.username, session);
          router.replace(`${routeEvents}/${event.id}/registration`);
          router.refresh();
        } catch (error: any) {
          console.error(error.message);
        }
      }
    }
  };

  const handleCancelDialogClicked = async () => {
    router.replace(`${routeEvents}/${event.id}/registration`);
    router.refresh();
  };

  const handleCheckBoxSignUpForCompChanged = (compId: string) => {
    let compIds = Array.from(compSignUps);

    if (compIds.includes(compId)) {
      compIds = compIds.filter(item => item !== compId);
    } else {
      compIds.push(compId);
    }

    setCompSignUps(compIds);
  };

  const handleCheckBoxOrderAccommodationChanged = (accId: string) => {
    let accIds = Array.from(accommodationOrders);

    if (accIds.includes(accId)) {
      accIds = accIds.filter(item => item !== accId);
    } else {
      accIds.push(accId);
    }

    setAccommodationOrders(accIds);
  };

  const handleCheckBoxOrderOfferingChanged = (offeringId: string) => {
    let offIds = Array.from(offeringOrders);

    if (offIds.includes(offeringId)) {
      offIds = offIds.filter(item => item !== offeringId);
    } else {
      offIds.push(offeringId);
    }

    setOfferingOrders(offIds);
  };

  const cacheRegistrationInfo = async () => {
    try {
      const info: EventRegistrationInfo = {
        eventId: event.id,
        registrationType: registrationType,
        arrivalDate: arrivalDate?.toISOString(),
        departureDate: departureDate?.toISOString(),
        compSignUps: compSignUps,
        accommodationOrders: accommodationOrders,
        offeringOrders: offeringOrders,
        offeringTShirtSize: offeringTShirtSize === menuTShirtSizesWithUnspecified[0].value ? null : (offeringTShirtSize as TShirtSize),
      };

      sessionStorage.setItem('registrationInfo', JSON.stringify(info));
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    }
  };

  const cleanupCacheRegistrationInfo = async () => {
    try {
      sessionStorage.removeItem('registrationInfo');
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    }
  };

  useEffect(() => {
    if (event.id && session?.user.username) {
      getEventRegistration(event.id, session.user.username, session).then(registration => {
        if (registration) {
          setRegistrationType(registration.type);
          setRegistrationStatus(registration.status.toString());
          setOfferingOrders(registration.offeringOrders);
          setAccommodationOrders(registration.accommodationOrders);
        } else {
          setRegistrationStatus('Unregistered');
        }
      });
    }
  }, [session?.user.username]);

  useEffect(() => {
    const registrationInfoObject = sessionStorage.getItem('registrationInfo');
    if (registrationInfoObject) {
      const registrationInfo: EventRegistrationInfo = JSON.parse(registrationInfoObject);

      setRegistrationType(registrationInfo.registrationType);
      setCompSignUps(registrationInfo.compSignUps);
      setAccommodationOrders(registrationInfo.accommodationOrders);
      setOfferingOrders(registrationInfo.offeringOrders);
      setOfferingShirtSize(registrationInfo.offeringTShirtSize ? registrationInfo.offeringTShirtSize : menuTShirtSizesWithUnspecified[0].value);
    }
    menuTShirtSizesWithUnspecified[0].value ? null : (offeringTShirtSize as TShirtSize);
  }, []);

  useEffect(() => {
    const fetchParticipants = async () => {
      const registrations: Map<string, number> = new Map();

      for (let i = 0; i < competitions.length; i++) {
        const compId = competitions[i].id;
        if (compId) {
          const participants = await getCompetitionParticipants(compId);
          registrations.set(compId, participants.length);
        }
      }

      setExistingCompetitionRegistrations(registrations);
    };

    fetchParticipants();
  }, []);

  useEffect(() => {
    addMandatoryOfferings();
  }, [event]);

  const stepSequence = getStepSequence();
  const stepLabel = (step: RegistrationProcessPage): string => {
    switch (step) {
      case RegistrationProcessPage.REGISTRATION_TYPE:
        return t('stepDetails');
      case RegistrationProcessPage.COMPETITIONS:
        return t('stepCompetitions');
      case RegistrationProcessPage.OFFERINGS:
        return t('stepOfferings');
      case RegistrationProcessPage.ACCOMMODATIONS:
        return t('stepAccommodations');
      default:
        return t('stepCheckout');
    }
  };
  const summaryGroups: RegistrationSummaryGroup[] = [
    {
      label: t('pageCheckoutOverviewSectionRegistrationType'),
      items: registrationType ? [registrationType === EventRegistrationType.PARTICIPANT ? t('typeParticipant') : t('typeVisitor')] : [],
    },
    { label: t('pageCheckoutOverviewSectionCompetitions'), items: competitions.filter(c => c.id && compSignUps.includes(c.id)).map(c => c.name) },
    {
      label: t('pageCheckoutOverviewSectionOfferings'),
      items: getActiveOfferings()
        .filter(o => o.id && offeringOrders.includes(o.id))
        .map(o => o.description),
    },
    {
      label: t('pageCheckoutOverviewSectionAccommodations'),
      items: getActiveAccommodations()
        .filter(a => a.id && accommodationOrders.includes(a.id))
        .map(a => a.description),
    },
  ];

  return (
    <div className="min-h-0 flex-1 flex flex-col">
      <Toaster richColors />

      <Dialog
        title={t('dlgEventWaiverTitle')}
        queryParam="waiver"
        onCancel={handleCancelDialogClicked}
        onConfirm={handleConfirmWaiverClicked}
        confirmText={t('dlgEventWaiverBtnConfirm')}
        executeCancelAfterConfirmClicked={false}
      >
        <TextareaAutosize readOnly className="h-[90vw] w-[90vw] resize-none overflow-hidden bg-transparent outline-hidden" value={event.waiver} />
      </Dialog>

      <Dialog
        title={t('dlgEventUnregisterTitle')}
        queryParam="unregister"
        onCancel={handleCancelDialogClicked}
        onConfirm={handleConfirmUnregisterClicked}
        confirmText={t('dlgEventUnregisterBtnConfirm')}
      >
        <p>{t('dlgEventUnregisterText')}</p>
      </Dialog>

      <div className={registrationMainScrollClass}>
        <div className={registrationContentColumnClass}>
          <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4 sm:gap-6">
            <RegistrationEventHeader event={event} title={page ? t('pageTitleRegistrationFlow') : t('pageTitleOverview')}>
              {page && <RegistrationStepper steps={stepSequence.map(stepLabel)} currentIndex={stepSequence.indexOf(page as RegistrationProcessPage)} />}
            </RegistrationEventHeader>

            <div className={cn('grid min-w-0 grid-cols-1 gap-4 sm:gap-6', page && 'lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start')}>
              <div className="flex w-full min-w-0 flex-col items-stretch">
                {/* Overview */}
                {!page && (
                  <div className="flex w-full min-w-0 max-w-2xl flex-col gap-4 self-center">
                    <section className={registrationFormPanelClass}>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('pageOverviewRegistrationStatus')}</div>
                          <div className="mt-1.5">
                            <RegistrationStatusPill status={registrationStatus} />
                          </div>
                        </div>
                        {registrationType && registrationStatus !== 'Unregistered' && (
                          <span className="rounded-full border border-border px-3 py-1 text-sm font-medium text-foreground/80">
                            {registrationType === EventRegistrationType.PARTICIPANT ? t('typeParticipant') : t('typeVisitor')}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-3 rounded-xl bg-muted/50 p-3 sm:p-4">
                        {event?.id && toDate(event?.registrationOpen) > new Date() && (
                          <OverviewFact label={t('pageOverviewRegistrationStart')}>
                            {getShortDateString(event?.registrationOpen)}
                            <span className="ml-2 text-sm font-medium text-brand-strong">{t('daysLeft', { count: Math.max(0, differenceInDays(toDate(event?.registrationOpen), new Date())) })}</span>
                          </OverviewFact>
                        )}
                        {event?.id && toDate(event?.registrationOpen) < new Date() && event?.id && toDate(event?.registrationDeadline) > new Date() && (
                          <OverviewFact label={t('pageOverviewRegistrationOpenUntil')}>
                            {getShortDateString(event?.registrationDeadline)}
                            <span className="ml-2 text-sm font-medium text-brand-strong">{t('daysLeft', { count: Math.max(0, differenceInDays(toDate(event?.registrationDeadline), new Date())) })}</span>
                          </OverviewFact>
                        )}
                        {event?.id && toDate(event?.registrationDeadline) < new Date() && (
                          <OverviewFact label={t('pageOverviewRegistrationOver')}>{getShortDateString(event?.registrationDeadline)}</OverviewFact>
                        )}
                      </div>
                    </section>

                    {event.visaInvitationRequestsEnabled && isNaturalPerson(user.type) && user.type !== UserType.FAN && toDate(event.dateFrom) > new Date() && (
                      <section className={cn(registrationFormPanelClass, 'sm:flex-row sm:items-center sm:justify-between')}>
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                            <IconPlaneDeparture className="h-5 w-5" stroke={1.75} aria-hidden />
                          </span>
                          <p className="m-0 text-sm font-medium text-foreground">{t('pageOverviewRequireVisa')}</p>
                        </div>
                        <Button asChild variant="outline" className="rounded-xl">
                          <Link href={`${routeEvents}/${event.id}/registration/visa`}>{t('pageOverviewBtnRequestVisa')}</Link>
                        </Button>
                      </section>
                    )}
                  </div>
                )}

                {/* Page: Personal Details and Registration Type */}
                {page && page === RegistrationProcessPage.REGISTRATION_TYPE && (
                  <div className="flex flex-col gap-4">
                    <section className={registrationFormPanelClass}>
                      <h2 className={registrationSectionHeadingClass}>
                        <FieldLabel
                          id="registrationType"
                          label={t('pageParticipantSectionRegistrationTypeDescription')}
                          required
                          className={registrationSectionHeadingClass}
                        />
                      </h2>
                      <AttendeeChoice
                        required
                        participantFee={event.paymentMethodStripe.enabled && event.paymentMethodStripe.coverProviderFee ? event.participationFeeIncPaymentCosts : event.participationFee}
                        visitorFee={event.paymentMethodStripe.enabled && event.paymentMethodStripe.coverProviderFee ? event.visitorFeeIncPaymentCosts : event.visitorFee}
                        eventType={event.type}
                        userType={user.type}
                        disabled={[new Date() > toDate(event.registrationDeadline), new Date() > toDate(event.dateTo)]}
                        currency={event.currency}
                        checked={registrationType}
                        selectable={true}
                        hideVisitorOption={!event.enableVisitorRegistration || event.paymentMethodStripe.enabled === false}
                        onCheckedChange={registrationType => {
                          handleRadioItemRegistrationTypeClicked(registrationType);
                        }}
                      />
                    </section>

                    {event.paymentMethodStripe.enabled && (
                      <section className={registrationFormPanelClass}>
                        <h2 className={registrationSectionHeadingClass}>{t('pageParticipantSectionTravelInfoDescription')}</h2>
                        <RegistrationFieldRow label={t('pageParticipantSectionTravelInfoArrivalDate')}>
                          <DatePicker
                            date={arrivalDate}
                            fromDate={subDays(toDate(event.dateFrom), 14)}
                            toDate={toDate(event.dateTo)}
                            onChange={value => {
                              handleArrivalChanged(value);
                            }}
                          />
                        </RegistrationFieldRow>
                        <RegistrationFieldRow label={t('pageParticipantSectionTravelInfoDepartureDate')}>
                          <DatePicker
                            date={departureDate}
                            fromDate={toDate(event.dateFrom)}
                            toDate={addDays(toDate(event.dateTo), 14)}
                            onChange={value => {
                              handleDepartureChanged(value);
                            }}
                          />
                        </RegistrationFieldRow>
                      </section>
                    )}

                    <section className={registrationFormPanelClass}>
                      <h2 className={registrationSectionHeadingClass}>{t('pageParticipantSectionUserInfoDescription')}</h2>
                      <div className="flex min-w-0 flex-col gap-3">
                        <TextInput
                          id={'firstName'}
                          label={t('pageParticipantSectionUserInfoFirstName')}
                          value={user.firstName}
                          required
                          onChange={e => {
                            handleFirstNameChanged(e.currentTarget.value);
                          }}
                        />

                        <TextInput
                          id={'lastName'}
                          label={t('pageParticipantSectionUserInfoLastName')}
                          value={user.lastName}
                          required
                          onChange={e => {
                            handleLastNameChanged(e.currentTarget.value);
                          }}
                        />

                        {user.type !== UserType.FAN && (
                          <TextInput
                            id={'nickName'}
                            label={t('pageParticipantSectionUserInfoArtistName')}
                            value={user.nickName}
                            onChange={e => {
                              handleNickNameChanged(e.currentTarget.value);
                            }}
                          />
                        )}

                        <RegistrationFieldRow id="birthday" label={t('pageParticipantSectionUserInfoBirthday')} required>
                          <DatePicker
                            id="birthday"
                            date={user.birthday ? toDate(toBirthdayDateOnly(user.birthday) ?? user.birthday) : undefined}
                            fromDate={new Date(1970, 0, 1)}
                            toDate={subYears(new Date(), 6)}
                            required
                            onChange={value => {
                              handleBirthdayChanged(value);
                            }}
                          />
                        </RegistrationFieldRow>

                        {user.type !== UserType.FAN && (
                          <>
                            {(event.type == EventType.COMPETITION_ONLINE || event.registrationCollectPhoneNumber) && registrationType !== EventRegistrationType.VISITOR && (
                              <RegistrationFieldRow
                                id="phoneNumber"
                                label={t('pageParticipantSectionUserPhoneNumber')}
                                required={event.type === EventType.COMPETITION_ONLINE}
                              >
                                <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:gap-2">
                                  <div className="min-w-0 w-full flex-1">
                                    <ComboBox
                                      id="phoneCountryCode"
                                      menus={menuPhoneCountryCodesWithUnspecified}
                                      value={user.phoneCountryCode ? user.phoneCountryCode?.toString() : menuPhoneCountryCodesWithUnspecified[0].value}
                                      searchEnabled={true}
                                      required={event.type === EventType.COMPETITION_ONLINE}
                                      onChange={(value: any) => {
                                        handlePhoneCountryCodeChanged(value);
                                      }}
                                    />
                                  </div>
                                  <div className="min-w-0 w-full flex-1 sm:pb-0.5">
                                    <TextInput
                                      id={'phoneNumber'}
                                      label={''}
                                      labelOnTop={true}
                                      type="tel"
                                      placeholder="1516 123456"
                                      value={user.phoneNumber?.toString() || ''}
                                      required={event.type === EventType.COMPETITION_ONLINE}
                                      onChange={e => {
                                        handlePhoneNumberChanged(e.currentTarget.value);
                                      }}
                                    />
                                  </div>
                                </div>
                              </RegistrationFieldRow>
                            )}

                            <TextInput
                              id={'instagramHandle'}
                              label={t('pageParticipantSectionUserInfoInstagramHandle')}
                              placeholder="@fsmeet_com"
                              value={user.instagramHandle}
                              onChange={e => {
                                handleInstagramHandleChanged(e.currentTarget.value);
                              }}
                            />
                          </>
                        )}
                      </div>
                    </section>

                    {registrationTypePageHints.length > 0 && (
                      <ul
                        className="flex flex-col gap-1.5 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
                        role="status"
                      >
                        {registrationTypePageHints.map(h => (
                          <li key={h} className="flex items-start gap-2">
                            <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" stroke={1.75} aria-hidden />
                            {h}
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="text-sm text-muted-foreground">{t('requiredLegend')}</p>
                  </div>
                )}

                {/* Page: Competitions */}
                {page && page === RegistrationProcessPage.COMPETITIONS && (
                  <div className={registrationStepClass}>
                    <FieldLabel id="competitions" label={t('stepCompetitions')} required className={registrationSectionHeadingClass} />
                    <p className={registrationStepIntroTextClass}>{t('pageCompetitionDescription')}</p>

                    <CompetitionList
                      competitions={competitions}
                      amountRegistrations={Array.from(existingCompetitionRegistrations.values())}
                      paymentFeeCover={event.paymentMethodStripe.enabled && event.paymentMethodStripe.coverProviderFee}
                      currency={event.currency}
                      userAge={user.age}
                      userGender={user.gender}
                      disabled={competitions.map(comp => {
                        // validate competition
                        if (comp.isFollowUpCompetition) {
                          return true;
                        }

                        if (comp.registrationEnabled === false) {
                          return true;
                        }

                        // check if gender does not fit
                        if (comp.gender !== CompetitionGender.MIXED && comp.gender !== user.gender) {
                          return true;
                        }

                        // check if age does not fit
                        if (comp.maxAge > 0 && (!user.age || comp.maxAge < user.age)) {
                          return true;
                        }

                        // check if comp is full
                        if (comp.id) {
                          const amountRegs = existingCompetitionRegistrations.get(comp.id);
                          if (comp.maxAmountParticipants > 0 && amountRegs && comp.maxAmountParticipants <= amountRegs) {
                            return true;
                          }
                        }

                        return false;
                      })}
                      checked={competitions.map(comp => {
                        return comp.id && compSignUps.includes(comp.id) ? true : false;
                      })}
                      selectable={true}
                      onCheckedChange={(checked, comId) => {
                        if (comId) handleCheckBoxSignUpForCompChanged(comId);
                      }}
                    />

                    {compSignUps.length === 0 && (
                      <ul
                        className="flex flex-col gap-1.5 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
                        role="status"
                      >
                        <li className="flex items-start gap-2">
                          <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" stroke={1.75} aria-hidden />
                          {t('errCompetitionRequired')}
                        </li>
                      </ul>
                    )}
                    <p className="text-sm text-muted-foreground">{t('requiredLegend')}</p>
                  </div>
                )}

                {/* Page: Offerings */}
                {page && page === RegistrationProcessPage.OFFERINGS && (
                  <div className={registrationStepClass}>
                    <p className={registrationStepIntroTextClass}>{t('pageOfferingDescription')}</p>

                    <OfferingList
                      offerings={getActiveOfferings()}
                      paymentFeeCover={event.paymentMethodStripe.enabled && event.paymentMethodStripe.coverProviderFee}
                      currency={event.currency}
                      registrationType={registrationType}
                      checked={getActiveOfferings().map(off => {
                        return off.id && offeringOrders.includes(off.id) ? true : false;
                      })}
                      tShirtSize={offeringTShirtSize}
                      selectable={true}
                      onCheckedChange={(checked, offeringId) => {
                        if (offeringId) handleCheckBoxOrderOfferingChanged(offeringId);
                      }}
                      onShirtSizeChange={size => {
                        setOfferingShirtSize(size);
                      }}
                    />

                    {shirtSizeSelectionRequired && shirtSizeMissing && (
                      <ul
                        className="flex flex-col gap-1.5 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
                        role="status"
                      >
                        <li className="flex items-start gap-2">
                          <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" stroke={1.75} aria-hidden />
                          {t('errShirtSizeRequired')}
                        </li>
                      </ul>
                    )}
                    {shirtSizeSelectionRequired && <p className="text-sm text-muted-foreground">{t('requiredLegend')}</p>}
                  </div>
                )}

                {/* Page: Accommodations */}
                {page && page === RegistrationProcessPage.ACCOMMODATIONS && (
                  <div className={registrationStepClass}>
                    <p className={registrationStepIntroTextClass}>{t('pageAccommodationDescription')}</p>

                    <AccommodationList
                      accommodations={getActiveAccommodations()}
                      paymentFeeCover={event.paymentMethodStripe.enabled && event.paymentMethodStripe.coverProviderFee}
                      currency={event.currency}
                      checked={getActiveAccommodations().map(acc => {
                        return acc.id && accommodationOrders.includes(acc.id) ? true : false;
                      })}
                      selectable={true}
                      onCheckedChange={(checked, accommodationId) => {
                        if (accommodationId) handleCheckBoxOrderAccommodationChanged(accommodationId);
                      }}
                    />
                  </div>
                )}

                {/* Page: Checkout Overview */}
                {page && page === RegistrationProcessPage.CHECKOUT_OVERVIEW && (
                  <div className={registrationStepClass}>
                    <p className={registrationStepIntroTextClass}>{t('pageCheckoutOverviewDescription')}</p>

                    {registrationType && (
                      <PaymentDetails
                        event={event}
                        competitions={competitions}
                        registrationType={registrationType}
                        compSignUps={compSignUps}
                        accommodationOrders={accommodationOrders}
                        offeringOrders={offeringOrders}
                        paymentFeeCover={event.paymentMethodStripe.enabled && event.paymentMethodStripe.coverProviderFee}
                        donationLocked={registrationStatus !== 'Unregistered' || paymentLoading || !!paymentClientSecret}
                        onDonationCheckedChange={donationAmount => {
                          setDonationAmount(donationAmount);
                        }}
                      />
                    )}

                    {paymentClientSecret && (
                      <div className="w-full rounded-xl border border-border/60 bg-background p-4">
                        <CheckoutForm
                          key={paymentClientSecret}
                          clientSecret={paymentClientSecret}
                          stripeAccount={paymentCheckout?.stripeAccountId || undefined}
                          confirmPaymentBtnText={t('btnPay')}
                          returnUrl={paymentReturnUrl}
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Overview: embedded payment after Proceed Payment */}
                {!page && paymentClientSecret && (
                  <div className="mx-auto mt-4 w-full min-w-0 max-w-2xl rounded-xl border border-border/60 bg-background p-4">
                    <CheckoutForm
                      key={paymentClientSecret}
                      clientSecret={paymentClientSecret}
                      stripeAccount={paymentCheckout?.stripeAccountId || undefined}
                      confirmPaymentBtnText={t('btnPay')}
                      returnUrl={paymentReturnUrl}
                    />
                  </div>
                )}
              </div>

              {page && (
                <aside className="min-w-0 lg:sticky lg:top-0">
                  <RegistrationSummary groups={summaryGroups} />
                </aside>
              )}
            </div>
          </div>
        </div>
      </div>

      <Navigation>
        {!page && <ActionButton href={`${routeEvents}/${event.id}`} action={Action.BACK} />}
        {/* Button Cancel Process */}
        {page && (
          <Button type="button" variant="outline" className="rounded-xl" onClick={handleCancelClicked}>
            {t('btnBackToOverview')}
          </Button>
        )}

        <div className="flex gap-1">
          {/* Button Back One Page */}
          {page && <ActionButton action={Action.BACK} onClick={handlePreviousClicked} />}

          {/* Button Continue */}
          {nextButtonShown() && (
            <Button
              type="button"
              variant="action"
              className={ctaActionButtonClassName}
              disabled={nextButtonDisabled() || toDate(event?.registrationOpen) > new Date() || toDate(event?.dateTo) < new Date() || false}
              onClick={handleNextClicked}
            >
              {page ? t('btnNextPage') : t('btnRegister')}
            </Button>
          )}

          {/* Button Checkout */}
          {page === RegistrationProcessPage.CHECKOUT_OVERVIEW && registrationStatus === 'Unregistered' && !paymentClientSecret && (
            <Button type="button" variant="action" className={ctaActionButtonClassName} disabled={paymentLoading} onClick={handleRegisterNowClicked}>
              {paymentLoading ? t('btnWorking') : getRegisterCtaLabel()}
            </Button>
          )}

          {/* Button Unregister */}
          {!page && registrationStatus === EventRegistrationStatus.PENDING && !paymentClientSecret && (
            <Button
              type="button"
              variant="actionCritical"
              className={ctaActionButtonClassName}
              disabled={
                (registrationType === EventRegistrationType.PARTICIPANT && toDate(event?.registrationDeadline) < new Date()) ||
                (registrationType === EventRegistrationType.VISITOR && toDate(event?.dateTo) < new Date()) ||
                false
              }
              onClick={() => {
                handleUnregisterClicked();
              }}
            >
              {t('btnUnregister')}
            </Button>
          )}

          {/* Button Proceed Payment */}
          {proceedPaymentButtonShown() && !paymentClientSecret && (
            <Button
              type="button"
              variant="action"
              className={ctaActionButtonClassName}
              disabled={
                paymentLoading ||
                (registrationType === EventRegistrationType.PARTICIPANT && toDate(event?.dateFrom) < new Date()) ||
                (registrationType === EventRegistrationType.VISITOR && toDate(event?.dateTo) < new Date()) ||
                false
              }
              onClick={() => {
                handleProceedPaymentClicked();
              }}
            >
              {paymentLoading ? t('btnWorking') : t('btnProceedPayment')}
            </Button>
          )}
        </div>
      </Navigation>
    </div>
  );
};
