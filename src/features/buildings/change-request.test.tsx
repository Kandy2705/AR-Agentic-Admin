import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createMockFetch,
  createMockState,
  EMPLOYEE_TOKEN,
  type MockState,
} from '@/test/mock-backend';
import { renderSignedIn } from '@/test/render-app';

vi.mock('@/features/map', () => import('@/test/fake-map'));
vi.setConfig({ testTimeout: 15_000 });

let state: MockState;

beforeEach(() => {
  state = createMockState();
  vi.stubGlobal('fetch', createMockFetch(state));
  localStorage.setItem('agentic-admin-language', 'en');
});

describe('building edits by an Employee (202 Accepted)', () => {
  it('reports a change request instead of a saved building', async () => {
    const user = renderSignedIn('/buildings/b-1', EMPLOYEE_TOKEN);
    const edit = await screen.findByRole('button', { name: 'Edit building' }, { timeout: 5000 });
    await waitFor(() => expect(edit).toBeEnabled());
    await user.click(edit);
    const dialog = await screen.findByRole('dialog', { name: 'Edit building' });
    expect(
      within(dialog).getByText(/sent to an administrator as a change request/),
    ).toBeInTheDocument();
    const name = within(dialog).getByLabelText(/^Name/);
    await user.clear(name);
    await user.type(name, 'B9 – Computer Science');
    await user.click(within(dialog).getByRole('button', { name: 'Send for review' }));

    expect(
      await screen.findByText('Change request sent, waiting for an administrator to approve it.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Saved successfully.')).toBeNull();
    expect(state.requests).toContainEqual(
      expect.objectContaining({ method: 'PUT', path: '/buildings/b-1' }),
    );
    // Nothing was applied yet: the building keeps its name, a pending request exists.
    expect(state.buildings.find((b) => b.id === 'b-1')?.name).toBe('B9');
    expect(state.changeRequests.at(-1)).toMatchObject({
      action: 'Update',
      entityId: 'b-1',
      status: 'Pending',
      payload: expect.objectContaining({ name: 'B9 – Computer Science' }),
    });
    expect(screen.getByRole('heading', { level: 2, name: 'B9' })).toBeInTheDocument();
  });

  it('lists the request for the Employee, who can cancel it while pending', async () => {
    const user = renderSignedIn('/change-requests?status=Pending', EMPLOYEE_TOKEN);
    const heading = await screen.findByRole(
      'heading',
      { name: /Building update: B9/ },
      { timeout: 5000 },
    );
    const card = heading.closest('section')!;
    // Before/after diff of the proposed field.
    const row = within(card)
      .getByRole('rowheader', { name: /Description/ })
      .closest('tr')!;
    expect(within(row).getByText('Changed')).toBeInTheDocument();
    expect(within(row).getByText('Computer Science building')).toBeInTheDocument();

    await user.click(within(card).getByRole('button', { name: 'Cancel request' }));
    const confirm = await screen.findByRole('dialog', { name: /Cancel this request\?/ });
    await user.click(within(confirm).getByRole('button', { name: 'Cancel request' }));
    await screen.findByText('Request cancelled.');
    expect(state.changeRequests.find((r) => r.id === 'cr-1')?.status).toBe('Cancelled');
  });

  it('lets an Admin approve a pending request, which applies it', async () => {
    const user = renderSignedIn('/reviews');
    const heading = await screen.findByRole(
      'heading',
      { name: /New building: H6/ },
      { timeout: 5000 },
    );
    const card = heading.closest('section')!;
    await user.click(within(card).getByRole('button', { name: 'Approve' }));
    const dialog = await screen.findByRole('dialog', { name: 'Approve' });
    await user.click(within(dialog).getByRole('button', { name: 'Approve' }));
    await screen.findByText('Approved.');
    expect(state.changeRequests.find((r) => r.id === 'cr-2')?.status).toBe('Approved');
    expect(state.buildings.some((b) => b.name === 'H6' && b.campusId === 'cs-2')).toBe(true);
  });

  it('requires a note to reject', async () => {
    const user = renderSignedIn('/reviews');
    const heading = await screen.findByRole(
      'heading',
      { name: /New building: H6/ },
      { timeout: 5000 },
    );
    await user.click(within(heading.closest('section')!).getByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('dialog', { name: 'Reject' });
    await user.click(within(dialog).getByRole('button', { name: 'Reject' }));
    expect(await within(dialog).findByText('A note is required to reject.')).toBeInTheDocument();
    expect(state.requests.some((r) => r.path.endsWith('/review'))).toBe(false);
    await user.type(within(dialog).getByLabelText(/Reason for rejection/), 'Duplicate');
    await user.click(within(dialog).getByRole('button', { name: 'Reject' }));
    await screen.findByText('Rejected.');
    expect(state.changeRequests.find((r) => r.id === 'cr-2')).toMatchObject({
      status: 'Rejected',
      reviewNote: 'Duplicate',
    });
  });
});
