import type { BankMetadata, CategoryId, Question } from '@/types/bank';
import { normalizeSearch } from '@/utils/search';

export class QuestionRepository {
  readonly #byId: ReadonlyMap<number, Question>;
  readonly #search: ReadonlyMap<number, string>;

  constructor(
    private readonly questions: readonly Question[],
    private readonly metadata: BankMetadata,
  ) {
    this.#byId = new Map(questions.map((q) => [q.id, q]));
    this.#search = new Map(questions.map((q) => [q.id, normalizeSearch(q.question)]));
  }

  getAll() {
    return this.questions;
  }
  getById(id: number) {
    return this.#byId.get(id);
  }
  getByCategory(id: CategoryId) {
    return this.questions.filter((q) => q.categoryId === id);
  }
  getCritical() {
    return this.questions.filter((q) => q.isCritical);
  }
  getImageLabel(path: string) {
    return this.metadata.labels[path];
  }

  imageSources(question: Question) {
    return question.images.map((path) => ({
      path,
      url: this.imageUrl(path),
      label: this.getImageLabel(path),
      dimensions: this.metadata.dimensions?.[path],
    }));
  }

  search(input: string) {
    const query = normalizeSearch(input);
    const id = /^(?:cau\s*)?(\d+)$/.exec(query)?.[1];
    const direct = id === undefined ? undefined : this.getById(Number(id));
    return !query
      ? this.getAll()
      : id !== undefined
        ? direct
          ? [direct]
          : []
        : this.questions.filter((q) => this.#search.get(q.id)?.includes(query));
  }

  imageUrl(path: string, base = import.meta.env.BASE_URL) {
    if (!/^assets\/questions\/q\d{3}-[1-9]\d*\.(?:jpg|png)$/.test(path))
      throw new Error('Đường dẫn ảnh không hợp lệ.');
    return base.replace(/\/$/, '') + '/' + path;
  }
}
