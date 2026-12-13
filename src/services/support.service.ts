import { safeId } from '@/lib/http/api-client';
import type {
  Answer,
  AnswerInput,
  Category,
  CategoryInput,
  Question,
  QuestionInput,
  QuestionStatusInput,
} from '@/types/api';
import { http } from './http';

export const categoriesService = {
  list: (signal?: AbortSignal) => http.get<Category[]>('/contacts/categories', signal),
  create: (body: CategoryInput) => http.post<Category>('/contacts/categories', body),
  update: (id: string, body: CategoryInput) =>
    http.put<Category>(`/contacts/categories/${safeId(id)}`, body),
  /** All-or-nothing: the server refuses (409) if any category is still used by a question. */
  removeMany: (ids: string[]) => http.post<number>('/contacts/categories/bulk-delete', { ids }),
};

export const questionsService = {
  /** The backend filters by category through a dedicated path, not a query parameter. */
  list: (categoryId?: string, signal?: AbortSignal) =>
    http.get<Question[]>(
      categoryId ? `/contacts/questions/categories/${safeId(categoryId)}` : '/contacts/questions',
      signal,
    ),
  get: (id: string, signal?: AbortSignal) =>
    http.get<Question>(`/contacts/questions/${safeId(id)}`, signal),
  create: (body: QuestionInput) => http.post<Question>('/contacts/questions', body),
  update: (id: string, body: QuestionInput) =>
    http.put<Question>(`/contacts/questions/${safeId(id)}`, body),
  updateStatus: (id: string, body: QuestionStatusInput) =>
    http.put<Question>(`/contacts/questions/${safeId(id)}/status`, body),
  remove: (id: string) => http.remove(`/contacts/questions/${safeId(id)}`),
};

export const answersService = {
  listByQuestion: (questionId: string, signal?: AbortSignal) =>
    http.get<Answer[]>(`/contacts/questions/${safeId(questionId)}/answers`, signal),
  create: (body: AnswerInput) => http.post<Answer>('/contacts/answers', body),
  update: (id: string, body: AnswerInput) =>
    http.put<Answer>(`/contacts/answers/${safeId(id)}`, body),
  remove: (id: string) => http.remove(`/contacts/answers/${safeId(id)}`),
};
