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
