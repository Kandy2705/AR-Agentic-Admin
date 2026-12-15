import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '@/app/App';
import { sessionStore } from '@/features/auth/session';

/**
 * Renders the whole app already signed in at `route`. The mock backend maps `mock-token` to
 * the Admin and `EMPLOYEE_TOKEN` to the demo Employee.
 */
export function renderSignedIn(route: string, accessToken = 'mock-token') {
  sessionStore.save({ accessToken, expiresAt: '2099-01-01T00:00:00Z' });
  window.history.replaceState(null, '', `#${route}`);
  const user = userEvent.setup();
  render(<App />);
  return user;
}
