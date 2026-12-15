import { useState } from 'react';
import { AppLink, navigate, useLocation } from '@/app/navigation';
import { PageHeading } from '@/components/ui/PageHeading';
import { Card, EmptyState, Input, ProgressBar, Select } from '@/components/ui/Primitives';
import { eligibleQuestions, summarizePractice } from '@/engines/practiceEngine';
import { summarizeProgress } from '@/engines/progressSummary';
import { useBank } from '@/features/bank/bankContext';
import { PracticeStartButton } from '@/features/practice/PracticeStartButton';
import { PracticeSessionView } from '@/features/practice/PracticeSessionView';
import { PracticeSummary } from '@/features/practice/PracticeSummary';
import {
  asPercent,
  formatDateTime,
  practiceHref,
  practiceSessionHref,
  scopeFromUrl,
  scopeLabel,
  scopeLabels,
} from '@/features/practice/practiceRoutes';
import type { PracticeOrder, PracticeScope } from '@/schemas/learning';
import { defaultPracticePreferences } from '@/schemas/learning';
import { useLastPracticeStore, useLearningStore, usePracticeStore } from '@/stores/learningStore';

function Setup({
  scope,
  initialOrder,
  chapterPicker,
}: {
  scope: PracticeScope;
  initialOrder: PracticeOrder;
  chapterPicker: boolean;
}) {
  const bank = useBank();
  const state = useLearningStore((s) => s.data);
  const session = usePracticeStore();
  const last = useLastPracticeStore();
  const [order, setOrder] = useState(initialOrder);
  const available = eligibleQuestions(bank.questions, state, scope).length;
  const preferredLimit = state.settings.practice?.limit;
  const initialLimit = preferredLimit ? Math.min(preferredLimit, available) : 0;
  const [quantity, setQuantity] = useState(initialLimit ? 'custom' : 'all');
  const [custom, setCustom] = useState(initialLimit ? String(initialLimit) : '');
  const limit = quantity === 'all' ? undefined : Number(quantity === 'custom' ? custom : quantity);
  const validCount =
    limit === undefined || (Number.isInteger(limit) && limit >= 1 && limit <= available);
  const summary = summarizeProgress(
    state.progress.byQuestionId,
    bank.categories.getAll(),
    bank.critical.questionIds,
  );
  const scopeName = scopeLabel(scope, bank.categories);
  const chapter =
    scope.kind === 'category'
      ? summary.chapters.find(({ category }) => category.id === scope.categoryId)
      : undefined;
  const recent = session?.completedAt !== null ? (session ?? last) : last;
  const active = session?.completedAt === null ? session : null;
  const activeAnswered = active ? summarizePractice(active).answered : 0;

  return (
    <>
      <PageHeading title="Ôn tập">
        {chapterPicker
          ? 'Chọn chương để ôn.'
          : scope.kind === 'all'
            ? 'Chọn phạm vi và số câu cho phiên ôn.'
            : scopeName}
      </PageHeading>
      <div className="stack">
        {!navigator.locks && (
          <p className="feedback warn">
            Trình duyệt không hỗ trợ khóa ghi. Hãy ôn tập và đổi cài đặt trong một tab.
          </p>
        )}
        {active && (
          <Card className="stack">
            <h2>Phiên đang học dở</h2>
            <p>
              {scopeLabel(active.scope, bank.categories)} · {activeAnswered}/
              {active.questionIds.length} đã xác nhận
            </p>
            <p className="muted small">
              Vị trí {active.currentIndex + 1} · Câu {active.questionIds[active.currentIndex]} · Cập
              nhật {formatDateTime(active.updatedAt)}
            </p>
            <div className="row">
              <AppLink className="button primary" to={practiceSessionHref(active.id)}>
                Tiếp tục phiên ôn
              </AppLink>
            </div>
          </Card>
        )}
        {recent && (
          <div>
            <AppLink to={practiceSessionHref(recent.id)}>Xem tổng kết phiên gần nhất</AppLink>
          </div>
        )}
        {!chapterPicker && (
          <Card className="stack">
            <h2>Thiết lập phiên ôn</h2>
            <div className="fields">
              <Select
                label="Phạm vi"
                value={practiceHref(scope)}
                onChange={(event) => navigate(event.target.value, { scroll: false })}
              >
                {Object.entries(scopeLabels).map(([kind, label]) => {
                  const optionScope = scopeFromUrl(undefined, new URLSearchParams({ scope: kind }));
                  return (
                    optionScope && (
                      <option key={kind} value={practiceHref(optionScope)}>
                        {label}
                      </option>
                    )
                  );
                })}
                {summary.chapters.map(({ category }) => (
                  <option key={category.id} value={'/practice/' + category.id}>
                    {category.name}
                  </option>
                ))}
                {(scope.kind === 'question' || ('learning' in scope && scope.learning)) && (
                  <option value={practiceHref(scope)}>{scopeName}</option>
                )}
              </Select>
              <Select
                label="Thứ tự"
                value={order}
                onChange={(event) =>
                  setOrder(event.target.value === 'random' ? 'random' : 'sequential')
                }
              >
                <option value="sequential">Lần lượt theo ID</option>
                <option value="random">Ngẫu nhiên</option>
              </Select>
              <Select
                label="Số câu"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              >
                <option value="all">Tất cả ({available})</option>
                {[10, 20, 30, 50].map((count) => (
                  <option key={count} value={count} disabled={count > available}>
                    {count} câu
                  </option>
                ))}
                <option value="custom">Tùy chỉnh</option>
              </Select>
              {quantity === 'custom' && (
                <Input
                  label="Số câu tùy chỉnh"
                  type="number"
                  min={1}
                  max={available}
                  value={custom}
                  onChange={(event) => setCustom(event.target.value)}
                />
              )}
            </div>
            <p role="status">
              {available} câu khả dụng
              {!validCount && available > 0 && ' · Chọn từ 1 đến ' + available + ' câu.'}
            </p>
            {available ? (
              <div>
                <PracticeStartButton
                  label={active ? 'Bắt đầu phiên mới' : 'Bắt đầu ôn tập'}
                  primary
                  disabled={!validCount}
                  request={{ scope, order, limit }}
                />
              </div>
            ) : (
              <EmptyState
                title="Chưa có câu để ôn"
                detail="Chọn phạm vi khác hoặc quay lại ngân hàng câu hỏi."
                action={
                  <AppLink className="button secondary" to="/questions">
                    Mở ngân hàng câu hỏi
                  </AppLink>
                }
              />
            )}
          </Card>
        )}
        <Card className="stack">
          <h2>{chapter ? 'Tiến độ chương' : 'Ôn theo chương'}</h2>
          <div className="chapters">
            {(chapter ? [chapter] : summary.chapters).map((item) => (
              <div className="chapter" key={item.category.id}>
                <strong>{item.category.name}</strong>
                <small>
                  ID {item.category.startId}–{item.category.endId} · {item.category.count} câu
                </small>
                <p className="small">
                  {item.studied} đã học · {item.category.count - item.studied} chưa học ·{' '}
                  {item.masteredCount} nắm vững · {item.reviewCount} cần ôn lại
                </p>
                <ProgressBar
                  label={'Hoàn thành ' + item.category.name}
                  value={item.studied}
                  max={item.category.count}
                />
                <small>
                  Hoàn thành {asPercent(item.studied / item.category.count)} · Chính xác{' '}
                  {item.attempts ? asPercent(item.accuracy) : 'chưa có lượt trả lời'}
                </small>
                <div className="row">
                  {!chapter && (
                    <AppLink className="button secondary" to={'/practice/' + item.category.id}>
                      Ôn chương này
                    </AppLink>
                  )}
                  {active?.scope.kind === 'category' &&
                    active.scope.categoryId === item.category.id && (
                      <AppLink className="button secondary" to={practiceSessionHref(active.id)}>
                        Tiếp tục chương này
                      </AppLink>
                    )}
                </div>
              </div>
            ))}
          </div>
          {chapter && <AppLink to="/practice?view=chapters">Xem tất cả chương</AppLink>}
          {chapterPicker && <AppLink to="/practice">Chọn phạm vi khác</AppLink>}
        </Card>
      </div>
    </>
  );
}

