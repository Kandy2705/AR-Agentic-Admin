import type { UseQueryResult } from '@tanstack/react-query';
import { Bug, ClipboardCheck, MessageSquareHeart } from 'lucide-react';
import { StatCard } from '@/components/ui/StatCard';
import { useErrorLogSummary } from '@/features/error-logs/api';
import { useEvents } from '@/features/events/api';
import { useFeedbackSummary } from '@/features/feedback/api';
import { useChangeRequests } from '@/features/reviews/api';
import { useI18n } from '@/i18n/context';

/** Items waiting for an Admin: unresolved errors, new feedback and pending reviews. */
export function AttentionCards() {
  const { t, formatNumber } = useI18n();
  const errors = useErrorLogSummary({});
  const feedback = useFeedbackSummary({});
  const requests = useChangeRequests('Pending');
  const events = useEvents({ status: 'PendingReview' });

  const show = <T,>(query: UseQueryResult<T>, pick: (data: T) => number) =>
    query.isPending ? '…' : query.isError ? '—' : formatNumber(pick(query.data));
  const pending =
    requests.isPending || events.isPending
      ? '…'
      : requests.isError || events.isError
        ? '—'
        : formatNumber((requests.data?.length ?? 0) + (events.data?.length ?? 0));

  return (
    <section aria-label={t('Needs attention')} className="mb-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
      <StatCard
        label={t('Unresolved errors')}
        value={show(errors, (d) => d.unresolved)}
        hint={t('Last 30 days')}
        icon={Bug}
        tone="rose"
        to="/error-logs?resolved=false"
      />
      <StatCard
        label={t('New feedback')}
        value={show(feedback, (d) => d.newCount)}
        hint={
          feedback.data
            ? t('Average rating {rating} / 5', {
                rating: formatNumber(feedback.data.averageRating),
              })
            : t('Last 30 days')
        }
        icon={MessageSquareHeart}
        tone="amber"
        to="/feedback?status=New"
      />
      <StatCard
        label={t('Pending reviews')}
        value={pending}
        hint={t('Building changes and events')}
        icon={ClipboardCheck}
        tone="brand"
        to="/reviews"
      />
    </section>
  );
}
