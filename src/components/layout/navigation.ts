import {
  BarChart3,
  Bot,
  Bug,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileClock,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  MapPinned,
  MessageSquareHeart,
  MessageSquareText,
  MessagesSquare,
  Route,
  School,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@/types/api';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Roles that see this entry. Defaults to Admin only. */
  roles?: readonly Role[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

const STAFF: readonly Role[] = ['Admin', 'Employee'];

/**
 * Single source of truth for the sidebar and page titles (Use-case diagram, Hình 3.5).
 * Routes are guarded separately in `app/router.tsx`.
 */
export const NAVIGATION: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/statistics', label: 'Access statistics', icon: BarChart3, roles: STAFF },
    ],
  },
  {
    label: 'Management',
    items: [
      { to: '/users', label: 'Users', icon: Users },
      { to: '/campuses', label: 'Campuses', icon: School },
      { to: '/buildings', label: 'Buildings', icon: Building2, roles: STAFF },
      { to: '/events', label: 'Events', icon: CalendarDays, roles: STAFF },
      { to: '/area-assignments', label: 'Area permissions', icon: MapPinned },
    ],
  },
  {
    label: 'Review',
    items: [
      { to: '/reviews', label: 'Reviews', icon: ClipboardCheck },
      { to: '/change-requests', label: 'Change requests', icon: FileClock, roles: ['Employee'] },
    ],
  },
  {
    label: 'User support',
    items: [
      { to: '/questions', label: 'Questions', icon: MessageSquareText, roles: STAFF },
      { to: '/categories', label: 'Categories', icon: FolderTree, roles: STAFF },
      { to: '/feedback', label: 'Feedback', icon: MessageSquareHeart },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { to: '/navigation-logs', label: 'Route history', icon: Route },
      { to: '/error-logs', label: 'Error log', icon: Bug },
    ],
  },
  {
    label: 'AI management',
    items: [
      { to: '/chatbot', label: 'Assistant monitor', icon: Bot },
      { to: '/chats', label: 'Chat histories', icon: MessagesSquare },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/profile', label: 'Profile', icon: UserRound, roles: STAFF },
      { to: '/password', label: 'Change password', icon: KeyRound, roles: STAFF },
    ],
  },
];

/** Sidebar groups visible to `role` (empty groups are dropped). */
export function navigationFor(role: Role | null | undefined): NavGroup[] {
  return NAVIGATION.map((group) => ({
    ...group,
    items: group.items.filter((item) => !!role && (item.roles ?? ['Admin']).includes(role)),
  })).filter((group) => group.items.length > 0);
}

/** Landing page after sign-in: the dashboard is Admin only. */
export const homePath = (role: Role | null | undefined) =>
  role === 'Admin' ? '/dashboard' : '/statistics';

export function pageTitle(pathname: string): string {
  const section = `/${pathname.split('/')[1] ?? ''}`;
  return (
    NAVIGATION.flatMap((group) => group.items).find((item) => item.to === section)?.label ??
    'Page not found'
  );
}