export default function PracticePage({ categoryId }: { categoryId?: number }) {
  const { params } = useLocation();
  const preferences =
    useLearningStore((s) => s.data.settings.practice) ?? defaultPracticePreferences;
  const current = usePracticeStore();
  const last = useLastPracticeStore();
  const id = params.get('session');
  if (id !== null) {
    const session = [current, last].find((item) => item?.id === id);
    if (!session)
      return (
        <EmptyState
          title="Không tìm thấy phiên ôn"
          detail="Phiên này không có trong bản lưu trên thiết bị."
          action={<AppLink to="/practice">Về ôn tập</AppLink>}
        />
      );
    return session.completedAt === null ? (
      <PracticeSessionView key={session.id} session={session} />
    ) : (
      <PracticeSummary key={session.id} session={session} />
    );
  }
  const scope = scopeFromUrl(categoryId, params);
  if (!scope)
    return (
      <EmptyState
        title="Phạm vi ôn không hợp lệ"
        action={<AppLink to="/practice">Chọn phạm vi ôn</AppLink>}
      />
    );
  const explicitOrder = params.get('order');
  const order =
    explicitOrder === 'random' || explicitOrder === 'sequential'
      ? explicitOrder
      : preferences.order;
  return (
    <Setup
      key={practiceHref(scope) + order + ':' + preferences.limit}
      scope={scope}
      initialOrder={order}
      chapterPicker={
        categoryId === undefined && scope.kind === 'all' && params.get('view') === 'chapters'
      }
    />
  );
}
