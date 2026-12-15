import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { questionSchema } from '@/schemas/bank';
import { loadBank, parseBank } from '@/repositories/bankRepository';

const json = (name: string) =>
  JSON.parse(readFileSync(new URL('../public/data/' + name + '.json', import.meta.url), 'utf8'));
const bank = () =>
  parseBank(
    json('questions'),
    json('categories'),
    json('critical_questions'),
    json('bank-metadata'),
  );

describe('ngân hàng 2025', () => {
  it('giữ đủ câu, chương và danh sách điểm liệt', () => {
    const data = bank();
    expect(data.questions.getAll()).toHaveLength(600);
    expect(data.categories.getAll().map((c) => data.questions.getByCategory(c.id).length)).toEqual([
      180, 25, 58, 37, 185, 115,
    ]);
    expect(data.categories.getById(5)?.startId).toBe(301);
    expect(data.questions.getCritical().map((q) => q.id)).toEqual(data.critical.questionIds);
    expect(data.critical.count).toBe(60);
  });
  it('tìm kiếm có dấu, không dấu và theo ID', () => {
    const { questions } = bank();
    expect(questions.search('Câu 362').map((q) => q.id)).toEqual([362]);
    expect(questions.search('BIEN nao bao hieu "duong hai chieu"?').map((q) => q.id)).toEqual([
      389, 396,
    ]);
    expect(questions.search('đường hai chiều')).toEqual(questions.search('duong hai chieu'));
    expect(questions.getById(601)).toBeUndefined();
  });
  it('giữ đủ 7 cặp câu cùng văn bản với ảnh riêng', () => {
    const { questions } = bank();
    for (const [a, b] of [
      [389, 396],
      [392, 393],
      [395, 397],
      [419, 420],
      [462, 463],
      [480, 481],
      [567, 568],
    ]) {
      expect(questions.getById(a)?.question).toBe(questions.getById(b)?.question);
      expect(questions.getById(a)?.images).not.toEqual(questions.getById(b)?.images);
    }
  });
  it('kiểm tra liên kết 319 ảnh và hỗ trợ base path', () => {
    const { questions } = bank();
    const paths = questions.getAll().flatMap((q) => q.images);
    expect(paths).toHaveLength(319);
    expect(readdirSync(new URL('../public/assets/questions/', import.meta.url)).sort()).toEqual(
      paths.map((p) => p.split('/').at(-1)).sort(),
    );
    expect(questions.imageUrl('assets/questions/q362-1.png', '/thib/')).toBe(
      '/thib/assets/questions/q362-1.png',
    );
    expect(questions.getImageLabel('assets/questions/q362-1.png')).toBe('1');
    expect(() => questions.imageUrl('../outside.png')).toThrow();
  });
  it('từ chối phương án đảo thứ tự, khóa sai và đường dẫn gắn sai câu', () => {
    const q = bank().questions.getById(301)!;
    expect(questionSchema.safeParse({ ...q, options: [...q.options].reverse() }).success).toBe(
      false,
    );
    expect(questionSchema.safeParse({ ...q, correctAnswerIds: [9] }).success).toBe(false);
    expect(
      questionSchema.safeParse({ ...q, images: ['assets/questions/q362-1.png'] }).success,
    ).toBe(false);
  });
  it('từ chối danh sách chương hoặc cờ điểm liệt thay đổi', () => {
    const raw = bank();
    expect(() =>
      parseBank(
        raw.questions.getAll().map((q) => (q.id === 19 ? { ...q, isCritical: false } : q)),
        raw.categories.getAll(),
        raw.critical,
        json('bank-metadata'),
      ),
    ).toThrow(/điểm liệt/);
  });
  it('báo lỗi HTTP khi thiếu JSON', async () => {
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 404 }));
    try {
      await expect(loadBank()).rejects.toThrow(/HTTP 404/);
    } finally {
      fetch.mockRestore();
    }
  });
});
