import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { useI18n } from '@/i18n/context';
import type { QuestionStatus } from '@/types/api';
import { statusLabel } from './schema';

const tone: Record<QuestionStatus, BadgeTone> = {
  Pending: 'warning',
  InProgress: 'brand',
  Resolved: 'success',
};

export function QuestionStatusBadge({ status }: { status: QuestionStatus }) {
  const { t } = useI18n();
  return <Badge tone={tone[status]}>{t(statusLabel[status])}</Badge>;
}
