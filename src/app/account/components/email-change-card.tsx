'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { IconMail } from '@tabler/icons-react';
import { Button, ctaActionButtonClassName } from '@/components/ui/button';
import TextInput from '@/components/common/text-input';
import { EmailChangeError, requestEmailChange } from '@/infrastructure/clients/user.client';
import { cn } from '@/lib/utils';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function EmailChangeCard({ pendingEmail }: { pendingEmail?: string | null }) {
  const t = useTranslations('/account');
  const { data: session } = useSession();

  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState<string | null>(pendingEmail ?? null);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const email = newEmail.trim();
    if (!EMAIL_PATTERN.test(email)) {
      setEmailError(t('emailChangeErrInvalidEmail'));
      return;
    }
    if (!password) {
      toast.error(t('emailChangeErrMissingPassword'));
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    try {
      await requestEmailChange(email, password, session);
      setPending(email.toLowerCase());
      setNewEmail('');
      setPassword('');
      toast.success(t('emailChangeToastRequested'));
    } catch (error: any) {
      if (error instanceof EmailChangeError && error.status === 401) {
        toast.error(t('emailChangeErrWrongPassword'));
      } else if (error instanceof EmailChangeError && error.status === 409) {
        toast.error(t('emailChangeErrNotAvailable'));
      } else if (error instanceof EmailChangeError && error.status === 400) {
        toast.error(t('emailChangeErrInvalidEmail'));
      } else {
        toast.error(t('emailChangeErrGeneric'));
      }
      console.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="flex w-full min-w-0 flex-col gap-4 rounded-3xl border border-border bg-background p-5 shadow-xs sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-strong [&>svg]:h-5 [&>svg]:w-5">
          <IconMail stroke={1.75} aria-hidden />
        </span>
        <div className="min-w-0 pt-0.5">
          <h2 className="text-base font-semibold leading-tight text-foreground">{t('emailChangeSectionTitle')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('emailChangeDescription')}</p>
        </div>
      </div>

      {pending && (
        <p className="rounded-xl bg-brand-soft px-3 py-2 text-sm text-foreground" data-testid="email-change-pending">
          {t('emailChangePending', { email: pending })}
        </p>
      )}

      <div className="flex min-w-0 flex-col gap-4">
        <TextInput
          id="emailChangeNewEmail"
          type="email"
          label={t('emailChangeLblNewEmail')}
          value={newEmail}
          error={emailError}
          onChange={e => {
            setNewEmail(e.currentTarget.value);
            setEmailError(undefined);
          }}
        />
        <TextInput
          id="emailChangePassword"
          type="password"
          label={t('emailChangeLblCurrentPassword')}
          value={password}
          onChange={e => setPassword(e.currentTarget.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') handleSubmit();
          }}
        />
        <Button type="button" variant="action" className={cn(ctaActionButtonClassName, 'w-full sm:w-fit')} disabled={submitting || !newEmail || !password} onClick={handleSubmit}>
          {pending ? t('emailChangeBtnResend') : t('emailChangeBtnSubmit')}
        </Button>
      </div>
    </section>
  );
}
