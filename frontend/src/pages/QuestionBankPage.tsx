import { useEffect, useRef } from 'react';
import { AppLink, navigate, useLocation } from '@/app/navigation';
import { QuestionCard } from '@/components/questions/QuestionComponents';
import {
  Card,
  Button,
  EmptyState,
  Pagination,
  ProgressBar,
  SearchInput,
  Select,
} from '@/components/ui/Primitives';
import { PageHeading } from '@/components/ui/PageHeading';
import { useBank } from '@/features/bank/bankContext';
import { useBookmarkStore, useProgressStore } from '@/stores/learningStore';
import { filterQuestions, learningFilters } from '@/engines/questionFiltering';
import type { QuestionView } from '@/engines/questionFiltering';
import { learningStatus, summarizeEntries } from '@/engines/progressSummary';
import { formatDateTime, practiceHref } from '@/features/practice/practiceRoutes';

const texts = {
  questions: ['Ngân hàng câu hỏi', 'Tìm và tra cứu câu hỏi trong bộ 600 câu năm 2025.'],
  critical: ['Câu điểm liệt', '60 câu về tình huống mất an toàn giao thông nghiêm trọng.'],
  wrong: ['Câu trả lời sai', 'Xem câu từng sai và những câu hiện cần ôn lại.'],
  bookmarks: ['Đánh dấu', 'Tra cứu các câu đã đánh dấu.'],
} as const;

