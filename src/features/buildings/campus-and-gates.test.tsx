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

const buildingsTable = () => screen.findByRole('region', { name: 'Buildings' }, { timeout: 5000 });
const buildingRow = async (name: string) =>
  (await within(await buildingsTable()).findByRole('link', { name })).closest('tr') as HTMLElement;

describe('Buildings and campuses', () => {
  it('shows the campus column and filters by campus', async () => {
    const user = renderSignedIn('/buildings');
    expect(within(await buildingRow('B9')).getByText('Campus 1')).toBeInTheDocument();
    expect(within(await buildingRow('C6')).getByText('No campus')).toBeInTheDocument();

    const filter = screen.getByRole('combobox', { name: 'Campus' });
    await waitFor(() =>
      expect(within(filter).getByRole('option', { name: 'Campus 2' })).toBeInTheDocument(),
    );
    await user.selectOptions(filter, 'cs-1');
    await waitFor(() => expect(screen.queryByRole('link', { name: 'C6' })).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'B9' })).toBeInTheDocument();

    await user.selectOptions(filter, 'none');
    await waitFor(() => expect(screen.queryByRole('link', { name: 'B9' })).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'C6' })).toBeInTheDocument();
  });

  it('opens pre-filtered from a campus link', async () => {
    renderSignedIn('/buildings?campus=cs-2');
    expect(await screen.findByText('No records found', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Campus' })).toHaveValue('cs-2');
    expect(screen.queryByRole('link', { name: 'B9' })).toBeNull();
  });

  it('assigns a building to a campus from the edit dialog', async () => {
    const user = renderSignedIn('/buildings');
    await user.click(
      within(await buildingRow('C6')).getByRole('button', { name: 'Edit building' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Edit building' });
    const select = within(dialog).getByRole('combobox', { name: /^Campus/ });
    expect(select).toHaveValue('');
    await waitFor(() =>
      expect(within(select).getByRole('option', { name: 'Campus 2' })).toBeInTheDocument(),
    );
    await user.selectOptions(select, 'cs-2');
    // The campus origin is shown on the map picker.
    expect(within(dialog).getByText('Origin marker: Campus origin · Campus 2')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Saved successfully.');
    expect(state.requests).toContainEqual(
      expect.objectContaining({
        method: 'PUT',
        path: '/buildings/b-3',
        body: expect.objectContaining({ campusId: 'cs-2' }),
      }),
    );
  });

  it('keeps the current campus when editing other fields', async () => {
    const user = renderSignedIn('/buildings');
    await user.click(
      within(await buildingRow('A4')).getByRole('button', { name: 'Edit building' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Edit building' });
    expect(within(dialog).getByRole('combobox', { name: /^Campus/ })).toHaveValue('cs-1');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Saved successfully.');
    expect(state.requests.find((r) => r.method === 'PUT')?.body).toMatchObject({
      campusId: 'cs-1',
    });
  });
});

describe('Building gates (entrances)', () => {
  const gatesTable = () =>
    screen.findByRole('region', { name: 'Gates / destinations' }, { timeout: 5000 });
  const gateRow = async (name: string) =>
    (await within(await gatesTable()).findByText(name)).closest('tr') as HTMLElement;

  it('lists gates with the primary badge, campus and map markers', async () => {
    renderSignedIn('/buildings/b-1');
    const main = await gateRow('Main gate');
    expect(within(main).getByText('Primary gate')).toBeInTheDocument();
    expect(within(main).getByText('10.77341, 106.66052')).toBeInTheDocument();
    expect(within(main).queryByRole('button', { name: 'Set as primary gate' })).toBeNull();
    expect(within(await gateRow('Side gate')).queryByText('Primary gate')).toBeNull();
    expect(screen.getByText('Gate marker: Side gate')).toBeInTheDocument();
    expect(screen.getByText(/guides users to the nearest gate/)).toBeInTheDocument();
    expect(screen.getAllByText('Campus 1').length).toBeGreaterThan(0);
  });

  it('makes another gate primary', async () => {
    const user = renderSignedIn('/buildings/b-1');
    await user.click(
      within(await gateRow('Side gate')).getByRole('button', { name: 'Set as primary gate' }),
    );
    await screen.findByText('Saved successfully.');
    expect(state.requests).toContainEqual(
      expect.objectContaining({
        method: 'PUT',
        path: '/entrances/e-2',
        body: {
          name: 'Side gate',
          latitude: 10.77355,
          longitude: 106.66035,
          isPrimary: true,
          sortOrder: 1,
        },
      }),
    );
    await waitFor(async () =>
      expect(within(await gateRow('Side gate')).getByText('Primary gate')).toBeInTheDocument(),
    );
    expect(within(await gateRow('Main gate')).queryByText('Primary gate')).toBeNull();
  });

  it('adds a gate picked on the map', async () => {
    const user = renderSignedIn('/buildings/b-1');
    await gatesTable();
    await user.click(screen.getByRole('button', { name: 'Add gate' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add gate' });
    // The building point and the other gates are shown on the picker.
    expect(within(dialog).getByText('Origin marker: B9')).toBeInTheDocument();
    expect(within(dialog).getByRole('list', { name: 'Map references' })).toHaveTextContent(
      'Main gateSide gate',
    );
    expect(within(dialog).getByLabelText(/^Order/)).toHaveValue(2);
    expect(within(dialog).getByRole('checkbox', { name: 'Primary gate' })).not.toBeChecked();

    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(dialog).findByText('Latitude is required.')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/^Name/), 'Back gate');
    await user.click(within(dialog).getByRole('button', { name: 'Pick test point' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Saved successfully.');
    expect(state.requests).toContainEqual(
      expect.objectContaining({
        method: 'POST',
        path: '/buildings/b-1/entrances',
        body: {
          name: 'Back gate',
          latitude: 10.7741234,
          longitude: 106.6612345,
          isPrimary: false,
          sortOrder: 2,
        },
      }),
    );
    expect(await gateRow('Back gate')).toBeInTheDocument();
  });

  it('makes the first gate of a building primary by default', async () => {
    const user = renderSignedIn('/buildings/b-2');
    expect(await screen.findByText('No gates yet', {}, { timeout: 5000 })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add gate' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add gate' });
    expect(within(dialog).getByRole('checkbox', { name: 'Primary gate' })).toBeChecked();
  });

  it('edits and deletes a gate', async () => {
    const user = renderSignedIn('/buildings/b-1');
    await user.click(within(await gateRow('Side gate')).getByRole('button', { name: 'Edit gate' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit gate' });
    const name = within(dialog).getByLabelText(/^Name/);
    await user.clear(name);
    await user.type(name, 'Parking gate');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Saved successfully.');
    expect(state.requests).toContainEqual(
      expect.objectContaining({
        method: 'PUT',
        path: '/entrances/e-2',
        body: expect.objectContaining({ name: 'Parking gate', isPrimary: false }),
      }),
    );

    await user.click(
      within(await gateRow('Parking gate')).getByRole('button', { name: 'Delete gate' }),
    );
    const confirm = await screen.findByRole('dialog', { name: /Delete gate\?/ });
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));
    await screen.findByText('Deleted successfully.');
    expect(state.entrances.map((e) => e.id)).toEqual(['e-1']);
  });
});
