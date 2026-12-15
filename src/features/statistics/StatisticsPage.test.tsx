import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockFetch, createMockState, type MockState } from '@/test/mock-backend';
import { renderSignedIn } from '@/test/render-app';
import type { NavigationStatistics } from '@/types/api';

vi.setConfig({ testTimeout: 15_000 });

const STATS: NavigationStatistics = {
  from: '2026-12-01T00:00:00Z',
  to: '2026-12-03T00:00:00Z',
  totalSearches: 120,
  totalNavigations: 80,
  totalArrivals: 61,
  totalCancellations: 9,
  arrivalRate: 0.7625,
  uniqueUsers: 14,
  guestSessions: 5,
  topDestinations: [
    { buildingId: 'b-1', destinationName: 'Tòa B9', searches: 30, navigations: 25, arrivals: 20 },
    {
      buildingId: 'b-2',
      destinationName: 'Thư viện A4',
      searches: 12,
      navigations: 8,
      arrivals: 8,
    },
  ],
  topQueries: [
    { query: 'b9', count: 12 },
    { query: 'thu vien', count: 7 },
  ],
  byDay: [
    { date: '2026-12-01', searches: 50, navigations: 30, arrivals: 22 },
    { date: '2026-12-02', searches: 40, navigations: 28, arrivals: 21 },
    { date: '2026-12-03', searches: 30, navigations: 22, arrivals: 18 },
  ],
  byHour: Array.from({ length: 24 }, (_, hour) => ({ hour, count: hour === 7 ? 10 : hour % 3 })),
  byPlatform: [
    { platform: 'Android', count: 50 },
    { platform: 'iOS', count: 30 },
  ],
};

let state: MockState;

beforeEach(() => {
  state = createMockState();
  const backend = createMockFetch(state);
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes('/admin/statistics/navigation')) {
      await backend(input, init); // records the request (path + query)
      return new Response(JSON.stringify({ success: true, data: STATS, message: null }), {
        status: 200,
      });
    }
    return backend(input, init);
  });
  localStorage.setItem('agentic-admin-language', 'en');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const card = (label: string) =>
  screen.getByText(label, { selector: 'p' }).closest('div')!.parentElement!;

describe('Access statistics page', () => {
  it('renders KPIs, charts and tables from the API response', async () => {
    renderSignedIn('/statistics');
    await screen.findByRole('heading', { level: 1, name: 'Access statistics' }, { timeout: 5000 });
    await screen.findByRole('region', { name: 'Top destinations' }, { timeout: 5000 });

    expect(within(card('Searches')).getByText('120')).toBeInTheDocument();
    expect(within(card('Navigations')).getByText('80')).toBeInTheDocument();
    expect(within(card('Navigations')).getByText('9 cancelled')).toBeInTheDocument();
    expect(within(card('Arrivals')).getByText('61')).toBeInTheDocument();
    expect(within(card('Arrival rate')).getByText('76.3%')).toBeInTheDocument();
    expect(within(card('Unique users')).getByText('14')).toBeInTheDocument();
    expect(within(card('Guest sessions')).getByText('5')).toBeInTheDocument();

    const destinations = screen.getByRole('region', { name: 'Top destinations' });
    const b9 = within(destinations).getByText('Tòa B9').closest('tr')!;
    expect(within(b9).getByText('25')).toBeInTheDocument();
    expect(within(b9).getByText('80%')).toBeInTheDocument();

    // Peak hour (07:00) and the by-day / by-hour / platform charts with their data tables.
    expect(screen.getByText('Busiest hour: 07:00 (10 navigations).')).toBeInTheDocument();
    const byDay = screen.getByRole('figure', { name: 'Activity by day' });
    expect(within(byDay).getByRole('table')).toHaveTextContent('01/1250302202/12402821');
    const byHour = screen.getByRole('figure', { name: 'Navigations by hour' });
    expect(within(byHour).getAllByRole('row')).toHaveLength(25);
    const platforms = screen.getByRole('figure', { name: 'By platform' });
    expect(platforms).toHaveTextContent('Android');
    expect(platforms).toHaveTextContent('63%');
    expect(screen.getByRole('figure', { name: 'Top searches' })).toHaveTextContent('thu vien');
  });

  it('sends the URL filters to the API', async () => {
    renderSignedIn('/statistics?platform=Android&campus=cs-1&from=2026-12-01&to=2026-12-03');
    await screen.findByRole('region', { name: 'Top destinations' }, { timeout: 5000 });
    const request = state.requests.find((r) => r.path === '/admin/statistics/navigation')!;
    expect(request.query).toMatchObject({ platform: 'Android', campusId: 'cs-1' });
    expect(new Date(request.query.from).getDate()).toBe(1);
    expect(new Date(request.query.to).getDate()).toBe(3);
    expect(screen.getByRole('combobox', { name: 'Platform' })).toHaveValue('Android');
  });

  it('exports an .xlsx workbook and opens the print-ready report', async () => {
    const createObjectURL = vi.fn((blob: Blob) => (void blob, 'blob:report'));
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    const user = renderSignedIn('/statistics');
    await screen.findByRole('region', { name: 'Top destinations' }, { timeout: 5000 });

    await user.click(screen.getByRole('button', { name: 'Export Excel' }));
    await waitFor(() => expect(createObjectURL).toHaveBeenCalledOnce());
    const blob = createObjectURL.mock.calls[0][0];
    expect(blob.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const bytes = new Uint8Array(
      await new Promise<ArrayBuffer>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.readAsArrayBuffer(blob);
      }),
    );
    expect([...bytes.subarray(0, 2)]).toEqual([0x50, 0x4b]); // "PK"

    await user.click(screen.getByRole('button', { name: 'Export PDF' }));
    const report = await screen.findByRole('dialog', { name: 'Access statistics' });
    expect(report).toHaveClass('print-report');
    expect(within(report).getByText('Generated at', { exact: false })).toBeInTheDocument();
    expect(within(report).getByText('All platforms')).toBeInTheDocument();
    expect(within(report).getAllByRole('table').length).toBeGreaterThanOrEqual(5);
    await waitFor(() => expect(print).toHaveBeenCalled());
    await user.click(within(report).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Access statistics' })).toBeNull();
  });
});
