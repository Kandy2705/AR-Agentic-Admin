import { Plus, RefreshCw, UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryView } from '@/components/ui/states';
import { useI18n } from '@/i18n/context';
import type { AreaAssignment } from '@/types/api';
import { AreaList } from './AreaList';
import { useAreaAssignments } from './api';
import { AssignmentDialog } from './AssignmentDialog';

/** "Phân quyền khu vực" (Admin): which campuses/buildings each support employee manages. */
export default function AreaAssignmentsPage() {
  const { t } = useI18n();
  const assignments = useAreaAssignments();
  const [adding, setAdding] = useState(false);
  const groups = useMemo(() => {
    const byUser = new Map<string, AreaAssignment[]>();
    for (const assignment of assignments.data ?? []) {
      byUser.set(assignment.userId, [...(byUser.get(assignment.userId) ?? []), assignment]);
    }
    return [...byUser.values()].sort((a, b) =>
      (a[0].userName ?? a[0].userEmail ?? '').localeCompare(b[0].userName ?? b[0].userEmail ?? ''),
    );
  }, [assignments.data]);

  return (
    <>
      <PageHeader
        title={t('Area permissions')}
        description={t(
          'Support employees may edit only the campuses and buildings assigned to them.',
        )}
        actions={
          <>
            <Button
              icon={<RefreshCw />}
              loading={assignments.isFetching}
              onClick={() => void assignments.refetch()}
            >
              {t('Refresh')}
            </Button>
            <Button variant="primary" icon={<Plus />} onClick={() => setAdding(true)}>
              {t('Assign area')}
            </Button>
          </>
        }
      />
      <QueryView query={assignments}>
        {() =>
          groups.length ? (
            <div className="grid gap-6 lg:grid-cols-2">
              {groups.map((group) => {
                const first = group[0];
                return (
                  <Card key={first.userId}>
                    <CardHeader
                      title={
                        <span className="flex items-center gap-2">
                          <UserRound className="size-4 text-brand-500" aria-hidden />
                          <Link
                            to={`/users/${encodeURIComponent(first.userId)}`}
                            className="hover:text-brand-600"
                          >
                            {first.userName || first.userEmail || first.userId}
                          </Link>
                        </span>
                      }
                      description={`${first.userEmail ?? ''} · ${t('{count} areas', { count: group.length })}`}
                    />
                    <AreaList assignments={group} />
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <EmptyState
                title="No areas assigned"
                description="Assign a campus or building to an Employee account so they can edit it."
              />
            </Card>
          )
        }
      </QueryView>
      {adding && <AssignmentDialog onClose={() => setAdding(false)} />}
    </>
  );
}
