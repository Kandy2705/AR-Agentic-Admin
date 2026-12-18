/**
 * Wire DTOs (Data Transfer Objects) — verified against Kandy2705/CO4029_BE `API/Contracts`.
 * Keep underscore field names exactly as the backend serializes them.
 */

export type Role = 'Customer' | 'Employee' | 'Admin';
export const ROLES: readonly Role[] = ['Customer', 'Employee', 'Admin'];

export interface User {
  id: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  birthday: string | null;
  gender: string | null;
  role: Role | null;
  isActive: boolean;
  /** Signed link to the profile picture (valid one day); null or absent without one. */
  avatarUrl?: string | null;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: string | null;
}

export interface Building {
  id: string | null;
  name: string | null;
  content: string | null;
  latitude: number | null;
  longitude: number | null;
  /** Campus the building belongs to; absent on backends without multi-campus support. */
  campusId?: string | null;
  campusName?: string | null;
}

/**
 * A campus. Its origin (lat/lon/alt) is the reference point the mobile app uses for
 * ECEF → ENU conversion of every GPS position on that campus.
 */
export interface Campus {
  id: string | null;
  name: string | null;
  address: string | null;
  originLatitude: number;
  originLongitude: number;
  originAltitude: number | null;
  radiusMeters: number | null;
  buildingCount: number;
}

/** A gate / destination point of a building; the app guides users to the nearest one. */
export interface Entrance {
  id: string | null;
  buildingId: string | null;
  name: string | null;
  latitude: number;
  longitude: number;
  isPrimary: boolean;
  sortOrder: number;
}

export interface Floor {
  id: string | null;
  buildingId: string | null;
  floorNumber: number;
  name: string | null;
  floorPlanUrl: string | null;
  sourceUrl: string | null;
  verified: boolean;
}

export interface Room {
  id: string | null;
  floorId: string | null;
  roomCode: string | null;
  name: string | null;
  description: string | null;
  roomType: string | null;
  localX: number | null;
  localY: number | null;
  localZ: number | null;
  sourceUrl: string | null;
  verified: boolean;
}

export interface Category {
  id: string | null;
  name: string | null;
  description: string | null;
  /** Smaller numbers are listed first. */
  displayOrder: number;
  /** Inactive categories stay on old questions but cannot receive new ones. */
  isActive: boolean;
}

export interface CategoryInput {
  name: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
}

/** Processing status of a support question, set by staff. */
export type QuestionStatus = 'Pending' | 'InProgress' | 'Resolved';

export const QUESTION_STATUSES: readonly QuestionStatus[] = ['Pending', 'InProgress', 'Resolved'];

export interface QuestionStatusInput {
  status: QuestionStatus;
  /** Internal note; an empty string clears it. */
  note: string;
}

export interface Question {
  id: string | null;
  content: string | null;
  name: string | null;
  email: string | null;
  createDate: string | null;
  categoryId: string | null;
  userId: string | null;
  /** Missing only on rows from an older backend; treat as Pending. */
  status?: QuestionStatus | null;
  note?: string | null;
}

export interface Answer {
  id: string | null;
  content: string | null;
  createDate: string | null;
  questionId: string | null;
  userId: string | null;
}

/** A conversation. */
export interface History {
  id: string | null;
  header: string | null;
  create_date: string | null;
  userId: string | null;
}

