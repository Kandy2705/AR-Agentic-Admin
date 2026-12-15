import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
});

// jsdom does not implement modal dialogs or matchMedia.
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

// Node ≥ 24's built-in `Request` only accepts Node's own AbortSignal, but jsdom installs another
// AbortController, and React Router builds a Request (with a jsdom signal) on every navigation.
// Bridge jsdom signals to native ones in tests; browsers have a single implementation.
const nodeUtil = (
  globalThis as {
    process?: { getBuiltinModule?: (id: string) => unknown };
  }
).process?.getBuiltinModule?.('node:util') as
  { transferableAbortController?: () => AbortController } | undefined;
const nativeController = nodeUtil?.transferableAbortController;
if (nativeController) {
  const makeController: () => AbortController = nativeController;
  const NativeRequest = globalThis.Request;
  globalThis.Request = class Request extends NativeRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      const signal = init?.signal;
      if (!signal) {
        super(input, init);
        return;
      }
      const bridge = makeController();
      if (signal.aborted) bridge.abort(signal.reason);
      else signal.addEventListener('abort', () => bridge.abort(signal.reason), { once: true });
      super(input, { ...init, signal: bridge.signal });
    }
  };
}