export default function QuestionBankPage({ kind }: { kind: QuestionView }) {
  const bank = useBank();
  const { pathname, params } = useLocation();
  const progress = useProgressStore();
  const { bookmarks, toggleBookmark } = useBookmarkStore();
  const search = params.get('q') ?? '';
  const category = bank.categories.getById(Number(params.get('category')));
  const criticalOnly = params.get('critical');
  const studied = params.get('studied');
  const focusSearch = params.get('focus') === 'search';
  const searchRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (focusSearch) searchRef.current?.querySelector('input')?.focus();
  }, [focusSearch]);

  const filtered = filterQuestions(bank.questions, kind, params, progress, bookmarks);
  const totalPages = Math.ceil(filtered.length / 6);
  const page = Math.max(1, Math.min(totalPages || 1, Math.floor(Number(params.get('page'))) || 1));
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.delete('focus');
    if (key !== 'page') {
      next.delete('questionId');
      next.delete('page');
    }
    if (value) next.set(key, value);
    else next.delete(key);
    navigate(pathname + (next.size ? '?' + next : ''), { replace: true, scroll: false });
    if (key === 'page') summaryRef.current?.focus();
  };
  const critical = summarizeEntries(
    bank.critical.questionIds.flatMap((id) => (progress[id] ? [progress[id]] : [])),
  );
  const hasFilters = [
    'q',
    'category',
    'critical',
    'studied',
    'bookmarked',
    'questionId',
    'sort',
  ].some((key) => params.has(key));
  return (
    <>
      <PageHeading title={texts[kind][0]}>{texts[kind][1]}</PageHeading>
      <div className="stack">
        {kind === 'critical' && (
          <Card className="stack">
            <h2>
              Đã nắm vững {critical.masteredCount}/{bank.critical.count} câu
            </h2>
            <ProgressBar
              label="Câu điểm liệt đã nắm vững"
              value={critical.masteredCount}
              max={bank.critical.count}
            />
            <p>
              {critical.studied} đã học · {bank.critical.count - critical.studied} chưa học ·{' '}
              {critical.reviewCount} cần ôn lại
            </p>
            <small>Trả lời đúng hai lần liên tiếp để đánh dấu đã nắm vững.</small>
            <div className="row">
              <AppLink className="button primary" to={practiceHref({ kind: 'critical' })}>
                Ôn cả 60 câu
              </AppLink>
              <AppLink className="button secondary" to="/practice?scope=critical&order=random">
                Ôn ngẫu nhiên
              </AppLink>
              <AppLink
                className="button secondary"
                to={practiceHref({ kind: 'critical', learning: 'unstudied' })}
              >
                Ôn câu chưa học
              </AppLink>
              <AppLink
                className="button secondary"
                to={practiceHref({ kind: 'critical', learning: 'unmastered' })}
              >
                Ôn câu chưa nắm vững
              </AppLink>
              <AppLink
                className="button secondary"
                to={practiceHref({ kind: 'critical', learning: 'wrong' })}
              >
                Ôn câu từng sai
              </AppLink>
            </div>
          </Card>
        )}
        {kind === 'wrong' && (
          <div className="row">
            <AppLink className="button primary" to={practiceHref({ kind: 'wrong' })}>
              Ôn tất cả câu từng sai
            </AppLink>
            <AppLink className="button secondary" to={practiceHref({ kind: 'review-needed' })}>
              Ôn câu cần ôn lại
            </AppLink>
          </div>
        )}
        {kind === 'bookmarks' && (
          <div className="row">
            <AppLink className="button primary" to={practiceHref({ kind: 'bookmarks' })}>
              Ôn câu đã đánh dấu
            </AppLink>
            <AppLink className="button secondary" to="/practice?scope=bookmarks&order=random">
              Ôn ngẫu nhiên
            </AppLink>
          </div>
        )}
        <form
          ref={searchRef}
          className="card fields four"
          role="search"
          aria-label="Lọc câu hỏi"
          onSubmit={(event) => event.preventDefault()}
        >
          <SearchInput
            value={search}
            placeholder="Số câu hoặc từ khóa"
            onChange={(e) => change('q', e.target.value)}
          />
          <Select
            label="Chương"
            value={category?.id ?? ''}
            onChange={(e) => change('category', e.target.value)}
          >
            <option value="">Tất cả chương</option>
            {bank.categories.getAll().map((c) => (
              <option value={c.id} key={c.id}>
                {c.id}. {c.name}
              </option>
            ))}
          </Select>
          {kind !== 'critical' && (
            <Select
              label="Điểm liệt"
              value={['yes', 'no'].includes(criticalOnly ?? '') ? criticalOnly! : ''}
              onChange={(e) => change('critical', e.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="yes">Câu điểm liệt</option>
              <option value="no">Câu thường</option>
            </Select>
          )}
          <Select
            label="Trạng thái học"
            value={learningFilters.some(([key]) => key === studied) ? (studied ?? '') : ''}
            onChange={(e) => change('studied', e.target.value)}
          >
            <option value="">Tất cả</option>
            {learningFilters.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
          {kind !== 'bookmarks' && (
            <Select
              label="Đánh dấu"
              value={params.get('bookmarked') ?? ''}
              onChange={(e) => change('bookmarked', e.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="yes">Đã đánh dấu</option>
              <option value="no">Chưa đánh dấu</option>
            </Select>
          )}
          {(kind === 'wrong' || kind === 'bookmarks') && (
            <Select
              label="Sắp xếp"
              value={params.get('sort') === 'recent' ? 'recent' : ''}
              onChange={(e) => change('sort', e.target.value)}
            >
              <option value="">{kind === 'wrong' ? 'Số lần sai' : 'ID câu hỏi'}</option>
              <option value="recent">
                {kind === 'wrong' ? 'Trả lời gần nhất' : 'Đánh dấu gần nhất'}
              </option>
            </Select>
          )}
          {hasFilters && (
            <div className="row">
              {search && (
                <Button
                  onClick={() => {
                    change('q', '');
                    searchRef.current?.querySelector('input')?.focus();
                  }}
                >
                  Xóa tìm kiếm
                </Button>
              )}
              <Button
                onClick={() => {
                  navigate(pathname, { replace: true, scroll: false });
                  searchRef.current?.querySelector('input')?.focus();
                }}
              >
                Đặt lại bộ lọc
              </Button>
            </div>
          )}
        </form>
        <p className="muted small" role="status" ref={summaryRef} tabIndex={-1}>
          {filtered.length} câu hỏi
          {filtered.length > 0 && ` · Trang ${page}/${totalPages}`}
        </p>
        {filtered.length ? (
          <>
            {filtered.slice((page - 1) * 6, page * 6).map((q) => {
              const learned = progress[q.id];
              return (
                <QuestionCard
                  key={q.id}
                  question={q}
                  images={bank.questions.imageSources(q)}
                  categoryName={bank.categories.getById(q.categoryId)?.name}
                  bookmarked={!!bookmarks[q.id]}
                  onBookmark={() => {
                    if (kind === 'bookmarks') summaryRef.current?.focus({ preventScroll: true });
                    void toggleBookmark(q.id);
                  }}
                  showProgress={
                    kind === 'wrong' && learned?.lastOutcome === 'correct'
                      ? 'Đã khắc phục'
                      : learningStatus(learned)
                  }
                  details={
                    kind === 'wrong' &&
                    learned && (
                      <p className="muted small">
                        {learned.wrongCount} lần sai · {learned.correctCount} lần đúng · Gần nhất:{' '}
                        {learned.lastOutcome === 'wrong' ? 'Sai' : 'Đúng'} ·{' '}
                        {formatDateTime(learned.lastAnsweredAt)}
                      </p>
                    )
                  }
                  action={
                    <AppLink
                      className="button secondary"
                      to={practiceHref({ kind: 'question', questionId: q.id })}
                    >
                      Ôn câu này
                    </AppLink>
                  }
                />
              );
            })}
            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={(value) => change('page', String(value))}
            />
          </>
        ) : (
          <EmptyState
            title="Không tìm thấy câu hỏi"
            detail={
              kind === 'wrong'
                ? 'Các câu trả lời sai sẽ xuất hiện khi bạn có dữ liệu ôn tập.'
                : 'Thử điều chỉnh bộ lọc hoặc mở ngân hàng câu hỏi.'
            }
            action={
              <AppLink className="button secondary" to={hasFilters ? pathname : '/questions'}>
                {hasFilters ? 'Xóa bộ lọc' : 'Mở ngân hàng câu hỏi'}
              </AppLink>
            }
          />
        )}
      </div>
    </>
  );
}
