import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createMockFetch,
  createMockState,
  EMPLOYEE_TOKEN,
  type MockState,
} from '@/test/mock-backend';
import { renderSignedIn } from '@/test/render-app';
import { App } from './App';

vi.mock('@/features/map', () => import('@/test/fake-map'));
vi.setConfig({ testTimeout: 15_000 });

let state: MockState;

beforeEach(() => {
  state = createMockState();
  vi.stubGlobal('fetch', createMockFetch(state));
  localStorage.setItem('agentic-admin-language', 'en');
});

const sidebarLinks = async () => {
  const nav = await screen.findByRole('navigation', { name: 'Main navigation' }, { timeout: 5000 });
  return within(nav)
    .getAllByRole('link')
    .map((link) => link.textContent?.trim());
};

describe('role-based navigation and guards', () => {
  it('shows every page to an Admin (but not the Employee-only request list)', async () => {
    renderSignedIn('/dashboard');
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' }, { timeout: 5000 });
    const links = await sidebarLinks();
    for (const label of [
      'Dashboard',
      'Access statistics',
      'Users',
      'Campuses',
      'Buildings',
      'Events',
      'Area permissions',
      'Reviews',
      'Questions',
      'Categories',
      'Feedback',
      'Route history',
      'Error log',
      'Chat histories',
      'Profile',
      'Change password',
    ]) {
      expect(links).toContain(label);
    }
    expect(links).not.toContain('Change requests');
    expect(screen.getByText('ADMIN ACCESS')).toBeInTheDocument();
  });

  it('lets an Employee sign in and shows only the staff pages', async () => {
    window.history.replaceState(null, '', '#/login');
    const user = userEvent.setup();
    render(<App />);
    await user.type(await screen.findByLabelText(/Email address/), 'employee@example.test');
    await user.type(screen.getByLabelText(/^Password/), 'secret');
    await user.click(screen.getByRole('button', { name: /Sign in/ }));
    // Employees land on the statistics page (the dashboard is Admin only).
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: 'Access statistics' },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(await sidebarLinks()).toEqual([
      'Access statistics',
      'Buildings',
      'Events',
      'Change requests',
      'Questions',
      'Categories',
      'Profile',
      'Change password',
    ]);
    expect(screen.getByText('Support staff')).toBeInTheDocument();
    expect(screen.getByText('STAFF ACCESS')).toBeInTheDocument();
  });

  it.each(['/users', '/dashboard', '/error-logs', '/reviews', '/area-assignments'])(
    'shows a not-allowed state when an Employee opens %s directly',
    async (route) => {
      renderSignedIn(route, EMPLOYEE_TOKEN);
      expect(
        await screen.findByText('You do not have access to this page', {}, { timeout: 5000 }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Back to home/ })).toHaveAttribute(
        'href',
        '#/statistics',
      );
      // Nothing Admin-only was requested and the session is kept.
      expect(state.requests.some((r) => r.path.startsWith('/admin/'))).toBe(false);
      expect(sessionStorage.getItem('agentic-admin-session')).toContain(EMPLOYEE_TOKEN);
    },
  );

  it('loads the Employee areas once and disables writes outside them', async () => {
    renderSignedIn('/buildings', EMPLOYEE_TOKEN);
    const table = await screen.findByRole('region', { name: 'Buildings' }, { timeout: 5000 });
    const row = (name: string) => within(table).getByRole('link', { name }).closest('tr')!;
    // B9 is assigned to the demo Employee; A4 and C6 are not.
    await waitFor(() =>
      expect(within(row('B9')).getByRole('button', { name: 'Edit building' })).toBeEnabled(),
    );
    expect(within(row('A4')).getByRole('button', { name: 'Edit building' })).toBeDisabled();
    expect(within(row('C6')).getByRole('button', { name: 'Edit building' })).toBeDisabled();
    // Deleting buildings is Admin only.
    expect(within(table).queryByRole('button', { name: 'Delete' })).toBeNull();
    // Campus 2 is assigned, so the Employee may propose a new building.
    expect(screen.getByRole('button', { name: 'Add building' })).toBeEnabled();
    expect(state.requests.filter((r) => r.path === '/users/me/areas')).toHaveLength(1);
  });

  it('makes the detail page of a building outside the areas read-only', async () => {
    renderSignedIn('/buildings/b-2', EMPLOYEE_TOKEN);
    expect(
      await screen.findByText(
        'You can view this building, but it is outside your assigned areas.',
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit building' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add floor' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add gate' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  });
});
