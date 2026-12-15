import { ArrowLeft, ShieldX } from 'lucide-react';
import { Link } from 'react-router';
import { buttonClasses } from '@/components/ui/button-styles';
import { Card } from '@/components/ui/Card';
import { homePath } from '@/components/layout/navigation';
import { useAuth } from '@/features/auth/auth-context';
import { useI18n } from '@/i18n/context';

/** Shown when a signed-in role opens a page it may not use. */
export function ForbiddenPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  return (
    <Card>
      <div role="alert" className="flex flex-col items-center gap-2 px-5 py-14 text-center">
        <span className="mb-1 inline-flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <ShieldX className="size-6" aria-hidden />
        </span>
        <h2 className="font-semibold text-ink">{t('You do not have access to this page')}</h2>
        <p className="max-w-sm text-[13px] text-muted">
          {t('This page is for administrators only. Ask an administrator if you need access.')}
        </p>
        <Link to={homePath(user?.role)} className={`${buttonClasses('primary')} mt-2`}>
          <ArrowLeft /> {t('Back to home')}
        </Link>
      </div>
    </Card>
  );
}
