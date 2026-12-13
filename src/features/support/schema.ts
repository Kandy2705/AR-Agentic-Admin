import { z } from 'zod';
import {
  QUESTION_STATUSES,
  type Answer,
  type AnswerInput,
  type Category,
  type CategoryInput,
  type Question,
  type QuestionInput,
  type QuestionStatus,
  type User,
} from '@/types/api';

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(200),
  description: z.string().trim().max(1000),
  /** Kept as text in the form; must be a whole number ≥ 0. */
  displayOrder: z
    .string()
    .trim()
    .regex(/^\d{1,6}$/, 'Display order must be a whole number from 0.'),
  isActive: z.boolean(),
});
export type CategoryValues = z.infer<typeof categorySchema>;

export const toCategoryForm = (
  category: Category | undefined,
  nextOrder: number,
): CategoryValues => ({
  name: category?.name ?? '',
  description: category?.description ?? '',
  displayOrder: String(category?.displayOrder ?? nextOrder),
  isActive: category?.isActive ?? true,
});

export const toCategoryInput = (values: CategoryValues): CategoryInput => ({
  name: values.name.trim(),
  description: values.description.trim(),
  displayOrder: Number(values.displayOrder),
  isActive: values.isActive,
});

/** English keys for the three processing statuses (translated by `t`). */
export const statusLabel: Record<QuestionStatus, string> = {
  Pending: 'Not processed',
  InProgress: 'Processing',
  Resolved: 'Processed',
};

/** Rows from an older backend have no status yet. */
export const statusOf = (question: Pick<Question, 'status'>): QuestionStatus =>
  question.status && QUESTION_STATUSES.includes(question.status) ? question.status : 'Pending';

export const questionStatusSchema = z.object({
  status: z.enum(['Pending', 'InProgress', 'Resolved']),
  note: z.string().trim().max(2000),
});
export type QuestionStatusValues = z.infer<typeof questionStatusSchema>;

export const questionSchema = z.object({
  content: z.string().trim().min(1, 'Content is required.').max(20000),
  name: z.string().trim().max(200),
  email: z
    .string()
    .trim()
    .max(254)
    .refine(
      (value) => !value || z.email().safeParse(value).success,
      'Enter a valid email address.',
    ),
  categoryId: z.string(),
});
export type QuestionValues = z.infer<typeof questionSchema>;

/** New questions default to the signed-in Admin as author. */
export const toQuestionForm = (question: Question | undefined, me: User): QuestionValues => ({
  content: question?.content ?? '',
  name: question?.name ?? me.name ?? '',
  email: question?.email ?? me.email ?? '',
  categoryId: question?.categoryId ?? '',
});

/** Edits preserve the original timestamp and author. */
export const toQuestionInput = (
  values: QuestionValues,
  question: Question | undefined,
  me: User,
): QuestionInput => ({
  content: values.content.trim(),
  name: values.name.trim(),
  email: values.email.trim(),
  categoryId: values.categoryId || null,
  createDate: question ? question.createDate : new Date().toISOString(),
  userId: question ? question.userId : me.id,
});

export const answerSchema = z.object({
  content: z.string().trim().min(1, 'Content is required.').max(20000),
});
export type AnswerValues = z.infer<typeof answerSchema>;

/** Request field is `createdDate` (response uses `createDate`). Edits keep author/timestamp. */
export const toAnswerInput = (
  values: AnswerValues,
  questionId: string,
  answer: Answer | undefined,
  me: User,
): AnswerInput => ({
  content: values.content.trim(),
  createdDate: answer ? answer.createDate : new Date().toISOString(),
  questionId,
  userId: answer ? answer.userId : me.id,
});
