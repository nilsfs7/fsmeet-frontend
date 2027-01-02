import { Button, ctaActionButtonClassName } from '@/components/ui/button';
import Link from 'next/link';
import { IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react';
import { routeAccount, routeHome, routeLogin } from '@/domain/constants/routes';
import { confirmEmailChange, EmailChangeError } from '@/infrastructure/clients/user.client';
import { getTranslations } from 'next-intl/server';
import { AuthCard } from '@/components/auth/auth-card';
import { cn } from '@/lib/utils';

export default async function EmailChangeConfirmation(props: { searchParams: Promise<{ requestToken?: string }> }) {
  const t = await getTranslations('/email/change/confirm');
  const searchParams = await props.searchParams;

  let success = false;
  let failureText = t('failureText');

  if (!searchParams.requestToken) {
    failureText = t('failureMissingToken');
  } else {
    try {
      await confirmEmailChange(searchParams.requestToken);
      success = true;
    } catch (error: any) {
      if (error instanceof EmailChangeError && error.status === 409) {
        failureText = t('failureNotAvailable');
      } else if (error instanceof EmailChangeError && error.status === 404) {
        failureText = t('failureText');
      } else {
        failureText = t('failureGeneric');
      }
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 sm:px-6 md:px-8">
      {success ? (
        <AuthCard icon={<IconCircleCheck stroke={1.75} aria-hidden />} title={t('successTitle')} description={t('successText')}>
          <Button asChild variant="action" className={cn(ctaActionButtonClassName, 'h-11 w-full min-w-0')}>
            <Link href={routeAccount}>{t('btnGoToAccount')}</Link>
          </Button>
        </AuthCard>
      ) : (
        <AuthCard
          tone="danger"
          icon={<IconAlertTriangle stroke={1.75} aria-hidden />}
          title={t('failureTitle')}
          description={failureText}
          footer={
            <Link href={routeHome} className="font-medium text-foreground/90 underline-offset-2 hover:underline">
              {t('btnBackHome')}
            </Link>
          }
        >
          <Button asChild variant="action" className={cn(ctaActionButtonClassName, 'h-11 w-full min-w-0')}>
            <Link href={routeLogin}>{t('btnGoToLogin')}</Link>
          </Button>
        </AuthCard>
      )}
    </div>
  );
}
