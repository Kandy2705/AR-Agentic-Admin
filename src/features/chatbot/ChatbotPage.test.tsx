import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockFetch, createMockState, MOCK_CHATBOT_STATUS } from '@/test/mock-backend';
import { EMPLOYEE_TOKEN } from '@/test/mock-backend';
import { renderSignedIn } from '@/test/render-app';
import type { ChatbotStatus } from '@/types/api';

vi.setConfig({ testTimeout: 15_000 });

let status: ChatbotStatus = MOCK_CHATBOT_STATUS;

beforeEach(() => {
  status = MOCK_CHATBOT_STATUS;
  const backend = createMockFetch(createMockState());
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes('/admin/chatbot/status')) {
      const auth = new Headers(init?.headers).get('Authorization') ?? '';
      if (auth.includes(EMPLOYEE_TOKEN)) return backend(input, init);
      return new Response(JSON.stringify({ success: true, data: status, message: null }), {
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

describe('Assistant monitor page', () => {
  it('shows the Groq quota, usage, services and settings', async () => {
    renderSignedIn('/chatbot');
    await screen.findByRole('heading', { level: 1, name: 'Assistant monitor' }, { timeout: 5000 });
    await screen.findByText('Groq requests left today', { selector: 'p' }, { timeout: 5000 });

    expect(within(card('Groq requests left today')).getByText('970 / 1,000')).toBeInTheDocument();
    expect(
      within(card('Groq requests left today')).getByText('Resets in 2m52s'),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('meter', { name: 'Groq requests left today' })[0]).toHaveAttribute(
      'aria-valuenow',
      '970',
    );
    expect(
      within(card('Groq tokens left this minute')).getByText('7,400 / 8,000'),
    ).toBeInTheDocument();
    expect(within(card('Questions answered')).getByText('44')).toBeInTheDocument();
    expect(within(card('Questions answered')).getByText('28 today')).toBeInTheDocument();
    expect(within(card('Reply time (average)')).getByText('1.5 s')).toBeInTheDocument();

    const groq = screen.getByRole('region', { name: 'Groq · openai/gpt-oss-120b' });
    expect(within(groq).getByText('Working')).toBeInTheDocument(); // the 429 is older than the last success
    expect(within(groq).getByText('18,000 / 2,400')).toBeInTheDocument();
    const jina = screen.getByRole('region', { name: 'Jina · jina-embeddings-v3' });
    expect(within(jina).getByText('58 / 58')).toBeInTheDocument();

    const outcomes = screen.getByRole('figure', { name: 'Who wrote the replies' });
    expect(outcomes).toHaveTextContent('Language model (Groq)');
    expect(outcomes).toHaveTextContent('Directions (button in the app)');
    expect(screen.getAllByRole('table', { name: 'Questions by day' }).at(-1)).toHaveTextContent(
      '18/12',
    );
    expect(screen.getByText('0.626 · 0.57 · 0.569')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Assistant monitor' })).toBeInTheDocument();
  });

  it('says when the assistant cannot be reached', async () => {
    status = {
      configured: true,
      reachable: false,
      error: 'Không đọc được số liệu (mã 503).',
      stats: null,
    };
    renderSignedIn('/chatbot');
    expect(
      await screen.findByText('The assistant service cannot be reached.', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByText('Không đọc được số liệu (mã 503).')).toBeInTheDocument();
  });

  it('is an Admin-only page', async () => {
    renderSignedIn('/chatbot', EMPLOYEE_TOKEN);
    expect(
      await screen.findByText('You do not have access to this page', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Assistant monitor' })).toBeNull();
  });
});
