import { Navigate, Outlet, useLocation } from 'react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { Brand } from '@/components/layout/Brand';
import { homePath } from '@/components/layout/navigation';
import { useAuth } from '@/features/auth/auth-context';
import type { Role } from '@/types/api';
import { ForbiddenPage } from './ForbiddenPage';

export function BootScreen() {
  return (
    <div
      role="status"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-sidebar text-white"
    >
      <Brand className="animate-pulse" />
      <span className="text-xs tracking-[0.3em] text-slate-400">LOADING…</span>
    </div>
  );
}

/** Protected area: only a verified, active Admin or Employee gets the application shell. */
export function RequireStaff() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'restoring') return <BootScreen />;
  if (status === 'signed-out') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <AppLayout />;
}

/** Login page is only for signed-out visitors. */
export function GuestOnly({ children }: { children: React.ReactNode }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'restoring') return <BootScreen />;
  if (status === 'signed-in') {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from !== '/login' ? from : homePath(user?.role)} replace />;
  }
  return <>{children}</>;
}

/**
 * Pages limited to some roles. A direct URL to a page the role may not use shows a
 * "not allowed" state inside the shell (the API refuses the data anyway).
 */
export function RequireRole({ roles }: { roles: readonly Role[] }) {
  const { user } = useAuth();
  return user?.role && roles.includes(user.role) ? <Outlet /> : <ForbiddenPage />;
}

/** `/` → the role's landing page (dashboard for Admin, statistics for Employee). */
export function HomeRedirect() {
  const { status, user } = useAuth();
  if (status === 'restoring') return <BootScreen />;
  return <Navigate to={status === 'signed-in' ? homePath(user?.role) : '/login'} replace />;
}
