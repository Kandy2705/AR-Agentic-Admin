import type {
  ChangeRequestStatus,
  DateRangeParams,
  ErrorLogParams,
  EventListParams,
  FeedbackParams,
  HistoryListParams,
  NavigationLogParams,
  NavigationStatisticsParams,
  UserListParams,
} from '@/types/api';

/** Central query-key factory so invalidation stays consistent across features. */
export const queryKeys = {
  me: ['me'] as const,
  /** Areas of the signed-in Employee (cleared with the session). */
  myAreas: ['me', 'areas'] as const,
  dashboard: ['dashboard'] as const,
  users: {
    all: ['users'] as const,
    list: (params: UserListParams) => ['users', 'list', params] as const,
    detail: (id: string) => ['users', 'detail', id] as const,
  },
  buildings: {
    all: ['buildings'] as const,
    list: () => ['buildings', 'list'] as const,
    detail: (id: string) => ['buildings', 'detail', id] as const,
    structure: (id: string) => ['buildings', 'structure', id] as const,
    entrances: (id: string) => ['buildings', 'entrances', id] as const,
  },
  campuses: {
    all: ['campuses'] as const,
    list: () => ['campuses', 'list'] as const,
  },
  categories: {
    all: ['categories'] as const,
  },
  questions: {
    all: ['questions'] as const,
    list: (categoryId: string) => ['questions', 'list', categoryId] as const,
    detail: (id: string) => ['questions', 'detail', id] as const,
    answers: (id: string) => ['questions', 'answers', id] as const,
  },
  chats: {
    all: ['chats'] as const,
    list: (params: HistoryListParams) => ['chats', 'list', params] as const,
    messages: (id: string) => ['chats', 'messages', id] as const,
  },
  chatbot: {
    status: ['chatbot', 'status'] as const,
  },
  statistics: {
    all: ['statistics'] as const,
    navigation: (params: NavigationStatisticsParams) =>
      ['statistics', 'navigation', params] as const,
  },
  navigationLogs: {
    all: ['navigation-logs'] as const,
    list: (params: NavigationLogParams) => ['navigation-logs', 'list', params] as const,
  },
  errorLogs: {
    all: ['error-logs'] as const,
    list: (params: ErrorLogParams) => ['error-logs', 'list', params] as const,
    summary: (params: DateRangeParams) => ['error-logs', 'summary', params] as const,
  },
  feedback: {
    all: ['feedback'] as const,
    list: (params: FeedbackParams) => ['feedback', 'list', params] as const,
    summary: (params: DateRangeParams) => ['feedback', 'summary', params] as const,
  },
  events: {
    all: ['events'] as const,
    list: (params: EventListParams) => ['events', 'list', params] as const,
  },
  changeRequests: {
    all: ['change-requests'] as const,
    list: (status: ChangeRequestStatus | '') => ['change-requests', 'list', status] as const,
  },
  areaAssignments: {
    all: ['area-assignments'] as const,
    list: (userId?: string) => ['area-assignments', 'list', userId ?? ''] as const,
  },
};