/** A single chat message inside a conversation. */
export interface Chatbox {
  id: string | null;
  content: string | null;
  contact_time: string | null;
  contact_person: string | null;
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface DashboardSummary {
  totalUsers: number;
  activeUsers: number;
  disabledUsers: number;
  totalBuildings: number;
  totalQuestions: number;
  totalAnswers: number;
  totalCategories: number;
  totalHistories: number;
  totalChatboxes: number;
}

// ---- Request payloads -------------------------------------------------------

export interface UserUpdate {
  name: string;
  phone: string;
  /** `null` keeps the current value on this backend. */
  birthday: string | null;
  gender: string;
  role?: Role;
}

export type ProfileUpdate = Omit<UserUpdate, 'role'>;

export interface UserListParams {
  page: number;
  pageSize: number;
  search?: string;
  role?: Role | '';
  isActive?: boolean | '';
}

export interface BuildingInput {
  name: string;
  content: string;
  latitude: number | null;
  longitude: number | null;
  /** Campus id; `""` detaches the building, `null`/missing keeps its current campus (API rule). */
  campusId?: string | null;
}

/** Optional numbers are omitted (not sent as `null`) when left empty. */
export interface CampusInput {
  name: string;
  address: string | null;
  originLatitude: number;
  originLongitude: number;
  originAltitude?: number;
  radiusMeters?: number;
}

export interface EntranceInput {
  name: string;
  latitude: number;
  longitude: number;
  isPrimary?: boolean;
  sortOrder?: number;
}

export interface FloorInput {
  floorNumber: number;
  name: string | null;
  floorPlanUrl: string | null;
  sourceUrl: string | null;
  verified: boolean;
}

export interface RoomInput {
  roomCode: string;
  name: string | null;
  description: string | null;
  roomType: string | null;
  localX: number | null;
  localY: number | null;
  localZ: number | null;
  sourceUrl: string | null;
  verified: boolean;
}

export interface QuestionInput {
  content: string;
  name: string;
  email: string;
  createDate: string | null;
  categoryId: string | null;
  userId: string | null;
}

/** Note: request uses `createdDate`, response uses `createDate`. */
export interface AnswerInput {
  content: string;
  createdDate: string | null;
  questionId: string;
  userId: string | null;
}

export interface HistoryListParams {
  page: number;
  pageSize: number;
  userId?: string;
  fromDate?: string;
  toDate?: string;
}

export interface PasswordChange {
  email: string;
  oldPassword: string;
  newPassword: string;
  otpCode: string;
}

// ---- Gap features (docs/GAP_FEATURES_CONTRACT.md in the backend repo) ----------

export const PLATFORMS = ['Android', 'iOS', 'Editor', 'Web', 'Other'] as const;
export type Platform = (typeof PLATFORMS)[number];

/** `{ key, count }` buckets used by the summary endpoints. */
export interface KeyCount {
  key: string;
  count: number;
}

/** Optional ISO date-time range; the server defaults to the last 30 days. */
export interface DateRangeParams {
  from?: string;
  to?: string;
}

export interface PageParams {
  page: number;
  pageSize: number;
}

// Statistics & navigation logs

export const NAVIGATION_EVENT_TYPES = [
  'Search',
  'NavigationStart',
  'NavigationArrive',
  'NavigationCancel',
] as const;
export type NavigationEventType = (typeof NAVIGATION_EVENT_TYPES)[number];

export interface NavigationStatisticsParams extends DateRangeParams {
  campusId?: string;
  buildingId?: string;
  platform?: Platform | '';
}

export interface TopDestination {
  buildingId: string | null;
  destinationName: string;
  searches: number;
  navigations: number;
  arrivals: number;
}

export interface NavigationStatistics {
  from: string;
  to: string;
  totalSearches: number;
  totalNavigations: number;
  totalArrivals: number;
  totalCancellations: number;
  /** arrivals / navigations (0..1). */
  arrivalRate: number;
  uniqueUsers: number;
  guestSessions: number;
  topDestinations: TopDestination[];
  topQueries: { query: string; count: number }[];
  byDay: { date: string; searches: number; navigations: number; arrivals: number }[];
  byHour: { hour: number; count: number }[];
  byPlatform: { platform: string; count: number }[];
}

export interface NavigationLogParams extends PageParams, DateRangeParams {
  userId?: string;
  eventType?: NavigationEventType | '';
  buildingId?: string;
}

export interface NavigationLog {
  id: string;
  eventType: NavigationEventType;
  sessionId?: string | null;
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  isGuest: boolean;
  buildingId?: string | null;
  buildingName?: string | null;
  roomId?: string | null;
  destinationName: string;
  query?: string | null;
  platform: string;
  distanceMeters?: number | null;
  durationSeconds?: number | null;
  createdAt: string;
}

// Error log

export const ERROR_SOURCES = ['App', 'Api', 'Assistant', 'Admin'] as const;
export type ErrorSource = (typeof ERROR_SOURCES)[number];
export const ERROR_LEVELS = ['Warning', 'Error', 'Fatal'] as const;
export type ErrorLevel = (typeof ERROR_LEVELS)[number];

export interface ErrorLogParams extends PageParams, DateRangeParams {
  source?: ErrorSource | '';
  level?: ErrorLevel | '';
  resolved?: boolean | '';
  search?: string;
}

export interface ErrorLog {
  id: string;
  source: ErrorSource;
  level: ErrorLevel;
  message: string;
  /** Stack trace — plain text, never HTML. */
  detail?: string | null;
  context?: string | null;
  userId?: string | null;
  userEmail?: string | null;
  platform: string;
  appVersion?: string | null;
  resolved: boolean;
  resolvedAt?: string | null;
  resolvedByName?: string | null;
  adminNote?: string | null;
  createdAt: string;
}

export interface ErrorLogSummary {
  total: number;
  unresolved: number;
  bySource: KeyCount[];
  byLevel: KeyCount[];
  byDay: { date: string; count: number }[];
}

export interface ErrorLogUpdate {
  resolved: boolean;
  adminNote?: string;
}

// Feedback

export const FEEDBACK_CATEGORIES = ['Navigation', 'Assistant', 'Content', 'App', 'Other'] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];
export const FEEDBACK_STATUSES = ['New', 'Reviewed', 'Resolved'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export interface FeedbackParams extends PageParams, DateRangeParams {
  status?: FeedbackStatus | '';
  category?: FeedbackCategory | '';
  rating?: number | '';
}

export interface Feedback {
  id: string;
  rating: number;
  category: FeedbackCategory;
  content?: string | null;
  buildingId?: string | null;
  buildingName?: string | null;
  platform: string;
  status: FeedbackStatus;
  adminNote?: string | null;
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  isGuest: boolean;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface FeedbackSummary {
  total: number;
  averageRating: number;
  newCount: number;
  byRating: { rating: number; count: number }[];
  byCategory: KeyCount[];
}

export interface FeedbackUpdate {
  status: FeedbackStatus;
  adminNote?: string;
}

// Events

export const EVENT_STATUSES = ['Draft', 'PendingReview', 'Published', 'Rejected'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export interface EventListParams extends DateRangeParams {
  status?: EventStatus | '';
  buildingId?: string;
}

export interface CampusEvent {
  id: string;
  title: string;
  description?: string | null;
  buildingId: string;
  buildingName?: string | null;
  roomId?: string | null;
  roomCode?: string | null;
  locationNote?: string | null;
  startTime: string;
  endTime: string;
  status: EventStatus;
  isHappeningNow: boolean;
  createdByName?: string | null;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampusEventInput {
  title: string;
  description?: string | null;
  buildingId: string;
  roomId?: string | null;
  locationNote?: string | null;
  startTime: string;
  endTime: string;
  /** Admin only, on create: publish immediately. */
  publish?: boolean;
}

/** Body of `/events/{id}/review` and `/change-requests/{id}/review`. */
export interface ReviewInput {
  approve: boolean;
  /** Required when rejecting. */
  note?: string;
}

// Change requests (review before publishing)

export const CHANGE_REQUEST_STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'] as const;
export type ChangeRequestStatus = (typeof CHANGE_REQUEST_STATUSES)[number];

/** Proposed building values; an omitted field is unchanged. */
export interface BuildingChangePayload {
  name?: string | null;
  content?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  campusId?: string | null;
}

export interface ChangeRequest {
  id: string;
  entityType: 'Building';
  entityId?: string | null;
  entityName?: string | null;
  action: 'Create' | 'Update';
  payload: BuildingChangePayload;
  previous?: BuildingChangePayload | null;
  status: ChangeRequestStatus;
  requestedById: string;
  requestedByName?: string | null;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  createdAt: string;
}

/** POST/PUT /buildings: Admin writes apply directly; an Employee's become a change request (202). */
export type BuildingSaveResult =
  { kind: 'saved'; building: Building } | { kind: 'change-request'; request: ChangeRequest };

// Area assignments

export interface MyAreas {
  isAdmin: boolean;
  campusIds: string[];
  buildingIds: string[];
}

export interface AreaAssignment {
  id: string;
  userId: string;
  userName?: string | null;
  userEmail?: string | null;
  campusId?: string | null;
  campusName?: string | null;
  buildingId?: string | null;
  buildingName?: string | null;
  createdAt: string;
}

/** Exactly one of `campusId` / `buildingId`. */
export interface AreaAssignmentInput {
  userId: string;
  campusId?: string;
  buildingId?: string;
}

// ---- Assistant monitor (GET /admin/chatbot/status) -------------------------------------

/**
 * Who wrote a reply: the language model, BM25 (fallback), the guide text, the directions rule ("chỉ đường tới …",
 * answered with a button in the app), or the service failed.
 */
export const CHATBOT_OUTCOMES = ['model', 'bm25', 'guide', 'navigation', 'error'] as const;
export type ChatbotOutcome = (typeof CHATBOT_OUTCOMES)[number];

/** Groq rate-limit headers of the latest call: requests per day and tokens per minute. */
export interface ChatbotRateLimit {
  requests_limit: number | string | null;
  requests_remaining: number | string | null;
  requests_reset: string | null;
  tokens_limit: number | string | null;
  tokens_remaining: number | string | null;
  tokens_reset: string | null;
  updated_at: string;
}

export interface ChatbotDay extends Record<ChatbotOutcome, number> {
  date: string;
  questions: number;
  llm_tokens: number;
  embedding_tokens: number;
}

/** The assistant service's own `/stats` body (snake_case), counted since it last started. */
export interface ChatbotStats {
  started_at: string;
  now: string;
  config: {
    llm_model: string;
    embedding_model: string;
    top_k: number;
    min_similarity: number;
    rrf_k: number;
    llm_timeout: number;
    embedding_timeout: number;
    cache_seconds: number;
    items: number;
  };
  llm: {
    key_set: boolean;
    last_ok: string | null;
    last_error: string | null;
    calls: number;
    failures: number;
    prompt_tokens: number;
    completion_tokens: number;
    rate_limit: ChatbotRateLimit | null;
  };
  embedding: {
    key_set: boolean;
    cached: number;
    last_ok: string | null;
    last_error: string | null;
    calls: number;
    tokens: number;
    last_top_similarity?: number[];
    last_matches?: number;
  };
  answers: Record<ChatbotOutcome, number> & { questions: number };
  latency_ms: {
    count: number;
    avg: number | null;
    p50: number | null;
    p95: number | null;
    max: number | null;
  };
  daily: ChatbotDay[];
}

export interface ChatbotStatus {
  configured: boolean;
  reachable: boolean;
  error: string | null;
  stats: ChatbotStats | null;
}
