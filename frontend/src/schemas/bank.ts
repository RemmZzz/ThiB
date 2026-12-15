import { z } from 'zod';

const text = z.string().refine((value) => value.trim().length > 0);
const questionId = z.number().int().min(1).max(600);
const categoryId = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);
const optionId = z.number().int().min(1).max(4);
const path = z.string().regex(/^assets\/questions\/q\d{3}-[1-9]\d*\.(?:jpg|png)$/);

export const questionSchema = z
  .strictObject({
    id: questionId,
    categoryId,
    question: text,
    options: z
      .array(z.strictObject({ id: optionId, text }))
      .min(2)
      .max(4),
    correctAnswerIds: z.array(optionId).length(1),
    isCritical: z.boolean(),
    images: z.array(path),
    sourcePages: z.array(z.number().int().min(4).max(186)).min(1),
  })
  .refine((q) => q.options.every((option, i) => option.id === i + 1), {
    path: ['options'],
    message: 'Thứ tự phương án không hợp lệ.',
  })
  .refine((q) => q.options.some((o) => o.id === q.correctAnswerIds[0]), {
    path: ['correctAnswerIds'],
    message: 'Đáp án không thuộc câu.',
  })
  .refine(
    (q) =>
      q.images.every((image, i) =>
        image.startsWith(`assets/questions/q${String(q.id).padStart(3, '0')}-${i + 1}.`),
      ),
    { path: ['images'], message: 'Ảnh không thuộc câu hoặc sai thứ tự.' },
  )
  .refine((q) => q.sourcePages.every((page, i) => !i || page === q.sourcePages[i - 1] + 1), {
    path: ['sourcePages'],
    message: 'Trang nguồn không liên tiếp.',
  });

export const categorySchema = z
  .strictObject({
    id: categoryId,
    startId: questionId,
    endId: questionId,
    count: questionId,
    name: text,
  })
  .refine((c) => c.endId - c.startId + 1 === c.count, {
    path: ['count'],
    message: 'Khoảng ID không khớp số câu.',
  });

export const criticalSchema = z
  .strictObject({
    count: z.literal(60),
    questionIds: z.array(questionId).length(60),
    source: z.strictObject({
      document: text,
      date: z.iso.date(),
      appendix: text,
      url: z.url({ protocol: /^https$/ }),
    }),
  })
  .refine((v) => new Set(v.questionIds).size === v.count, {
    path: ['questionIds'],
    message: 'Trùng ID câu điểm liệt.',
  });

export const metadataSchema = z.strictObject({
  bankVersion: z.string().regex(/^2025:[a-f0-9]{64}$/),
  labels: z.record(path, z.string().min(1)),
  dimensions: z
    .record(
      path,
      z.strictObject({
        width: z.number().int().positive(),
        height: z.number().int().positive(),
      }),
    )
    .optional(),
});
