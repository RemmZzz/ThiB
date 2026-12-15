import { z } from 'zod';
import { categorySchema, criticalSchema, metadataSchema, questionSchema } from '@/schemas/bank';
import { QuestionRepository } from './QuestionRepository';
import { CategoryRepository } from './CategoryRepository';

const sizes = [180, 25, 58, 37, 185, 115] as const;

export function parseBank(
  rawQuestions: unknown,
  rawCategories: unknown,
  rawCritical: unknown,
  rawMetadata: unknown,
) {
  const questions = z.array(questionSchema).length(600).parse(rawQuestions);
  const categories = z.array(categorySchema).length(6).parse(rawCategories);
  const critical = criticalSchema.parse(rawCritical);
  const metadata = metadataSchema.parse(rawMetadata);
  const criticalIds = new Set(critical.questionIds);
  if (
    categories.some(
      (category, i) =>
        category.id !== i + 1 ||
        category.count !== sizes[i] ||
        category.startId !== (i ? categories[i - 1].endId + 1 : 1),
    ) ||
    questions.some((q, i) => {
      const category = categories[q.categoryId - 1];
      return (
        q.id !== i + 1 ||
        q.id < category.startId ||
        q.id > category.endId ||
        q.isCritical !== criticalIds.has(q.id)
      );
    })
  )
    throw new Error('ID, chương hoặc danh sách câu điểm liệt không khớp.');

  const imagePaths = questions.flatMap((q) => q.images);
  if (
    imagePaths.length !== 319 ||
    new Set(imagePaths).size !== 319 ||
    Object.keys(metadata.labels).some((path) => !imagePaths.includes(path)) ||
    (metadata.dimensions !== undefined &&
      (Object.keys(metadata.dimensions).length !== imagePaths.length ||
        imagePaths.some((path) => !Object.hasOwn(metadata.dimensions ?? {}, path))))
  ) {
    throw new Error('Danh sách hình minh họa không khớp.');
  }
  return {
    questions: new QuestionRepository(questions, metadata),
    categories: new CategoryRepository(categories),
    critical,
    version: metadata.bankVersion,
  };
}

export type QuestionBank = ReturnType<typeof parseBank>;

export async function loadBank(signal?: AbortSignal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  else signal?.addEventListener('abort', cancel, { once: true });
  const timeout = setTimeout(cancel, 15000);
  try {
    const raw = await Promise.all(
      ['questions', 'categories', 'critical_questions', 'bank-metadata'].map(async (name) => {
        let response: Response;
        try {
          response = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`, {
            signal: controller.signal,
          });
        } catch (cause) {
          throw new Error(
            'Không tải được dữ liệu. Kiểm tra kết nối hoặc gói ngoại tuyến rồi thử lại.',
            { cause },
          );
        }
        if (!response.ok) throw new Error(`Không tải được ${name}.json (HTTP ${response.status}).`);
        try {
          const value: unknown = await response.json();
          return value;
        } catch (error) {
          throw new Error('Tệp dữ liệu ' + name + '.json không đọc được.', { cause: error });
        }
      }),
    );
    return parseBank(raw[0], raw[1], raw[2], raw[3]);
  } catch (error) {
    if (error instanceof z.ZodError)
      throw new Error('Dữ liệu ngân hàng câu hỏi không đúng cấu trúc.', { cause: error });
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
    cancel();
  }
}
