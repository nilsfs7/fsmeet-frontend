import ActionButton from '../../../../components/common/action-button';
import { isArchivedEventState } from '../../../../functions/event-state';
import { Action } from '../../../../domain/enums/action';
import { routeEvents } from '../../../../domain/constants/routes';
import { EventType } from '../../../../domain/enums/event-type';
import { ActionButtonStateAction } from './action-button-state-action';
import { Event } from '@/domain/types/event';
import { Competition } from '@/domain/types/competition';
import { getTranslations } from 'next-intl/server';
import { LicenseType } from '@/domain/enums/license-type';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import Label from '@/components/label';
import { isCompetition } from '@/functions/is-competition';
import { EventChatsActionButton } from './event-chats-action-button';
import { ReadEventChatResponseDto } from '@/infrastructure/clients/dtos/event-chat/read-event-chat.response.dto';

interface IAttachmentCardProps {
  event: Event;
  competitions: Competition[];
  /** Event host / maintainers only (the platform admin cannot read event chats). */
  showChats?: boolean;
  /** Event chat feature toggle (`EVENT_CHAT_ENABLED`). When off, the chats button is shown greyed out and does not navigate. */
  eventChatEnabled?: boolean;
  /** Chats of this event for the current user (used for the unread badge, kept up to date by polling). */
  eventChats?: ReadEventChatResponseDto[];
}

const AdminPanel = async ({ event, competitions, showChats = false, eventChatEnabled = false, eventChats = [] }: IAttachmentCardProps) => {
  const t = await getTranslations('/events/eventid');
  const tChat = await getTranslations('global/components/event-chat');

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-brand/40 bg-brand-soft/50 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 dark:bg-brand/10">
      <div
        className={cn(
          'flex min-w-0 flex-1 gap-2',
          'flex-row flex-wrap items-center'
        )}
      >
        <div className="flex shrink-0 items-center text-sm font-semibold text-brand-strong">{t('adminPanelTitle')}</div>
        {!isArchivedEventState(event.state) &&
          (event.licenseType === LicenseType.PRO ? (
            <Label text={'Pro'} />
          ) : (
            <Button variant="action" size="sm" className="h-8 shrink-0 px-3 text-xs sm:text-sm" asChild>
              <Link href={`${routeEvents}/${event.id}/pro`} title={t('adminPanelBtnUpgradeProToolTip')}>
                {t('adminPanelBtnUpgradePro')}
              </Link>
            </Button>
          ))}
      </div>
      <div className="flex flex-wrap gap-1.5 sm:justify-end">
        {/* row 1 */}
        <div className="contents">
          {!isArchivedEventState(event.state) && (
            <>
              <ActionButton href={`${routeEvents}/${event.id}/edit`} action={Action.EDIT} tooltip={t('adminPanelBtnEditEventToolTip')} />

              <ActionButton href={`${routeEvents}/${event.id}/attendees`} action={Action.MANAGE_USERS} tooltip={t('adminPanelBtnManageAttendeesToolTip')} />

              {showChats &&
                (eventChatEnabled ? (
                  <EventChatsActionButton eventId={event.id ?? ""} href={`${routeEvents}/${event.id}/chats`} tooltip={t('adminPanelBtnChatsToolTip')} initialChats={eventChats} />
                ) : (
                  <ActionButton disabled action={Action.CHAT} tooltip={tChat('tooltipDisabled')} />
                ))}

              {(isCompetition(event.type)) && (
                <ActionButton href={`${routeEvents}/${event.id}/comps`} action={Action.MANAGE_COMPETITIONS} tooltip={t('adminPanelBtnManageCompetitionsToolTip')} />
              )}
            </>
          )}

          <ActionButtonStateAction event={event} competitions={competitions} />
        </div>

        {/* row 2 */}
        <div className="contents">
          {!isArchivedEventState(event.state) && (
            <>
              {/* todo: restrict im backend falls trotzdem accommodations eingestellt werden */}
              {event.paymentMethodStripe.enabled && event.type !== EventType.COMPETITION_ONLINE && (
                <ActionButton href={`${routeEvents}/${event.id}/accommodations`} action={Action.MANAGE_ACCOMMODATIONS} tooltip={t('adminPanelBtnManageAccommodationsToolTip')} />
              )}

              {/* todo: restrict im backend falls trotzdem offerings eingestellt werden */}
              {event.paymentMethodStripe.enabled && <ActionButton href={`${routeEvents}/${event.id}/offerings`} action={Action.MANAGE_OFFERINGS} tooltip={t('adminPanelBtnManageOfferingsToolTip')} />}

              <ActionButton href={`${routeEvents}/${event.id}/sponsors`} action={Action.MANAGE_SPONSORS} tooltip={t('adminPanelBtnManageSponsorsToolTip')} />

              <ActionButton href={`${routeEvents}/${event.id}/attachments`} action={Action.MANAGE_ATTACHMENTS} tooltip={t('adminPanelBtnManageAttachmentsToolTip')} />

              <ActionButton href={`${routeEvents}/${event.id}/stats`} action={Action.STATISTICS} tooltip={t('adminPanelBtnViewStatisticsToolTip')} />
            </>
          )}
        </div>

        {/* row 3 */}
        <div className="contents">
          {/* feedback is submitted after the event ended, so it stays reachable for archived events */}
          <ActionButton href={`${routeEvents}/${event.id}/feedback/list`} action={Action.VIEW_FEEDBACK} tooltip={t('adminPanelBtnViewFeedbackToolTip')} />

          {!isArchivedEventState(event.state) && (
            <>
              <ActionButton
                href={event.licenseType === LicenseType.PRO ? `${routeEvents}/${event.id}/arena-screen` : undefined}
                disabled={event.licenseType !== LicenseType.PRO}
                action={Action.MANAGE_ARENA_SCREEN}
                tooltip={t('adminPanelBtnManageArenaScreenToolTip')}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
