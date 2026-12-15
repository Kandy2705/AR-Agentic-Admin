import { MapPinned, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState, QueryView } from '@/components/ui/states';
import { useI18n } from '@/i18n/context';
import type { User } from '@/types/api';
import { AreaList } from './AreaList';
import { useAreaAssignments } from './api';
import { AssignmentDialog } from './AssignmentDialog';

/** Areas of an Employee, shown on the user detail page (Admin). */
export function UserAreasCard({ user }: { user: User & { id: string } }) {
  const { t } = useI18n();
  const assignments = useAreaAssignments(user.id);
  const [adding, setAdding] = useState(false);
  return (
    <Card className="mt-6">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <MapPinned className="size-5 text-brand-500" aria-hidden />
            {t('Assigned areas')}
          </span>
        }
        description={t('Campuses and buildings this employee may edit.')}
        actions={
          <Button
            variant="primary"
            icon={<Plus />}
            disabled={!user.isActive}
            title={user.isActive ? undefined : t('Only active accounts can be assigned areas.')}
            onClick={() => setAdding(true)}
          >
            {t('Assign area')}
          </Button>
        }
      />
      <QueryView query={assignments}>
        {(rows) =>
          rows.length ? (
            <AreaList assignments={rows} />
          ) : (
            <EmptyState
              title="No areas assigned"
              description="This employee can view buildings but cannot edit any of them."
            />
          )
        }
      </QueryView>
      {adding && (
        <AssignmentDialog
          userId={user.id}
          userLabel={`${user.name || '—'} · ${user.email || user.id}`}
          onClose={() => setAdding(false)}
        />
      )}
    </Card>
  );
}
