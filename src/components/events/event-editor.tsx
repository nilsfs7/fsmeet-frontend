'use client';

import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react';
import TextInput from '../common/text-input';
import { addDays, addYears, endOfDay, startOfDay } from 'date-fns';
import { toDate, toUtcIso } from '@/lib/date';
import { Event } from '@/domain/types/event';
import { EventType } from '@/domain/enums/event-type';
import CheckBox from '../common/check-box';
import TextInputLarge from '../common/text-input-large';
import { EventDescriptionEditor } from './event-description-editor';
import { PaymentMethodCash } from '@/domain/types/payment-method-cash';
import { PaymentMethodSepa } from '@/domain/types/payment-method-sepa';
import ComboBox from '../common/combo-box';
import { menuEventTypes } from '@/domain/constants/menus/menu-event-types';
import CurInput from '../common/currency-input';
import { EventState } from '@/domain/enums/event-state';
import { DatePicker } from '../common/date-picker';
import { EditorMode } from '@/domain/enums/editor-mode';
import Link from 'next/link';
import { routeAccount, routeEvents } from '@/domain/constants/routes';
import { useTranslations } from 'next-intl';
import { EventMaintainer } from '@/domain/types/event-maintainer';
import UserCard from '../user/user-card';
import ActionButton from '../common/action-button';
import { Action } from '@/domain/enums/action';
import { User } from '@/domain/types/user';
import { getUser } from '@/infrastructure/clients/user.client';
import { isEventAdmin } from '@/functions/is-event-admin';
import { useSession } from 'next-auth/react';
import { PaymentMethodStripe } from '@/domain/types/payment-method-stripe';
import { Button, ctaActionButtonClassName } from '@/components/ui/button';
import { menuCountriesWithUnspecified } from '@/domain/constants/menus/menu-countries';
import { imgImagePlaceholder } from '@/domain/constants/images';
import { deleteEventPoster } from '@/infrastructure/clients/event.client';
import { toast } from 'sonner';
import { convertCurrencyDecimalToInteger, convertCurrencyIntegerToDecimal } from '@/functions/currency-conversion';
import { CurrencyCode } from '@/domain/enums/currency-code';
import { menuCurrencies } from '@/domain/constants/menus/menu-currencies';
import { EventCategory } from '@/domain/enums/event-category';
import { menuEventCategories } from '@/domain/constants/menus/menu-event-categories';
import { UserVerificationState } from '../../domain/enums/user-verification-state';
import { LicenseType } from '../../domain/enums/license-type';
import { cn } from '@/lib/utils';
import { IconPhotoUp } from '@tabler/icons-react';
import { FieldLabel } from '../common/field-label';
import { compressImage } from '@/functions/compress-image';

const EDITOR_CARD_CLASS = cn(
  'flex w-full max-w-2xl min-w-0 flex-col overflow-y-auto scrollbar-none',
  'gap-4 rounded-2xl border border-border bg-background p-4 shadow-xs sm:gap-5 sm:p-6',
  'dark:border-border/50 dark:bg-background/60 dark:supports-backdrop-filter:bg-background/50',
);
const FIELD_ROW_CLASS = 'grid min-w-0 grid-cols-1 gap-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:items-center sm:gap-x-4';
const FIELD_LABEL_CLASS = 'min-w-0 text-sm font-medium leading-tight text-foreground/80';
const FIELD_CONTROL_CLASS = 'min-w-0 w-full';
const READONLY_VALUE_CLASS = 'min-w-0 text-sm text-foreground/90';
const SECTION_H2 = 'text-base font-semibold leading-tight text-foreground';

function SectionHeader({ title, first = false }: { title: string; first?: boolean }) {
  return (
    <div className={cn('-mx-4 flex items-center gap-2 border-border/70 bg-muted/40 px-4 py-2.5 sm:-mx-6 sm:px-6', first ? '-mt-4 rounded-t-2xl border-b sm:-mt-6' : 'mt-2 border-y')}>
      <span className="h-4 w-1 rounded-full bg-brand" aria-hidden />
      <h2 className={SECTION_H2}>{title}</h2>
    </div>
  );
}

function FieldRow({ id, label, tooltip, children }: { id?: string; label: string; tooltip?: string; children: ReactNode }) {
  return (
    <div className={FIELD_ROW_CLASS}>
      {tooltip && id ? (
        <FieldLabel id={id} label={label} tooltip={tooltip} className={cn(FIELD_LABEL_CLASS, 'self-center')} />
      ) : (
        <div className={FIELD_LABEL_CLASS}>{label}</div>
      )}
      <div className={FIELD_CONTROL_CLASS}>{children}</div>
    </div>
  );
}

const EVENT_NAME_MAX_LENGTH = 64;
const ALIAS_MAX_LENGTH = 16;

function validateAlias(input: string): boolean {
  if (input.length <= ALIAS_MAX_LENGTH) {
    const regexLowerAlphaNum: RegExp = /^[a-z0-9]+$/;
    if (input.length === 0 || regexLowerAlphaNum.test(input)) {
      return true;
    }
  }

  return false;
}

