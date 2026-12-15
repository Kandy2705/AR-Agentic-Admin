import { RefreshCw, Undo2 } from 'lucide-react';
import { useConfirmedAction } from '@/components/feedback/useConfirmedAction';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/form';
import { Notice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryView } from '@/components/ui/states';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { useI18n } from '@/i18n/context';
import { oneOf } from '@/lib/utils';
import { CHANGE_REQUEST_STATUSES } from '@/types/api';
import { REQUEST_STATUS_LABELS, useCancelChangeRequest, useChangeRequests } from './api';
import { ChangeRequestCard } from './ChangeRequestCard';

/** "Yêu cầu thay đổi": an Employee's own building change requests (cancel while pending). */
export default function ChangeRequestsPage() {
  const { t } = useI18n();
  const filters = useUrlFilters(['status'] as const);
  const status = oneOf(filters.values.status, CHANGE_REQUEST_STATUSES);
  const requests = useChangeRequests(status);
  const cancel = useCancelChangeRequest();
  const runConfirmed = useConfirmedAction();

  return (
    <>
      <PageHeader
        title={t('Change requests')}
        description={t('Building changes you proposed and their review status.')}
        actions={
          <Button
            icon={<RefreshCw />}
            loading={requests.isFetching}
            onClick={() => void requests.refetch()}
          >
            {t('Refresh')}
          </Button>
        }
      />
      <Notice className="mb-4">
        {t(
          'Building edits you save are sent here and apply only after an administrator approves them.',
        )}
      </Notice>
      <label className="mb-4 block w-full sm:w-60">
        <span className="sr-only">{t('Status')}</span>
        <Select value={status} onChange={(event) => filters.update({ status: event.target.value })}>
          <option value="">{t('All statuses')}</option>
          {CHANGE_REQUEST_STATUSES.map((value) => (
            <option key={value} value={value}>
              {t(REQUEST_STATUS_LABELS[value])}
            </option>
          ))}
        </Select>
      </label>
      <QueryView query={requests}>
        {(rows) =>
          rows.length ? (
            <div className="space-y-4">
              {rows.map((request) => (
                <ChangeRequestCard
                  key={request.id}
                  request={request}
                  actions={
                    request.status === 'Pending' && (
                      <Button
                        size="sm"
                        variant="danger-outline"
                        icon={<Undo2 />}
                        onClick={() =>
                          void runConfirmed({
                            title: t('Cancel this request?'),
                            description: t('The administrator will no longer see it.'),
                            confirmLabel: t('Cancel request'),
                            successMessage: 'Request cancelled.',
                            run: () => cancel.mutateAsync(request.id),
                          })
                        }
                      >
                        {t('Cancel request')}
                      </Button>
                    )
                  }
                />
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState
                title="No change requests"
                description="Edit a building in your areas to propose a change."
              />
            </Card>
          )
        }
      </QueryView>
    </>
  );
}
