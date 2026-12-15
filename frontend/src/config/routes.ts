const pages = {
  '/': ['dashboard', 'Trang chủ'],
  '/questions': ['questions', 'Ngân hàng câu hỏi'],
  '/practice': ['practice', 'Ôn tập'],
  '/exam/random': ['random', 'Thi ngẫu nhiên'],
  '/exam/official': ['official', 'Thi thử hạng B'],
  '/critical-questions': ['critical', 'Câu điểm liệt'],
  '/wrong-questions': ['wrong', 'Câu trả lời sai'],
  '/bookmarks': ['bookmarks', 'Đánh dấu'],
  '/history': ['history', 'Lịch sử thi'],
  '/statistics': ['statistics', 'Thống kê'],
  '/settings': ['settings', 'Cài đặt'],
} as const;
type RouteId =
  (typeof pages)[keyof typeof pages][0] | 'category' | 'exam' | 'result' | 'missing' | 'invalid';
export type Route = {
  id: RouteId;
  title: string;
  params?: string;
  fallback?: string;
  shell: 'app' | 'exam';
};

export function normalizePathname(pathname: string) {
  return pathname.replace(/\/+$/, '') || '/';
}

export function resolveRoute(pathname: string): Route {
  const path = normalizePathname(pathname);
  if (Object.hasOwn(pages, path)) {
    const [id, title] = pages[path as keyof typeof pages];
    return { id, title, shell: 'app' };
  }
  const category = /^\/practice\/([^/]+)$/.exec(path)?.[1];
  if (category)
    return /^[1-6]$/.test(category)
      ? { id: 'category', title: 'Ôn theo chương', params: category, shell: 'app' }
      : { id: 'invalid', title: 'Chương không hợp lệ', fallback: '/practice', shell: 'app' };
  const exam = /^\/exam\/(session|result)\/([^/]+)$/.exec(path);
  if (exam)
    return /^[a-zA-Z0-9-]{1,80}$/.test(exam[2])
      ? {
          id: exam[1] === 'session' ? 'exam' : 'result',
          title: exam[1] === 'session' ? 'Làm bài' : 'Kết quả bài thi',
          params: exam[2],
          shell: exam[1] === 'session' ? 'exam' : 'app',
        }
      : {
          id: 'invalid',
          title: 'Mã bài thi không hợp lệ',
          fallback: exam[1] === 'session' ? '/exam/random' : '/history',
          shell: 'app',
        };
  return { id: 'missing', title: 'Không tìm thấy trang', shell: 'app' };
}
