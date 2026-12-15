import type { Category } from '@/types/bank';

export class CategoryRepository {
  constructor(private readonly categories: readonly Category[]) {}
  getAll() {
    return this.categories;
  }
  getById(id: number) {
    return this.categories.find((c) => c.id === id);
  }
}
