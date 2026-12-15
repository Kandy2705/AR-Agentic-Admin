import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { homePath } from '@/components/layout/navigation';
import { buttonClasses } from '@/components/ui/button-styles';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/states';
import { useAuth } from '@/features/auth/auth-context';
import { useI18n } from '@/i18n/context';

export function NotFoundPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  return (
    <Card>
      <EmptyState
        title="Page not found"
        description="The page you requested does not exist."
        action={
          <Link to={homePath(user?.role)} className={buttonClasses('primary')}>
            <ArrowLeft /> {t('Back to home')}
          </Link>
        }
      />
    </Card>
  );
}
