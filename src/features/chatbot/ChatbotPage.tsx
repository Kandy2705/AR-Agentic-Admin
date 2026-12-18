import { Bot, Coins, Gauge, MessagesSquare, RefreshCw, Timer } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { BarList, LineChart } from '@/components/charts/Charts';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { DetailList } from '@/components/ui/DetailList';
import { Notice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState, QueryView } from '@/components/ui/states';
import { useI18n } from '@/i18n/context';
import { cn } from '@/lib/cn';
import { CHATBOT_OUTCOMES, type ChatbotDay, type ChatbotStats } from '@/types/api';
import { shortDay } from '@/features/statistics/api';
import { asNumber, seconds, useChatbotStatus } from './api';

/** "Theo dõi trợ lý": whether the assistant works, how much of the free Groq quota is left, how it is used. */
export default function ChatbotPage() {
  const { t } = useI18n();
  const status = useChatbotStatus();

  return (
    <>
      <PageHeader
        title={t('Assistant monitor')}
        description={t('Status, free-plan quota and usage of the AI assistant.')}
        actions={
          <Button
            icon={<RefreshCw />}
            loading={status.isFetching}
            onClick={() => void status.refetch()}
          >
            {t('Refresh')}
          </Button>
        }
      />
      <QueryView query={status}>
        {(data) =>
          data.stats ? (
            <ChatbotView stats={data.stats} />
          ) : (
            <Card>
              <CardBody>
                <Notice tone="danger">
                  {data.configured
                    ? t('The assistant service cannot be reached.')
                    : t('The Backend has no address or key for the assistant service.')}
                  {data.error && <span className="mt-1 block text-xs">{data.error}</span>}
                </Notice>
              </CardBody>
            </Card>
          )
        }
      </QueryView>
    </>
  );
}

/** A labelled share bar: `used` of `limit`, tinted by how much is left. */
function QuotaBar({
  remaining,
  limit,
  label,
}: {
  remaining: number;
  limit: number;
  label: string;
}) {
  const left = limit > 0 ? Math.max(0, Math.min(1, remaining / limit)) : 0;
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={remaining}
      className="mt-2 block h-2 overflow-hidden rounded-full bg-slate-100"
    >
      <span
        className={cn(
          'block h-full rounded-full',
          left > 0.3 ? 'bg-emerald-500' : left > 0.1 ? 'bg-amber-500' : 'bg-rose-500',
        )}
        style={{ width: `${left * 100}%` }}
      />
    </span>
  );
}

function ServiceState({
  keySet,
  lastOk,
  lastError,
}: {
  keySet: boolean;
  lastOk: string | null;
  lastError: string | null;
}) {
  const { t } = useI18n();
  // The newest of last_ok / last_error decides the state; both are ISO times in UTC.
  const errorAt = lastError?.match(/\d{4}-\d\d-\d\dT[\d:]+Z/)?.[0] ?? null;
  const failing = !!errorAt && (!lastOk || errorAt > lastOk);
  if (!keySet) return <Badge tone="warning">{t('No API key')}</Badge>;
  if (failing) return <Badge tone="danger">{t('Last call failed')}</Badge>;
  if (lastOk) return <Badge tone="success">{t('Working')}</Badge>;
  return <Badge>{t('Not called yet')}</Badge>;
}

