import type { ComponentType } from 'react';
import { createHashRouter } from 'react-router';
import { LoginPage } from '@/features/auth/LoginPage';
import { ADMIN_ONLY, STAFF_ROLES } from '@/features/auth/session';
import { NotFoundPage } from './NotFoundPage';
import { BootScreen, GuestOnly, HomeRedirect, RequireRole, RequireStaff } from './guards';

/** Code-splits each feature page into its own chunk. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
});

/**
 * Hash routing keeps deep links working on static hosts (GitHub Pages sub-paths)
 * without server rewrite rules, and matches the previous `#/users/…` URLs.
 * Admin sees every page; Employee (support staff) only the `STAFF_ROLES` group.
 */
export const createAppRouter = () =>
  createHashRouter([
    { path: '/', element: <HomeRedirect /> },
    {
      path: '/login',
      element: (
        <GuestOnly>
          <LoginPage />
        </GuestOnly>
      ),
    },
    {
      element: <RequireStaff />,
      HydrateFallback: BootScreen,
      children: [
        {
          element: <RequireRole roles={STAFF_ROLES} />,
          children: [
            {
              path: 'statistics',
              lazy: page(() => import('@/features/statistics/StatisticsPage')),
            },
            { path: 'buildings', lazy: page(() => import('@/features/buildings/BuildingsPage')) },
            {
              path: 'buildings/:id',
              lazy: page(() => import('@/features/buildings/BuildingDetailPage')),
            },
            { path: 'events', lazy: page(() => import('@/features/events/EventsPage')) },
            {
              path: 'change-requests',
              lazy: page(() => import('@/features/reviews/ChangeRequestsPage')),
            },
            { path: 'questions', lazy: page(() => import('@/features/support/QuestionsPage')) },
            {
              path: 'questions/:id',
              lazy: page(() => import('@/features/support/QuestionDetailPage')),
            },
            { path: 'categories', lazy: page(() => import('@/features/support/CategoriesPage')) },
            { path: 'profile', lazy: page(() => import('@/features/account/ProfilePage')) },
            { path: 'password', lazy: page(() => import('@/features/account/PasswordPage')) },
          ],
        },
        {
          element: <RequireRole roles={ADMIN_ONLY} />,
          children: [
            { path: 'dashboard', lazy: page(() => import('@/features/dashboard/DashboardPage')) },
            { path: 'users', lazy: page(() => import('@/features/users/UsersPage')) },
            { path: 'users/:id', lazy: page(() => import('@/features/users/UserDetailPage')) },
            { path: 'campuses', lazy: page(() => import('@/features/campuses/CampusesPage')) },
            {
              path: 'area-assignments',
              lazy: page(() => import('@/features/areas/AreaAssignmentsPage')),
            },
            { path: 'reviews', lazy: page(() => import('@/features/reviews/ReviewsPage')) },
            { path: 'feedback', lazy: page(() => import('@/features/feedback/FeedbackPage')) },
            {
              path: 'navigation-logs',
              lazy: page(() => import('@/features/navigation-logs/NavigationLogsPage')),
            },
            { path: 'error-logs', lazy: page(() => import('@/features/error-logs/ErrorLogsPage')) },
            { path: 'chats', lazy: page(() => import('@/features/chats/ChatsPage')) },
            { path: 'chats/:id', lazy: page(() => import('@/features/chats/ChatDetailPage')) },
            { path: 'chatbot', lazy: page(() => import('@/features/chatbot/ChatbotPage')) },
          ],
        },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ]);
