import { createContext, useContext } from 'react';

export type ToastTone = 'success' | 'warning' | 'error';

export interface ToastApi {
  success: (message: string) => void;
  /** Completed, but with a caveat the user should know about (e.g. a capped export). */
  warning: (message: string) => void;
  error: (message: string) => void;
  dismissAll: () => void;
}

export const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>.');
  return context;
}
