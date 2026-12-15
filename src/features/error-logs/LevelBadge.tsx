import { Badge, type BadgeTone } from '@/components/ui/Badge';
import type { ErrorLevel } from '@/types/api';

const tones: Record<ErrorLevel, BadgeTone> = {
  Warning: 'warning',
  Error: 'danger',
  Fatal: 'danger',
};

export function LevelBadge({ level }: { level: ErrorLevel }) {
  return <Badge tone={tones[level] ?? 'neutral'}>{level === 'Fatal' ? `⚠ ${level}` : level}</Badge>;
}