function ChatbotView({ stats }: { stats: ChatbotStats }) {
  const { t, formatNumber, formatDate } = useI18n();
  const { llm, embedding, answers, latency_ms: latency, config } = stats;
  const limit = llm.rate_limit;
  const requestsLeft = asNumber(limit?.requests_remaining);
  const requestsLimit = asNumber(limit?.requests_limit);
  const tokensLeft = asNumber(limit?.tokens_remaining);
  const tokensLimit = asNumber(limit?.tokens_limit);
  const today = stats.daily.at(-1);
  const sec = (ms: number | null) => {
    const s = seconds(ms);
    return s == null ? '—' : `${formatNumber(s)} s`;
  };

  const outcomeLabels = {
    model: t('Language model (Groq)'),
    bm25: t('BM25 match (fallback)'),
    guide: t('Guide text (no data found)'),
    navigation: t('Directions (button in the app)'),
    error: t('Service error'),
  } as const;

  const dayColumns: Column<ChatbotDay>[] = [
    { header: t('Date'), cell: (d) => shortDay(d.date) },
    { header: t('Questions'), className: 'text-right', cell: (d) => formatNumber(d.questions) },
    { header: t('By the model'), className: 'text-right', cell: (d) => formatNumber(d.model) },
    { header: t('By BM25'), className: 'text-right', cell: (d) => formatNumber(d.bm25) },
    { header: t('Guide text'), className: 'text-right', cell: (d) => formatNumber(d.guide) },
    // A service started before directions were added sends no such count.
    {
      header: t('Directions'),
      className: 'text-right',
      cell: (d) => formatNumber(d.navigation ?? 0),
    },
    { header: t('Groq tokens'), className: 'text-right', cell: (d) => formatNumber(d.llm_tokens) },
    {
      header: t('Jina tokens'),
      className: 'text-right',
      cell: (d) => formatNumber(d.embedding_tokens),
    },
  ];

  return (
    <>
      <Notice className="mb-4">
        {t(
          'Counted since the assistant service started at {time}; the counts restart from 0 when it restarts. The Groq quota comes from Groq’s latest reply. Questions and answers are not part of these numbers.',
          {
            time: formatDate(stats.started_at),
          },
        )}{' '}
        <Link to="/chats" className="font-medium underline">
          {t('Chat histories')}
        </Link>
      </Notice>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label={t('Groq requests left today')}
          value={
            requestsLeft == null
              ? '—'
              : requestsLimit == null
                ? formatNumber(requestsLeft)
                : `${formatNumber(requestsLeft)} / ${formatNumber(requestsLimit)}`
          }
          hint={
            <>
              {limit
                ? t('Resets in {time}', { time: limit.requests_reset ?? '—' })
                : t('Groq has not been called since the service started.')}
              {requestsLeft != null && requestsLimit != null && (
                <QuotaBar
                  remaining={requestsLeft}
                  limit={requestsLimit}
                  label={t('Groq requests left today')}
                />
              )}
            </>
          }
          icon={Gauge}
          tone="emerald"
        />
        <StatCard
          label={t('Groq tokens left this minute')}
          value={
            tokensLeft == null
              ? '—'
              : tokensLimit == null
                ? formatNumber(tokensLeft)
                : `${formatNumber(tokensLeft)} / ${formatNumber(tokensLimit)}`
          }
          hint={
            <>
              {limit ? t('Resets in {time}', { time: limit.tokens_reset ?? '—' }) : '—'}
              {tokensLeft != null && tokensLimit != null && (
                <QuotaBar
                  remaining={tokensLeft}
                  limit={tokensLimit}
                  label={t('Groq tokens left this minute')}
                />
              )}
            </>
          }
          icon={Coins}
          tone="amber"
        />
        <StatCard
          label={t('Questions answered')}
          value={formatNumber(answers.questions)}
          hint={t('{count} today', { count: formatNumber(today?.questions ?? 0) })}
          icon={MessagesSquare}
          tone="brand"
        />
        <StatCard
          label={t('Reply time (average)')}
          value={sec(latency.avg)}
          hint={t('95% within {p95}, slowest {max}', {
            p95: sec(latency.p95),
            max: sec(latency.max),
          })}
          icon={Timer}
          tone="sky"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={t('Connected services')}
            description={t('API keys are set in Azure and never shown here.')}
          />
          <CardBody className="space-y-5">
            <ServiceBlock
              name={`Groq · ${config.llm_model}`}
              state={
                <ServiceState
                  keySet={llm.key_set}
                  lastOk={llm.last_ok}
                  lastError={llm.last_error}
                />
              }
              items={[
                [t('Calls'), formatNumber(llm.calls)],
                [t('Failed calls'), formatNumber(llm.failures)],
                [
                  t('Tokens in / out'),
                  `${formatNumber(llm.prompt_tokens)} / ${formatNumber(llm.completion_tokens)}`,
                ],
                [t('Last success'), llm.last_ok ? formatDate(llm.last_ok) : '—'],
                [t('Last error'), llm.last_error ?? '—'],
              ]}
            />
            <ServiceBlock
              name={`Jina · ${config.embedding_model}`}
              state={
                <ServiceState
                  keySet={embedding.key_set}
                  lastOk={embedding.last_ok}
                  lastError={embedding.last_error}
                />
              }
              items={[
                [t('Calls'), formatNumber(embedding.calls)],
                [t('Tokens'), formatNumber(embedding.tokens)],
                [
                  t('Items with a vector'),
                  `${formatNumber(embedding.cached)} / ${formatNumber(config.items)}`,
                ],
                [t('Last success'), embedding.last_ok ? formatDate(embedding.last_ok) : '—'],
                [t('Last error'), embedding.last_error ?? '—'],
              ]}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={t('Who wrote the replies')}
            description={t(
              'The model answers from the retrieved data; BM25 answers when the model is unavailable.',
            )}
          />
          <CardBody>
            {answers.questions === 0 ? (
              <EmptyState
                title="No questions yet"
                description="Nobody has asked the assistant since it started."
              />
            ) : (
              <BarList
                title={t('Who wrote the replies')}
                valueLabel={t('Replies')}
                items={CHATBOT_OUTCOMES.map((key) => ({
                  label: outcomeLabels[key],
                  value: answers[key] ?? 0,
                }))}
              />
            )}
          </CardBody>
        </Card>
      </div>

      {stats.daily.length > 0 && (
        <Card className="mt-6">
          <CardHeader
            title={t('Questions by day')}
            description={t('Since the service started (UTC+7).')}
          />
          <CardBody>
            {stats.daily.length > 1 && (
              <LineChart
                title={t('Questions by day')}
                labels={stats.daily.map((d) => shortDay(d.date))}
                series={[
                  { name: t('Questions'), values: stats.daily.map((d) => d.questions) },
                  { name: t('By the model'), values: stats.daily.map((d) => d.model) },
                ]}
              />
            )}
          </CardBody>
          <DataTable
            caption={t('Questions by day')}
            columns={dayColumns}
            rows={stats.daily}
            rowKey={(d) => d.date}
          />
        </Card>
      )}

      <Card className="mt-6">
        <CardHeader
          title={t('Retrieval settings')}
          description={t('Changed in the Azure configuration of the assistant service.')}
        />
        <CardBody>
          <DetailList
            items={[
              [t('Context items (TOP_K)'), formatNumber(config.top_k)],
              [t('Minimum similarity'), formatNumber(config.min_similarity)],
              [t('RRF constant k'), formatNumber(config.rrf_k)],
              [
                t('Model / embedding timeout'),
                `${formatNumber(config.llm_timeout)} s / ${formatNumber(config.embedding_timeout)} s`,
              ],
              [t('Data reloaded every'), `${formatNumber(config.cache_seconds)} s`],
              [
                t('Best similarities of the latest question'),
                embedding.last_top_similarity?.length
                  ? embedding.last_top_similarity.map((v) => formatNumber(v)).join(' · ')
                  : '—',
              ],
            ]}
          />
        </CardBody>
      </Card>
    </>
  );
}

function ServiceBlock({
  name,
  state,
  items,
}: {
  name: string;
  state: ReactNode;
  items: [string, ReactNode][];
}) {
  return (
    <section aria-label={name}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Bot className="size-4 text-muted" aria-hidden />
        <h3 className="font-semibold text-ink">{name}</h3>
        {state}
      </div>
      <DetailList items={items} />
    </section>
  );
}
