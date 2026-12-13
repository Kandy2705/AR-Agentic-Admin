import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockFetch, createMockState, type MockState } from '@/test/mock-backend';
import { renderSignedIn } from '@/test/render-app';

vi.mock('@/features/map', () => import('@/test/fake-map'));
vi.setConfig({ testTimeout: 15_000 });

let state: MockState;

beforeEach(() => {
  state = createMockState();
  vi.stubGlobal('fetch', createMockFetch(state));
  localStorage.setItem('agentic-admin-language', 'en');
});

const table = () => screen.findByRole('region', { name: 'Campuses' }, { timeout: 5000 });
const rowOf = async (name: string) =>
  (await within(await table()).findByText(name)).closest('tr') as HTMLElement;

describe('Campuses page', () => {
  it('is reachable from the sidebar and lists origin, radius and building count', async () => {
    const user = renderSignedIn('/dashboard');
    await user.click(await screen.findByRole('link', { name: 'Campuses' }, { timeout: 5000 }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Campuses' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    const row = await rowOf('Campus 1');
    expect(within(row).getByText('10.7731, 106.6598, 5')).toBeInTheDocument();
    expect(within(row).getByText('400')).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: '2' })).toHaveAttribute(
      'href',
      '#/buildings?campus=cs-1',
    );
  });

  it('creates a campus with the origin picked on the map', async () => {
    const user = renderSignedIn('/campuses');
    await table();
    await user.click(screen.getByRole('button', { name: 'Add campus' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add campus' });
    expect(within(dialog).getByText(/reference the mobile app uses/)).toBeInTheDocument();
    // Other campuses are shown on the map for orientation.
    expect(within(dialog).getByRole('list', { name: 'Map references' })).toHaveTextContent(
      'Campus 2',
    );

    await user.type(within(dialog).getByLabelText(/^Name/), 'Campus 3');
    await user.click(within(dialog).getByRole('button', { name: 'Pick test point' }));
    expect(within(dialog).getByLabelText(/^Latitude/)).toHaveValue(10.7741234);
    expect(within(dialog).getByLabelText(/^Longitude/)).toHaveValue(106.6612345);
    await user.type(within(dialog).getByLabelText(/^Altitude/), '4.5');
    await user.type(within(dialog).getByLabelText(/^Radius/), '0');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(
      await within(dialog).findByText('The radius must be between 1 and 50,000 m.'),
    ).toBeInTheDocument();
    expect(state.requests.some((r) => r.method === 'POST')).toBe(false);

    await user.clear(within(dialog).getByLabelText(/^Radius/));
    await user.type(within(dialog).getByLabelText(/^Radius/), '350');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Saved successfully.');
    expect(state.requests).toContainEqual(
      expect.objectContaining({
        method: 'POST',
        path: '/campuses',
        body: {
          name: 'Campus 3',
          address: null,
          originLatitude: 10.7741234,
          originLongitude: 106.6612345,
          originAltitude: 4.5,
          radiusMeters: 350,
        },
      }),
    );
    expect(await rowOf('Campus 3')).toBeInTheDocument();
  });

  it('edits an existing campus', async () => {
    const user = renderSignedIn('/campuses');
    const row = await rowOf('Campus 2');
    await user.click(within(row).getByRole('button', { name: 'Edit campus' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit campus' });
    expect(within(dialog).getByLabelText(/^Latitude/)).toHaveValue(10.8805);
    await user.type(within(dialog).getByLabelText(/^Address/), ' (new)');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Saved successfully.');
    expect(state.requests).toContainEqual(
      expect.objectContaining({
        method: 'PUT',
        path: '/campuses/cs-2',
        body: expect.objectContaining({ address: 'Di An, Binh Duong (new)' }),
      }),
    );
  });

  it('deletes an unused campus after confirmation', async () => {
    const user = renderSignedIn('/campuses');
    await user.click(within(await rowOf('Campus 2')).getByRole('button', { name: 'Delete' }));
    const confirm = await screen.findByRole('dialog', { name: /Delete campus\?/ });
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));
    await screen.findByText('Deleted successfully.');
    expect(state.campuses.map((c) => c.id)).toEqual(['cs-1']);
  });

  it('explains in Vietnamese why a campus with buildings cannot be deleted', async () => {
    localStorage.setItem('agentic-admin-language', 'vi');
    const user = renderSignedIn('/campuses');
    const row = (await screen.findByText('Campus 1', {}, { timeout: 5000 })).closest(
      'tr',
    ) as HTMLElement;
    await user.click(within(row).getByRole('button', { name: 'Xóa' }));
    const confirm = await screen.findByRole('dialog', { name: /Xóa cơ sở\?/ });
    expect(confirm).toHaveTextContent('2 tòa nhà đang thuộc cơ sở này');
    await user.click(within(confirm).getByRole('button', { name: 'Xóa' }));
    expect(await screen.findByText(/Không thể xóa: cơ sở này vẫn còn tòa nhà/)).toBeInTheDocument();
    await waitFor(() => expect(state.campuses).toHaveLength(2));
  });
});
