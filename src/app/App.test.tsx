import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 15_000 });
import { createMockFetch, createMockState, type MockState } from '@/test/mock-backend';
import { App } from './App';

let state: MockState;

beforeEach(() => {
  state = createMockState();
  vi.stubGlobal('fetch', createMockFetch(state));
  localStorage.setItem('agentic-admin-language', 'en');
});

async function signIn() {
  window.history.replaceState(null, '', '#/login');
  const user = userEvent.setup();
  render(<App />);
  await user.type(await screen.findByLabelText(/Email address/), 'admin@example.test');
  await user.type(screen.getByLabelText(/^Password/), 'secret');
  await user.click(screen.getByRole('button', { name: /Sign in/ }));
  await screen.findByRole('heading', { level: 1, name: 'Dashboard' }, { timeout: 5000 });
  return user;
}

describe('Admin portal', () => {
  it('redirects anonymous visitors to login and validates the form', async () => {
    window.history.replaceState(null, '', '#/users');
    const user = userEvent.setup();
    render(<App />);
    const submit = await screen.findByRole('button', { name: /Sign in/ });
    await user.click(submit);
    expect(await screen.findByText('Email is required.')).toBeInTheDocument();
    expect(state.requests).toHaveLength(0);
  });

  it('shows the server error for invalid credentials', async () => {
    window.history.replaceState(null, '', '#/login');
    const user = userEvent.setup();
    render(<App />);
    await user.type(await screen.findByLabelText(/Email address/), 'admin@example.test');
    await user.type(screen.getByLabelText(/^Password/), 'wrong');
    await user.click(screen.getByRole('button', { name: /Sign in/ }));
    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
  });

  it('signs in, shows dashboard counters and lists users with server pagination', async () => {
    const user = await signIn();
    expect(await screen.findByText('Total users')).toBeInTheDocument();
    expect(sessionStorage.getItem('agentic-admin-session')).toContain('mock-token');

    await user.click(screen.getByRole('link', { name: 'Users' }));
    const table = await screen.findByRole('region', { name: 'Users' }, { timeout: 5000 });
    expect(within(table).getAllByRole('row')).toHaveLength(21); // header + 20
    await user.click(screen.getByRole('button', { name: /Next/ }));
    await waitFor(() =>
      expect(state.requests.some((r) => r.path === '/admin/users' && r.query.page === '2')).toBe(
        true,
      ),
    );
  });

  it('shows the profile picture the API returns, and initials without one', async () => {
    const user = await signIn();
    await user.click(screen.getByRole('link', { name: 'Users' }));
    const withPicture = (
      await screen.findByRole('link', { name: 'Student 1' }, { timeout: 5000 })
    ).closest('tr')!;
    expect(withPicture.querySelector('img')).toHaveAttribute(
      'src',
      'https://storage.example.test/avatars/user-1.jpg?token=t',
    );
    const without = screen.getByRole('link', { name: 'Student 2' }).closest('tr')!;
    expect(without.querySelector('img')).toBeNull();
    expect(within(without).getByText('S2')).toBeInTheDocument();
  });

  it('asks for confirmation before deleting and calls the API', async () => {
    const user = await signIn();
    await user.click(screen.getByRole('link', { name: 'Buildings' }));
    const row = (await screen.findByRole('link', { name: 'A4' }, { timeout: 5000 })).closest('tr')!;
    await user.click(within(row).getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog', { name: /Delete building\?/ });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await screen.findByText('Deleted successfully.');
    expect(state.requests).toContainEqual(
      expect.objectContaining({ method: 'DELETE', path: '/buildings/b-2' }),
    );
  });
  it('returns to the originally requested page after signing in', async () => {
    window.history.replaceState(null, '', '#/buildings');
    const user = userEvent.setup();
    render(<App />);
    await user.type(await screen.findByLabelText(/Email address/), 'admin@example.test');
    await user.type(screen.getByLabelText(/^Password/), 'secret');
    await user.click(screen.getByRole('button', { name: /Sign in/ }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Buildings' }, { timeout: 5000 }),
    ).toBeInTheDocument();
  });
  it("updates a question's processing status and note", async () => {
    const user = await signIn();
    window.location.hash = '#/questions/q-2';
    const status = await screen.findByLabelText('Processing status', {}, { timeout: 5000 });
    await user.selectOptions(status, 'Resolved');
    await user.type(screen.getByLabelText('Note'), 'Answered by email');
    await user.click(screen.getByRole('button', { name: 'Save status' }));
    await screen.findByText('Saved successfully.');
    expect(state.requests).toContainEqual(
      expect.objectContaining({
        method: 'PUT',
        path: '/contacts/questions/q-2/status',
        body: { status: 'Resolved', note: 'Answered by email' },
      }),
    );
    expect(state.questions.find((q) => q.id === 'q-2')?.status).toBe('Resolved');
  });

  it('filters questions by processing status', async () => {
    const user = await signIn();
    await user.click(screen.getByRole('link', { name: 'Questions' }));
    const status = await screen.findByLabelText('Status', {}, { timeout: 5000 });
    await screen.findByText('How do I reset my password?', {}, { timeout: 5000 });
    await user.selectOptions(status, 'InProgress');
    await waitFor(() =>
      expect(screen.queryByText('How do I reset my password?')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Where is the B9 laboratory?')).toBeInTheDocument();
  });

  it('deletes several categories together and reports categories still in use', async () => {
    const user = await signIn();
    await user.click(screen.getByRole('link', { name: 'Categories' }));
    await user.click(await screen.findByLabelText('Select Old topic', {}, { timeout: 5000 }));
    await user.click(screen.getByLabelText('Select Campus navigation'));
    await user.click(screen.getByRole('button', { name: 'Delete categories' }));
    let dialog = await screen.findByRole('dialog', { name: /Delete 2 categories\?/ });
    await user.click(within(dialog).getByRole('button', { name: 'Delete categories' }));
    expect(
      await screen.findByText(/đang được câu hỏi sử dụng: Campus navigation/),
    ).toBeInTheDocument();
    expect(state.categories).toHaveLength(3);

    await user.click(screen.getByLabelText('Select Campus navigation'));
    await user.click(screen.getByRole('button', { name: 'Delete categories' }));
    dialog = await screen.findByRole('dialog', { name: /Delete category\?/ });
    await user.click(within(dialog).getByRole('button', { name: 'Delete categories' }));
    await screen.findByText('Delete successful.');
    expect(state.categories.map((c) => c.id)).toEqual(['c-1', 'c-2']);
  });
});
