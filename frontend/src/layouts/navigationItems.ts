import {
  Bookmark,
  BookOpen,
  ChartNoAxesCombined,
  CircleX,
  ClipboardCheck,
  History,
  House,
  Pencil,
  Settings,
  Shuffle,
  TriangleAlert,
} from 'lucide-react';

export const navigationGroups = [
  { title: 'Tổng quan', items: [{ to: '/', title: 'Trang chủ', Icon: House }] },
  {
    title: 'Học tập',
    items: [
      { to: '/questions', title: 'Ngân hàng câu hỏi', Icon: BookOpen },
      { to: '/practice', title: 'Ôn tập', Icon: Pencil },
      { to: '/critical-questions', title: 'Câu điểm liệt', Icon: TriangleAlert },
      { to: '/wrong-questions', title: 'Câu trả lời sai', Icon: CircleX },
      { to: '/bookmarks', title: 'Đánh dấu', Icon: Bookmark },
    ],
  },
  {
    title: 'Thi thử',
    items: [
      { to: '/exam/random', title: 'Đề ngẫu nhiên', Icon: Shuffle },
      { to: '/exam/official', title: 'Thi thử hạng B', Icon: ClipboardCheck },
      { to: '/history', title: 'Lịch sử thi', Icon: History },
    ],
  },
  {
    title: 'Cá nhân',
    items: [
      { to: '/statistics', title: 'Thống kê', Icon: ChartNoAxesCombined },
      { to: '/settings', title: 'Cài đặt', Icon: Settings },
    ],
  },
];

export function isCurrent(path: string, target: string) {
  return path === target || (target === '/practice' && path.startsWith('/practice/'));
}
