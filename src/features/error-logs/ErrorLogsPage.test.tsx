import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockFetch, createMockState, type MockState } from '@/test/mock-backend';
import { renderSignedIn } from '@/test/render-app';

vi.setConfig({ testTimeout: 15_000 });

let state: MockState;

beforeEach(() => {
  state = createMockState();
  vi.stubGlobal('fetch', createMockFetch(state));
  localStorage.setItem('agentic-admin-language', 'en');
});

describe('Error log', () => {
  it('shows the summary and passes the URL filters to the API', async () => {
    renderSignedIn('/error-logs?source=App&resolved=false&q=json');
    await screen.findByRole('region', { name: 'Error log' }, { timeout: 5000 });
    expect(screen.getByText('Total errors')).toBeInTheDocument();
    expect(state.requests).toContainEqual(
      expect.objectContaining({
        path: '/admin/error-logs',
        query: expect.objectContaining({ source: 'App', resolved: 'false', search: 'json' }),
      }),
    );
  });

  it('renders the stack trace as text in a scrollable block and saves the resolution', async () => {
    const user = renderSignedIn('/error-logs?q=JSON%20parse');
    const table = await screen.findByRole('region', { name: 'Error log' }, { timeout: 5000 });
    const row = within(table)
      .getAllByText(/JSON parse error in room list/)[0]
      .closest('tr')!;
    // Markup in the message is shown literally.
    expect(row).toHaveTextContent('<script>alert("x")</script>');
    await user.click(within(row).getByRole('button', { name: 'Details' }));

    const dialog = await screen.findByRole('dialog', { name: 'Error details' });
    const stack = within(dialog).getByTestId('stack-trace');
    expect(stack.tagName).toBe('PRE');
    expect(stack).toHaveClass('overflow-auto');
    expect(stack.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(stack.textContent).toContain('at Newtonsoft.Json.JsonTextReader.ParseValue ()');
    // Nothing from the API became an element.
    expect(dialog.querySelector('img, script')).toBeNull();
    expect(stack.children).toHaveLength(0);

    const id = state.errorLogs.find(
      (log) => log.message.startsWith('JSON parse error') && !log.resolved,
    )?.id;
    await user.click(within(dialog).getByLabelText(/Mark as resolved/));
    await user.type(within(dialog).getByLabelText('Admin note'), 'Fixed the room JSON');
    await user.click(within(dialog).getByRole('button', { name: 'Save status' }));
    await screen.findByText('Saved successfully.');
    expect(state.requests).toContainEqual(
      expect.objectContaining({
        method: 'PATCH',
        path: `/admin/error-logs/${id}`,
        body: { resolved: true, adminNote: 'Fixed the room JSON' },
      }),
    );
  });
});
