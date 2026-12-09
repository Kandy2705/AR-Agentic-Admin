import { Download, FolderTree, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useConfirmedAction } from '@/components/feedback/useConfirmedAction';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Checkbox } from '@/components/ui/form';
import { IconButton } from '@/components/ui/IconButton';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { SearchBox } from '@/components/ui/SearchBox';
import { QueryView } from '@/components/ui/states';
import { useLocalTable } from '@/hooks/useLocalTable';
import { useI18n } from '@/i18n/context';
import { datedFilename, downloadCsv } from '@/lib/csv';
import { idOf } from '@/lib/utils';
import type { Category } from '@/types/api';
import { useCategories, useDeleteCategories, useQuestions } from './api';
import { CategoryDialog } from './dialogs';

const searchFields = (category: Category) => [category.name, category.description];

/** Display order first, then name (the server sorts the same way; older servers do not). */
const byDisplayOrder = (a: Category, b: Category) =>
  (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || (a.name ?? '').localeCompare(b.name ?? '');

export default function CategoriesPage() {
  const { t, formatNumber } = useI18n();
  const categories = useCategories();
  const questions = useQuestions('');
  const sorted = useMemo(
    () => (categories.data ? [...categories.data].sort(byDisplayOrder) : undefined),
    [categories.data],
  );
  const table = useLocalTable(sorted, searchFields);
  const remove = useDeleteCategories();
  const runConfirmed = useConfirmedAction();
  const [editing, setEditing] = useState<{ category?: Category } | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const nextOrder = Math.max(0, ...(categories.data ?? []).map((c) => c.displayOrder ?? 0)) + 1;

  /** Ids that no longer exist (deleted elsewhere) drop out of the selection. */
  const selectedRows = (categories.data ?? []).filter((c) => c.id && selected.has(c.id));
  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  /** Usage count per category (Activity diagram 4.8: check constraints before deleting). */
  const usage = useMemo(() => {
    const counts = new Map<string, number>();
    for (const question of questions.data ?? []) {
      if (question.categoryId)
        counts.set(question.categoryId, (counts.get(question.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [questions.data]);

  /**
   * Activity diagram "Quản lý danh mục": pick one or more categories → "Xóa danh mục" →
   * the server checks that no question uses them (409 otherwise) → "Xóa thành công".
   */
  const confirmDelete = (rows: Category[]) => {
    const inUse = rows.reduce((sum, c) => sum + (usage.get(idOf(c)) ?? 0), 0);
    void runConfirmed({
      title: t(rows.length > 1 ? 'Delete {count} categories?' : 'Delete category?', {
        count: rows.length,
      }),
      description: `${rows.map((c) => c.name ?? '').join(', ')}. ${
        inUse
          ? t('{count} questions use the selected categories, so the server will refuse.', {
              count: inUse,
            })
          : t('This action cannot be undone.')
      }`,
      confirmLabel: t('Delete categories'),
      successMessage: 'Delete successful.',
      run: () => remove.mutateAsync(rows.map(idOf)),
      onDone: () => setSelected(new Set()),
    });
  };

  const columns: Column<Category>[] = [
    {
      header: t('Select'),
      className: 'w-px',
      cell: (c) =>
        c.id && (
          <Checkbox
            label={<span className="sr-only">{t('Select {name}', { name: c.name ?? c.id })}</span>}
            checked={selected.has(c.id)}
            onChange={() => toggle(idOf(c))}
          />
        ),
    },
    {
      header: t('Order'),
      className: 'w-px text-center whitespace-nowrap',
      cell: (c) => <span className="tabular-nums">{formatNumber(c.displayOrder ?? 0)}</span>,
    },
    {
      header: t('Name'),
      cell: (c) => (
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <FolderTree className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <strong className="block font-medium">{c.name || '—'}</strong>
            {c.description && (
              <span className="line-clamp-2 text-xs text-muted">{c.description}</span>
            )}
          </div>
        </div>
      ),
    },
    {
      header: t('Status'),
      cell: (c) =>
        c.isActive === false ? (
          <Badge>{t('Not in use')}</Badge>
        ) : (
          <Badge tone="success">{t('In use')}</Badge>
        ),
    },
    {
      header: t('Questions'),
      cell: (c) =>
        c.id ? (
          <Link
            to={`/questions?category=${encodeURIComponent(c.id)}`}
            className="font-medium text-brand-600 tabular-nums hover:underline"
          >
            {questions.data ? formatNumber(usage.get(c.id) ?? 0) : '…'}
          </Link>
        ) : (
          '—'
        ),
    },
    {
      header: t('Actions'),
      className: 'w-px text-right',
      cell: (c) =>
        c.id && (
          <div className="flex justify-end gap-1">
            <IconButton
              label={t('Edit category')}
              icon={<Pencil />}
              onClick={() => setEditing({ category: c })}
            />
            <IconButton
              label={t('Delete')}
              icon={<Trash2 />}
              tone="danger"
              onClick={() => confirmDelete([c])}
            />
          </div>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('Categories')}
        description={t('Organize the topics used for student support.')}
        actions={
          <>
            <Button
              icon={<Download />}
              disabled={!table.filtered.length}
              onClick={() =>
                downloadCsv(datedFilename('categories'), table.filtered, [
                  { header: 'ID', value: (c) => c.id },
                  { header: t('Display order'), value: (c) => c.displayOrder ?? 0 },
                  { header: t('Name'), value: (c) => c.name },
                  { header: t('Description'), value: (c) => c.description },
                  {
                    header: t('Status'),
                    value: (c) => (c.isActive === false ? t('Not in use') : t('In use')),
                  },
                  { header: t('Questions'), value: (c) => (c.id ? (usage.get(c.id) ?? 0) : 0) },
                ])
              }
            >
              {t('Export CSV')}
            </Button>
            <Button
              icon={<RefreshCw />}
              loading={categories.isFetching}
              onClick={() => void categories.refetch()}
            >
              {t('Refresh')}
            </Button>
            <Button variant="primary" icon={<Plus />} onClick={() => setEditing({})}>
              {t('Add category')}
            </Button>
          </>
        }
      />
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-5">
          <div className="min-w-60 flex-1">
            <SearchBox value={table.search} onChange={table.setSearch} />
          </div>
          {selectedRows.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted">
                {t('{count} selected', { count: selectedRows.length })}
              </span>
              <Button icon={<X />} onClick={() => setSelected(new Set())}>
                {t('Clear selection')}
              </Button>
              <Button
                variant="danger-outline"
                icon={<Trash2 />}
                onClick={() => confirmDelete(selectedRows)}
              >
                {t('Delete categories')}
              </Button>
            </div>
          )}
        </div>
        <QueryView query={categories}>
          {() => (
            <>
              <DataTable
                caption={t('Categories')}
                columns={columns}
                rows={table.page.items}
                rowKey={(c, i) => c.id ?? `row-${i}`}
              />
              <Pagination
                page={table.page.page}
                totalPages={table.page.totalPages}
                totalItems={table.page.totalItems}
                onPageChange={table.setPage}
              />
            </>
          )}
        </QueryView>
      </Card>
      {editing && (
        <CategoryDialog
          category={editing.category}
          nextOrder={nextOrder}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
