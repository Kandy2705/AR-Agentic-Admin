import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/services/query-keys';
import { answersService, categoriesService, questionsService } from '@/services/support.service';
import type { AnswerInput, CategoryInput, QuestionInput, QuestionStatusInput } from '@/types/api';

// ---- Categories ---------------------------------------------------------------

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: ({ signal }) => categoriesService.list(signal),
  });
}

function useInvalidate() {
  const queryClient = useQueryClient();
  return (...keys: readonly (readonly unknown[])[]) => {
    for (const queryKey of [...keys, queryKeys.dashboard]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  };
}

export function useSaveCategory() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: CategoryInput }) =>
      id ? categoriesService.update(id, body) : categoriesService.create(body),
    onSuccess: () => invalidate(queryKeys.categories.all),
  });
}

/** Deletes one or several categories at once (nothing is deleted if one is still in use). */
export function useDeleteCategories() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: categoriesService.removeMany,
    onSuccess: () => invalidate(queryKeys.categories.all, ['questions', 'list']),
  });
}

// ---- Questions ----------------------------------------------------------------

/** `categoryId = ''` loads every question. */
export function useQuestions(categoryId: string) {
  return useQuery({
    queryKey: queryKeys.questions.list(categoryId),
    queryFn: ({ signal }) => questionsService.list(categoryId || undefined, signal),
  });
}

export function useQuestion(id: string) {
  return useQuery({
    queryKey: queryKeys.questions.detail(id),
    queryFn: ({ signal }) => questionsService.get(id, signal),
  });
}

export function useSaveQuestion() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: QuestionInput }) =>
      id ? questionsService.update(id, body) : questionsService.create(body),
    onSuccess: () => invalidate(queryKeys.questions.all),
  });
}

export function useUpdateQuestionStatus(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: QuestionStatusInput) => questionsService.updateStatus(id, body),
    onSuccess: () => invalidate(queryKeys.questions.all),
  });
}

/** Only lists are refreshed: refetching the deleted question's detail would just 404. */
export function useDeleteQuestion() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: questionsService.remove,
    onSuccess: () => invalidate(['questions', 'list']),
  });
}

// ---- Answers ------------------------------------------------------------------

export function useAnswers(questionId: string) {
  return useQuery({
    queryKey: queryKeys.questions.answers(questionId),
    queryFn: ({ signal }) => answersService.listByQuestion(questionId, signal),
  });
}

export function useSaveAnswer(questionId: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: AnswerInput }) =>
      id ? answersService.update(id, body) : answersService.create(body),
    onSuccess: () => invalidate(queryKeys.questions.answers(questionId)),
  });
}

export function useDeleteAnswer(questionId: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: answersService.remove,
    onSuccess: () => invalidate(queryKeys.questions.answers(questionId)),
  });
}