interface IEventEditorProps {
  editorMode: EditorMode;
  users: User[];
  event?: Event;
  onEventUpdate: (event: Event) => void;
  onEventPosterUpdate: (image: File) => void;
}

const EventEditor = ({ editorMode, users, event, onEventUpdate, onEventPosterUpdate }: IEventEditorProps) => {
  const t = useTranslations('global/components/event-editor');

  const { data: session } = useSession();

  const [eventAdmin, setEventAdmin] = useState<User>();

  const [name, setEventName] = useState(event?.name || '');
  const [alias, setEventAlias] = useState(event?.alias || '');
  const [dateFrom, setDateFrom] = useState<string>(event?.dateFrom ? event.dateFrom : toUtcIso(addDays(startOfDay(new Date()), 7)));
  const [dateTo, setDateTo] = useState<string>(event?.dateTo ? event.dateTo : toUtcIso(addDays(endOfDay(new Date()), 7)));
  const [registrationOpen, setRegistrationOpen] = useState<string>(event?.registrationOpen ? event.registrationOpen : toUtcIso(startOfDay(new Date())));
  const [registrationDeadline, setRegistrationDeadline] = useState<string>(event?.registrationDeadline ? event.registrationDeadline : toUtcIso(addDays(endOfDay(new Date()), 6)));
  const [description, setDescription] = useState(event?.description || '');
  const [venueName, setVenueName] = useState(event?.venueName || '');
  const [venueHouseNo, setVenueHouseNo] = useState(event?.venueHouseNo || '');
  const [venueStreet, setVenueStreet] = useState(event?.venueStreet || '');
  const [venueCity, setVenueCity] = useState(event?.venueCity || '');
  const [venuePostCode, setVenuePostCode] = useState(event?.venuePostCode || '');
  const [venueCountryCode, setVenueCountryCode] = useState(event?.venueCountryCode || '');
  const [eventType, setEventType] = useState<EventType>(event?.type || EventType.COMPETITION);
  const [category, setEventCategory] = useState<EventCategory>(event?.category || EventCategory.NATIONAL);
  const [isWffaRanked, setIsWffaRanked] = useState(event?.isWffaRanked || false);
  const [prizeMoney, setPrizeMoney] = useState(event?.prizeMoney || 0);
  const [participantDrinks, setParticipantDrinks] = useState<boolean>(event?.participantDrinks || false);
  const [participantSnacks, setParticipantSnacks] = useState<boolean>(event?.participantSnacks || false);
  const [trailerUrl, setTrailerUrl] = useState(event?.trailerUrl || null);
  const [livestreamUrl, setLivestreamUrl] = useState(event?.livestreamUrl || null);
  const [messengerInvitationUrl, setMessengerInvitationUrl] = useState(event?.messengerInvitationUrl || null);
  const [donationUrl, setDonationUrl] = useState(event?.donationUrl || null);
  const [participationFee, setParticipationFee] = useState(event?.participationFee || 0);
  const [enableVisitorRegistration, setEnableVisitorRegistration] = useState<boolean>(event?.enableVisitorRegistration || eventType !== EventType.COMPETITION_ONLINE);
  const [visitorFee, setVisitorFee] = useState(event?.visitorFee || 0);
  const [currency, setCurrency] = useState(event?.currency || CurrencyCode.EUR);
  const [paymentMethodCashEnabled, setPaymentMethodCashEnabled] = useState<boolean>(event?.paymentMethodCash?.enabled || false);
  const [paymentMethodSepaEnabled, setPaymentMethodSepaEnabled] = useState<boolean>(event?.paymentMethodSepa?.enabled || false);
  const [paymentMethodSepaBank, setPaymentMethodSepaBank] = useState<string>(event?.paymentMethodSepa?.bank || '');
  const [paymentMethodSepaRecipient, setPaymentMethodSepaRecipient] = useState<string>(event?.paymentMethodSepa?.recipient || '');
  const [paymentMethodSepaIban, setPaymentMethodSepaIban] = useState<string>(event?.paymentMethodSepa?.iban || '');
  const [paymentMethodSepaReference, setPaymentMethodSepaReference] = useState<string>(event?.paymentMethodSepa?.reference || '');
  const [paymentMethodStripeEnabled, setPaymentMethodStripeEnabled] = useState<boolean>(event?.paymentMethodStripe?.enabled || false);
  const [paymentMethodStripeCoverProviderFee, setPaymentMethodStripeCoverProviderFee] = useState<boolean>(event?.paymentMethodStripe?.coverProviderFee || false);
  const [maintainers, setMaintainers] = useState<EventMaintainer[]>(event?.maintainers || []);
  const [maintainerToAddUsername, setMaintainerToAddUsername] = useState<string>();
  const [showUserCountryFlag, setShowUserCountryFlag] = useState<boolean>(event?.showUserCountryFlag || true);
  const [registrationCollectPhoneNumber, setRegistrationCollectPhoneNumber] = useState<boolean>(event?.registrationCollectPhoneNumber || false);
  const [autoApproveRegistrations, setAutoApproveRegistrations] = useState<boolean>(event?.autoApproveRegistrations || false);
  const [notifyOnRegistration, setNotifyOnRegistration] = useState<boolean>(event?.notifyOnRegistration || true);
  const [allowComments, setAllowComments] = useState<boolean>(event?.allowComments || true);
  const [notifyOnComment, setNotifyOnComment] = useState<boolean>(event?.notifyOnComment || true);
  const [waiver, setWaiver] = useState(event?.waiver || '');
  const [visaInvitationRequestsEnabled, setVisaInvitationRequestsEnabled] = useState<boolean>(event?.visaInvitationRequestsEnabled || false);
  const [imgPoster, setImgPoster] = useState<File>();
  const [imgPosterObjectURL, setImgPosterObjectURL] = useState<string>();

  const uploadToClient = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) {
      return;
    }

    try {
      const prepared = await compressImage(selected);
      setImgPoster(prepared);
      setImgPosterObjectURL(previous => {
        if (previous) {
          URL.revokeObjectURL(previous);
        }
        return URL.createObjectURL(prepared);
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      toast.error(message);
      console.error(message);
    } finally {
      e.target.value = '';
    }
  };

  const updateEventPoster = () => {
    if (imgPoster) {
      onEventPosterUpdate(imgPoster);
    }
  };

  const handleEventTypeChanged = async (type: EventType) => {
    setEventType(type);

    if (type === EventType.MEETING) {
      setEventCategory(EventCategory.INTERNATIONAL);
      setPrizeMoney(0);
    }

    if (type !== EventType.COMPETITION) {
      setIsWffaRanked(false);
    }
  };

  const handleDeleteEventPosterClicked = async () => {
    if (event?.id) {
      try {
        await deleteEventPoster(event?.id, session);
        setImgPoster(undefined);
        setImgPosterObjectURL(undefined);
        toast.info(t('toastPosterDeleted'));
      } catch (error: any) {
        toast.error(error.message);
        console.error(error.message);
      }
    }
  };

  const handleInputChangeAlias = (event: any) => {
    let alias: string = event.currentTarget.value;
    alias = alias.toLowerCase();

    if (validateAlias(alias)) {
      setEventAlias(alias);
    }
  };

  const checkUserInMaintainerList = (username: string): boolean => {
    return maintainers.some(maintainer => {
      if (maintainer.username === username) {
        return maintainer;
      }
    });
  };

  const addUserToMaintainerList = (username: string) => {
    try {
      const maintainer = users.filter(user => {
        if (user.username === username) {
          return user;
        }
      })[0];

      const newArray = Array.from(maintainers);
      newArray.push({ username: maintainer.username });
      setMaintainers(newArray);
    } catch (error: any) {
      console.error(error.message);
    }
  };

  const handleCheckBoxIsWffaRankedClicked = async () => {
    setIsWffaRanked(!isWffaRanked);

    // add wffa to maintainers list
    const username = 'wffa';
    if (!isWffaRanked === true && session?.user.username !== username) {
      if (!checkUserInMaintainerList(username)) {
        addUserToMaintainerList(username);
      }
    }
  };

  const handleAddMaintainerClicked = async (username: string) => {
    if (checkUserInMaintainerList(username)) {
      console.error(`${username} already assigned in maintainers list.`);
    } else {
      addUserToMaintainerList(username);
      setMaintainerToAddUsername(undefined);
    }
  };

  const handleDeleteMaintainerClicked = async (maintainer: EventMaintainer) => {
    try {
      const newArray = Array.from(maintainers);
      const index = newArray.indexOf(maintainer);
      newArray.splice(index, 1);
      setMaintainers(newArray);
    } catch (error: any) {
      console.error(error.message);
    }
  };

  const handlePrizeMoneyChanged = (float: number) => {
    setPrizeMoney(convertCurrencyDecimalToInteger(float, currency));

    if (float === 0) {
      setPrizeMoney(0);
    }
  };

  const handleParticipationFeeChanged = (float: number) => {
    setParticipationFee(convertCurrencyDecimalToInteger(float, currency));

    if (float === 0) {
      setVisitorFee(0);
    }
  };

  const handleVisitorFeeChanged = (float: number) => {
    setVisitorFee(convertCurrencyDecimalToInteger(float, currency));
  };

  const handleCurrencyChanged = (newCurrency: CurrencyCode) => {
    // recalculate fees because conversion rate may have changed
    setParticipationFee(convertCurrencyDecimalToInteger(convertCurrencyIntegerToDecimal(participationFee, currency), newCurrency));
    setVisitorFee(convertCurrencyDecimalToInteger(convertCurrencyIntegerToDecimal(visitorFee, currency), newCurrency));

    setCurrency(newCurrency);
  };

  const updateEvent = () => {
    const paymentMethodCash: PaymentMethodCash = { enabled: paymentMethodCashEnabled };
    const paymentMethodSepa: PaymentMethodSepa = {
      enabled: paymentMethodSepaEnabled,
      bank: paymentMethodSepaBank,
      recipient: paymentMethodSepaRecipient,
      iban: paymentMethodSepaIban,
      reference: paymentMethodSepaReference,
    };
    const paymentMethodStripe: PaymentMethodStripe = { enabled: paymentMethodStripeEnabled, coverProviderFee: paymentMethodStripeCoverProviderFee };

    onEventUpdate({
      id: event?.id,
      licenseType: event?.licenseType || LicenseType.FREE,
      name,
      alias,
      admin: event?.admin,
      maintainers,
      type: eventType,
      description,
      dateFrom,
      dateTo,
      registrationOpen,
      registrationDeadline,
      venueName,
      venueHouseNo,
      venueStreet,
      venueCity,
      venuePostCode,
      venueCountryCode,
      category,
      isWffaRanked,
      prizeMoney,
      participantDrinks,
      participantSnacks,
      trailerUrl,
      livestreamUrl,
      messengerInvitationUrl,
      donationUrl,
      participationFee,
      participationFeeIncPaymentCosts: -1,
      enableVisitorRegistration,
      visitorFee,
      visitorFeeIncPaymentCosts: -1,
      currency,
      paymentMethodCash,
      paymentMethodSepa,
      paymentMethodStripe,
      showUserCountryFlag,
      registrationCollectPhoneNumber,
      autoApproveRegistrations,
      notifyOnRegistration,
      allowComments,
      notifyOnComment,
      waiver,
      visaInvitationRequestsEnabled,
      accommodations: [],
      offerings: [],
      state: event?.state || EventState.CREATED,
      imageUrlPoster: event?.imageUrlPoster || '',
    });
  };

  const disableStripe = () => {
    setPaymentMethodStripeEnabled(false);
    setVisitorFee(0); // reset visitor fee, when Stripe not selected

    if (event?.licenseType === LicenseType.FREE) {
      setRegistrationCollectPhoneNumber(false);
    }
  };

  // Session refreshes when the browser tab regains focus. Fields are initialized from
  // `event` and must stay as the user left them.
  useEffect(() => {
    if (editorMode === EditorMode.EDIT && event?.admin) {
      getUser(event.admin, session).then(eventAdmin => {
        setEventAdmin(eventAdmin);
      });
    }
  }, [session]);

  useEffect(() => {
    if (editorMode === EditorMode.CREATE && session?.user.username) {
      getUser(session?.user.username, session).then(eventAdmin => {
        setEventAdmin(eventAdmin);
      });
    }
  }, [session]);

  // fires back event
  useEffect(() => {
    updateEvent();
  }, [
    name,
    alias,
    maintainers,
    dateFrom,
    dateTo,
    registrationOpen,
    registrationDeadline,
    description,
    venueName,
    venueHouseNo,
    venueStreet,
    venueCity,
    venuePostCode,
    venueCountryCode,
    eventType,
    category,
    isWffaRanked,
    prizeMoney,
    participantDrinks,
    participantSnacks,
    trailerUrl,
    livestreamUrl,
    messengerInvitationUrl,
    donationUrl,
    participationFee,
    enableVisitorRegistration,
    visitorFee,
    currency,
    paymentMethodCashEnabled,
    paymentMethodSepaEnabled,
    paymentMethodSepaBank,
    paymentMethodSepaRecipient,
    paymentMethodSepaIban,
    paymentMethodSepaReference,
    paymentMethodStripeEnabled,
    paymentMethodStripeCoverProviderFee,
    showUserCountryFlag,
    registrationCollectPhoneNumber,
    autoApproveRegistrations,
    notifyOnRegistration,
    allowComments,
    notifyOnComment,
    waiver,
    visaInvitationRequestsEnabled,
  ]);

  // fires event poster back
  useEffect(() => {
    updateEventPoster();
  }, [imgPosterObjectURL]);

  return (
    <div className={EDITOR_CARD_CLASS}>
      <SectionHeader first title={t('sectionGeneral')} />

      <TextInput
        id={'name'}
        label={t('inputName')}
        placeholder="German Freestyle Football Championship 2023"
        value={name}
        maxInputLength={EVENT_NAME_MAX_LENGTH}
        onChange={e => setEventName(e.currentTarget.value)}
      />

      <TextInput
        id={'alias'}
        label={t('inputAlias')}
        placeholder="gffc2023"
        value={alias}
        maxInputLength={ALIAS_MAX_LENGTH}
        labelTooltip={t('tooltipAlias')}
        onChange={e => {
          handleInputChangeAlias(e);
        }}
      />

      <FieldRow label={t('cbType')}>
        {editorMode === EditorMode.CREATE ? (
          <ComboBox
            menus={menuEventTypes}
            value={eventType}
            onChange={(value: EventType) => {
              handleEventTypeChanged(value);
            }}
          />
        ) : (
          <div className={READONLY_VALUE_CLASS}>{menuEventTypes.find(item => item.value === eventType)?.text}</div>
        )}
      </FieldRow>

      {eventType !== EventType.MEETING && (
        <FieldRow label={t('cbCategory')}>
          <ComboBox
            menus={menuEventCategories(eventAdmin?.isWffaMember || false)}
            value={category}
            onChange={(value: EventCategory) => {
              setEventCategory(value);
            }}
          />
        </FieldRow>
      )}

      {eventType === EventType.COMPETITION && (
        <CheckBox
          id={'isWffaRanked'}
          label={t('chbIsWffaRanked')}
          labelTooltip={t('tooltipIsWffaRanked')}
          value={isWffaRanked}
          disabled={!isEventAdmin(event, session)}
          onChange={() => {
            handleCheckBoxIsWffaRankedClicked();
          }}
        />
      )}

      {event?.state && (
        <FieldRow label={t('lblState')}>
          <Link href={`${routeEvents}/${event.id}?state=1`} className="min-w-0">
            <span id={'eventState'} className={cn(READONLY_VALUE_CLASS, 'hover:underline')}>
              {(event?.state.charAt(0).toUpperCase() + event?.state.slice(1)).replaceAll('_', ' ')}
            </span>
          </Link>
        </FieldRow>
      )}

      <div className="flex min-w-0 flex-col gap-2">
        <span className={FIELD_LABEL_CLASS}>{t('lblPoster')}</span>
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-stretch">
          <div className="relative shrink-0 self-center sm:self-auto">
            <img
              src={imgPosterObjectURL ? imgPosterObjectURL : event?.imageUrlPoster ? event.imageUrlPoster : imgImagePlaceholder}
              alt=""
              className={cn('h-28 w-28 rounded-2xl border border-border/60 bg-muted', imgPosterObjectURL || event?.imageUrlPoster ? 'object-cover' : 'object-contain p-7 opacity-40 dark:invert')}
            />
            {event?.imageUrlPoster && (
              <div className="absolute -right-2 -top-2">
                <ActionButton
                  action={Action.DELETE}
                  onClick={() => {
                    handleDeleteEventPosterClicked();
                  }}
                />
              </div>
            )}
          </div>
          <label
            className={cn(
              'flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-border px-4 py-5 text-center transition-colors',
              'hover:border-brand/50 hover:bg-brand-soft/30 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30',
            )}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
              <IconPhotoUp className="h-5 w-5" stroke={1.75} aria-hidden />
            </span>
            <span className="max-w-full truncate text-sm font-semibold text-foreground">{imgPoster ? imgPoster.name : t('lblChoosePoster')}</span>
            <input type="file" accept="image/*" className="sr-only" onChange={uploadToClient} />
          </label>
        </div>
      </div>

      <EventDescriptionEditor
        id={'description'}
        label={t('inputDescription')}
        placeholder="German Championship"
        value={description}
        labels={{
          bold: t('btnBold'),
          italic: t('btnItalic'),
          strikethrough: t('btnStrikethrough'),
          heading1: t('btnHeading1'),
          heading2: t('btnHeading2'),
          heading3: t('btnHeading3'),
          bulletList: t('btnBulletList'),
        }}
        onChange={e => {
          setDescription(e.currentTarget.value);
        }}
      />

      <div className="grid min-w-0 grid-cols-1 gap-4 rounded-2xl border border-border/70 bg-muted/20 p-3 sm:grid-cols-2 sm:p-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={FIELD_LABEL_CLASS}>{t('datePickerFrom')}</span>
          <div>
            <DatePicker
              date={toDate(dateFrom)}
              fromDate={new Date(2020, 0, 1)}
              toDate={addYears(new Date(), 2)}
              onChange={value => {
                if (value) {
                  setDateFrom(toUtcIso(startOfDay(value)));
                  setDateTo(toUtcIso(endOfDay(value)));
                }
              }}
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={FIELD_LABEL_CLASS}>{t('datePickerTo')}</span>
          <div>
            <DatePicker
              date={toDate(dateTo)}
              fromDate={new Date(2020, 0, 1)}
              toDate={addYears(new Date(), 2)}
              onChange={value => {
                if (value) {
                  setDateTo(toUtcIso(endOfDay(value)));
                }
              }}
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={FIELD_LABEL_CLASS}>{t('datePickerRegistrationFrom')}</span>
          <div>
            <DatePicker
              date={toDate(registrationOpen)}
              fromDate={new Date(2020, 0, 1)}
              toDate={addYears(new Date(), 2)}
              onChange={value => {
                if (value) {
                  setRegistrationOpen(toUtcIso(startOfDay(value)));
                }
              }}
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={FIELD_LABEL_CLASS}>{t('datePickerRegistrationTo')}</span>
          <div>
            <DatePicker
              date={toDate(registrationDeadline)}
              fromDate={new Date(2020, 0, 1)}
              toDate={addYears(new Date(), 2)}
              onChange={value => {
                if (value) {
                  setRegistrationDeadline(toUtcIso(endOfDay(value)));
                }
              }}
            />
          </div>
        </div>
      </div>

      <CurInput
        id={'prizeMoney'}
        label={t('inputPrizeMoney')}
        placeholder="2500"
        value={convertCurrencyIntegerToDecimal(prizeMoney, currency)}
        onValueChange={(value, name, values) => {
          if (values?.float || values?.float === 0) {
            handlePrizeMoneyChanged(values.float);
          }
        }}
      />

      <CheckBox
        id={'participantDrinks'}
        label={t('inputParticipantDrinks')}
        value={participantDrinks}
        onChange={() => {
          setParticipantDrinks(!participantDrinks);
        }}
      />

      <CheckBox
        id={'participantSnacks'}
        label={t('inputParticipantSnacks')}
        value={participantSnacks}
        onChange={() => {
          setParticipantSnacks(!participantSnacks);
        }}
      />

      <TextInput
        id={'trailerUrl'}
        label={t('inputTrailerUrl')}
        placeholder="https://www.youtube.com/watch?v=JsPpmzMODQQ"
        value={trailerUrl || ''}
        labelTooltip={t('tooltipTrailerUrl')}
        onChange={e => {
          setTrailerUrl(e.currentTarget.value || null);
        }}
      />

      <TextInput
        id={'livestreamUrl'}
        label={t('inputLivestreamUrl')}
        placeholder="https://www.youtube.com/watch?v=gwiE0fXnByg"
        value={livestreamUrl || ''}
        labelTooltip={t('tooltipLivestreamUrl')}
        onChange={e => {
          setLivestreamUrl(e.currentTarget.value || null);
        }}
      />

      <TextInput
        id={'messengerInvitationUrl'}
        label={t('inputMessengerInvitationUrl')}
        placeholder="https://chat.whatsapp.com/FcFFSq0ybgT4tsk48ZQoxJ"
        value={messengerInvitationUrl || ''}
        labelTooltip={t('tooltipMessengerInvitationUrl')}
        onChange={e => {
          setMessengerInvitationUrl(e.currentTarget.value || null);
        }}
      />

      <TextInput
        id={'donationUrl'}
        label={t('inputDonationUrl')}
        placeholder="https://www.paypal.com/donate"
        value={donationUrl || ''}
        labelTooltip={t('tooltipDonation')}
        onChange={e => {
          setDonationUrl(e.currentTarget.value || null);
        }}
      />

      {eventType != EventType.COMPETITION_ONLINE && (
        <>
          <SectionHeader title={t('sectionLocation')} />

          <TextInput
            id={'venueName'}
            label={t('inputVenueName')}
            placeholder="TSG 1845 Heilbronn"
            value={venueName}
            onChange={e => {
              setVenueName(e.currentTarget.value);
            }}
          />

          <TextInput
            id={'venueStreet'}
            label={t('inputVenueStreet')}
            placeholder="Hofwiesenstraße"
            value={venueStreet}
            onChange={e => {
              setVenueStreet(e.currentTarget.value);
            }}
          />

          <TextInput
            id={'venueHouseNo'}
            label={t('inputVenueHouseNumber')}
            placeholder="40/1"
            value={venueHouseNo}
            onChange={e => {
              setVenueHouseNo(e.currentTarget.value);
            }}
          />

          <TextInput
            id={'venuePostCode'}
            label={t('inputVenuePostCode')}
            placeholder="74081"
            value={venuePostCode}
            onChange={e => {
              setVenuePostCode(e.currentTarget.value);
            }}
          />

          <TextInput
            id={'venueCity'}
            label={t('inputVenueCity')}
            placeholder="Heilbronn"
            value={venueCity}
            onChange={e => {
              setVenueCity(e.currentTarget.value);
            }}
          />

          <FieldRow label={t('cbVenueCountry')}>
            <ComboBox
              menus={menuCountriesWithUnspecified}
              value={venueCountryCode || menuCountriesWithUnspecified[0].value}
              searchEnabled={true}
              onChange={(value: any) => {
                setVenueCountryCode(value);
              }}
            />
          </FieldRow>
        </>
      )}

      <SectionHeader title={t('sectionPayment')} />

      <FieldRow id="paymentCurrency" label={t('cbPaymentCurrency')} tooltip={t('tooltipPaymentCurrency')}>
        <ComboBox
          menus={menuCurrencies}
          value={currency}
          onChange={(value: any) => {
            handleCurrencyChanged(value);
          }}
        />
      </FieldRow>

      <CurInput
        id={'participationFee'}
        label={t('inputPaticipantFee')}
        placeholder="25,00"
        value={convertCurrencyIntegerToDecimal(participationFee, currency)}
        onValueChange={(value, name, values) => {
          if (values?.float || values?.float === 0) {
            handleParticipationFeeChanged(values.float);
          }
        }}
      />

      {participationFee > 0 && (
        <>
          {event?.type !== EventType.COMPETITION_ONLINE && paymentMethodStripeEnabled && (
            <CheckBox
              id={'enableVisitorRegistration'}
              label={t('chbEnableVisitorRegistration')}
              value={enableVisitorRegistration}
              onChange={() => {
                const next = !enableVisitorRegistration;
                setEnableVisitorRegistration(next);
                if (!next) {
                  setVisitorFee(0);
                }
              }}
            />
          )}

          {enableVisitorRegistration && paymentMethodStripeEnabled && (
            <CurInput
              id={'visitorFee'}
              label={t('inputVisitorFee')}
              placeholder="10,00"
              value={convertCurrencyIntegerToDecimal(visitorFee, currency)}
              onValueChange={(value, name, values) => {
                if (values?.float || values?.float === 0) {
                  handleVisitorFeeChanged(values.float);
                }
              }}
            />
          )}

          <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border/70 bg-muted/20 p-3 sm:p-4">
            <p className="min-w-0 text-sm font-semibold leading-tight text-foreground">{t('lblProfessionalMethods')}</p>

            {!eventAdmin?.stripeAccountId && (
              <FieldRow label={t('textCreateStripeAccount')}>
                <Button asChild variant="action" className={cn(ctaActionButtonClassName, 'w-full sm:w-auto sm:justify-self-end')}>
                  <Link href={`${routeAccount}/?tab=account`} target="_blank">
                    {t(`btnCreateStripeAccount`)}
                  </Link>
                </Button>
              </FieldRow>
            )}

            <CheckBox
              id={'paymentMethodStripeEnabled'}
              label={t('chbStripeAccept')}
              labelTooltip={t('tooltipStripeAccept')}
              value={paymentMethodStripeEnabled}
              disabled={!eventAdmin?.stripeAccountId}
              onChange={() => {
                setPaymentMethodStripeEnabled(!paymentMethodStripeEnabled);

                if (!paymentMethodStripeEnabled === true) {
                  setPaymentMethodCashEnabled(false);
                  setPaymentMethodSepaEnabled(false);
                } else {
                  disableStripe();
                }
              }}
            />

            {paymentMethodStripeEnabled && (
              <div className="ms-1 flex min-w-0 flex-col gap-3 border-l-2 border-border/70 pl-3">
                <CheckBox
                  id={'paymentMethodStripeCoverProviderFeeEnabled'}
                  label={t('chbStripeCoverProviderFee')}
                  labelTooltip={t('tooltipStripeCoverProviderFee')}
                  value={paymentMethodStripeCoverProviderFee}
                  onChange={() => {
                    setPaymentMethodStripeCoverProviderFee(!paymentMethodStripeCoverProviderFee);
                  }}
                />
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border/70 bg-muted/20 p-3 sm:p-4">
            <p className="min-w-0 text-sm font-semibold leading-tight text-foreground">{t('lblFreeMethods')}</p>

            <CheckBox
              id={'paymentMethodCashEnabled'}
              label={t('chbCashAccept')}
              labelTooltip={t('tooltipCashAccept')}
              value={paymentMethodCashEnabled}
              onChange={() => {
                setPaymentMethodCashEnabled(!paymentMethodCashEnabled);

                if (!paymentMethodCashEnabled === true) {
                  disableStripe();
                }
              }}
            />

            <CheckBox
              id={'paymentMethodSepaEnabled'}
              label={t('chbBankSepaAccept')}
              labelTooltip={t('tooltipBankSepaAccept')}
              value={paymentMethodSepaEnabled}
              onChange={() => {
                setPaymentMethodSepaEnabled(!paymentMethodSepaEnabled);

                if (!paymentMethodSepaEnabled === true) {
                  disableStripe();
                }
              }}
            />

            {paymentMethodSepaEnabled && (
              <div className="ms-1 flex min-w-0 flex-col gap-3 border-l-2 border-border/70 pl-3">
                <TextInput
                  id={'paymentMethodSepaBank'}
                  label={t('inputBankSepaBank')}
                  placeholder="DKB"
                  value={paymentMethodSepaBank}
                  onChange={e => {
                    setPaymentMethodSepaBank(e.currentTarget.value);
                  }}
                />

                <TextInput
                  id={'paymentMethodSepaRecipient'}
                  label={t('inputBankSepaRecipeint')}
                  placeholder="DFFB e.V."
                  value={paymentMethodSepaRecipient}
                  onChange={e => {
                    setPaymentMethodSepaRecipient(e.currentTarget.value);
                  }}
                />

                <TextInput
                  id={'paymentMethodSepaIban'}
                  label={t('inputBankSepaIban')}
                  placeholder="DE01 2345 0000 6789 8765 43"
                  value={paymentMethodSepaIban}
                  onChange={e => {
                    setPaymentMethodSepaIban(e.currentTarget.value);
                  }}
                />

                <TextInput
                  id={'paymentMethodSepaReference'}
                  label={t('inputBankSepaReference')}
                  placeholder="superball-2023"
                  value={paymentMethodSepaReference}
                  onChange={e => {
                    setPaymentMethodSepaReference(e.currentTarget.value);
                  }}
                />
              </div>
            )}
          </div>
        </>
      )}

      {/* only allow event admin to edit maintainers */}
      {(editorMode === EditorMode.CREATE || isEventAdmin(event, session)) && (
        <>
          <SectionHeader title={t('sectionMaintainers')} />
          <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border/70 bg-muted/20 p-3 sm:p-4">
            {maintainers.length > 0 ? (
              <ul className="flex min-w-0 flex-col gap-2">
                {maintainers.map((maintainer, index) => {
                  const user = users.find(u => u.username === maintainer.username);
                  if (!user) return null;

                  return (
                    <li key={`maintainer-${maintainer.username}-${index}`} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                      <div className="min-w-0">
                        <UserCard user={user} showUserCountryFlag={showUserCountryFlag} />
                      </div>
                      <ActionButton
                        action={Action.DELETE}
                        onClick={() => {
                          handleDeleteMaintainerClicked(maintainer);
                        }}
                      />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="min-w-0 text-sm text-muted-foreground">{t('cbMaintainers')}</p>
            )}

            <div
              className={cn(
                'grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center',
                maintainers.length > 0 && 'border-t border-border/60 pt-3',
              )}
            >
              <div className="min-w-0">
                <ComboBox
                  menus={users
                    .filter(user => !maintainers.some(m => m.username === user.username))
                    .map(user => {
                      const displayName = user.lastName ? `${user.firstName} ${user.lastName} (${user.username})` : `${user.firstName} (${user.username})`;
                      return { text: displayName, value: user.username };
                    })}
                  value={maintainerToAddUsername || ''}
                  searchEnabled={true}
                  onChange={(value: string) => {
                    setMaintainerToAddUsername(value);
                  }}
                />
              </div>
              <div className="justify-self-end">
                <ActionButton
                  action={Action.ADD}
                  onClick={() => {
                    if (maintainerToAddUsername) {
                      handleAddMaintainerClicked(maintainerToAddUsername);
                    }
                  }}
                />
              </div>
            </div>
          </div>
        </>
      )}

      <SectionHeader title={t('sectionOther')} />

      <CheckBox
        id={'showUserCountryFlag'}
        label={t('chbShowUserCountryFlag')}
        labelTooltip={t('tooltipShowUserCountryFlag')}
        value={showUserCountryFlag}
        onChange={() => {
          setShowUserCountryFlag(!showUserCountryFlag);
        }}
      />

      {(event?.licenseType === LicenseType.PRO || paymentMethodStripeEnabled) && (
        <CheckBox
          id={'registrationCollectPhoneNumber'}
          label={t('chbRegistrationCollectPhoneNumber')}
          value={registrationCollectPhoneNumber}
          disabled={eventAdmin?.verificationState !== UserVerificationState.VERIFIED}
          onChange={() => {
            setRegistrationCollectPhoneNumber(!registrationCollectPhoneNumber);
          }}
        />
      )}

      {!paymentMethodStripeEnabled && (
        <CheckBox
          id={'autoApproveRegistrations'}
          label={t('chbAutoApproveRegistration')}
          value={autoApproveRegistrations}
          onChange={() => {
            setAutoApproveRegistrations(!autoApproveRegistrations);
          }}
        />
      )}

      <CheckBox
        id={'notifyOnRegistration'}
        label={t('chbNotifyOnRegistration')}
        labelTooltip={t('tooltipNotifyOnRegistration')}
        value={notifyOnRegistration}
        onChange={() => {
          setNotifyOnRegistration(!notifyOnRegistration);
        }}
      />
      <CheckBox
        id={'allowComments'}
        label={t('chbAllowCommentsAndQuestions')}
        labelTooltip={t('tooltipAllowComments')}
        value={allowComments}
        onChange={() => {
          setAllowComments(!allowComments);
        }}
      />
      {allowComments && (
        <CheckBox
          id={'notifyOnComment'}
          label={t('chbNotifyOnComment')}
          labelTooltip={t('tooltipNotifyOnComment')}
          value={notifyOnComment}
          onChange={() => {
            setNotifyOnComment(!notifyOnComment);
          }}
        />
      )}

      {/* TODO: for now only wffa is eligible to activate */}
      {/* commented because it's only available for superball atm. activate manually. */}
      {/* {paymentMethodStripeEnabled && event?.admin === 'wffa' && (
        <CheckBox
          id={'visaInvitationRequestsEnabled'}
          label={t('chbVisaInvitationRequestsEnabled')}
          value={visaInvitationRequestsEnabled}
          onChange={() => {
            setVisaInvitationRequestsEnabled(!visaInvitationRequestsEnabled);
          }}
        />
      )} */}

      <TextInputLarge
        id={'waiver'}
        label={t('inputWaiver')}
        placeholder={t('placeholderWaiver')}
        value={waiver}
        resizable={true}
        onChange={e => {
          setWaiver(e.currentTarget.value);
        }}
      />
    </div>
  );
};

export default EventEditor;
