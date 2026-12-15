import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AppLink, useLocation } from './navigation';
import { ErrorBoundary } from './ErrorBoundary';
import { normalizePathname, resolveRoute } from '@/config/routes';
import type { Route } from '@/config/routes';
import { BankContext } from '@/features/bank/bankContext';
import { AppLayout, ExamLayout } from '@/layouts/Shell';
import { loadBank } from '@/repositories/bankRepository';
import type { QuestionBank } from '@/repositories/bankRepository';
import { useLearningStore } from '@/stores/learningStore';
import { useApplyTheme } from '@/hooks/theme';
import { storageKey } from '@/services/learningStorage';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Primitives';
import { PageHeading } from '@/components/ui/PageHeading';
import { Toast } from '@/components/ui/Overlays';
import { useExamDeadline } from '@/features/exams/useExamClock';
import { PwaUpdateNotice } from '@/features/pwa/PwaUpdateNotice';

const loadDashboard = () => import('@/pages/DashboardPage');
const Dashboard = lazy(loadDashboard);
const Questions = lazy(() => import('@/pages/QuestionBankPage'));
const Practice = lazy(() => import('@/pages/PracticePage'));
const Settings = lazy(() => import('@/pages/SettingsPage'));
const OfflineSettings = lazy(() => import('@/features/pwa/OfflineSettings'));
const RandomExam = lazy(() =>
  import('@/pages/ExamPages').then((m) => ({ default: m.RandomExamPage })),
);
const OfficialExam = lazy(() =>
  import('@/pages/ExamPages').then((m) => ({ default: m.OfficialExamPage })),
);
const ExamSession = lazy(() =>
  import('@/pages/ExamPages').then((m) => ({ default: m.ExamSessionPage })),
);
const ExamResult = lazy(() =>
  import('@/pages/ExamPages').then((m) => ({ default: m.ExamResultPage })),
);
const History = lazy(() => import('@/pages/HistoryPage').then((m) => ({ default: m.HistoryPage })));
const Statistics = lazy(() =>
  import('@/pages/StatisticsPage').then((m) => ({ default: m.StatisticsPage })),
);

function RouteContent({ route }: { route: Route }) {
  switch (route.id) {
    case 'dashboard':
      return <Dashboard />;
    case 'questions':
    case 'critical':
    case 'wrong':
    case 'bookmarks':
      return <Questions kind={route.id} />;
    case 'practice':
      return <Practice />;
    case 'category':
      return <Practice categoryId={Number(route.params)} />;
    case 'random':
      return <RandomExam />;
    case 'official':
      return <OfficialExam />;
    case 'exam':
      return <ExamSession id={route.params ?? ''} />;
    case 'result':
      return <ExamResult id={route.params ?? ''} />;
    case 'history':
      return <History />;
    case 'statistics':
      return <Statistics />;
    case 'settings':
      return <Settings />;
    default:
      return (
        <>
          <PageHeading title={route.title} />
          <EmptyState
            title="Đường dẫn không khả dụng"
            detail="Kiểm tra địa chỉ hoặc quay về trang trước."
            action={
              <AppLink className="button secondary" to={route.fallback ?? '/'}>
                {route.fallback ? 'Về danh sách' : 'Về trang chủ'}
              </AppLink>
            }
          />
        </>
      );
  }
}

function Router() {
  const { pathname, params } = useLocation();
  const focusSearch = pathname === '/questions' && params.get('focus') === 'search';
  const route = resolveRoute(pathname);
  const previous = useRef(pathname);
  const theme = useLearningStore((s) => s.data.settings.theme);
  const reducedMotion = useLearningStore((s) => s.data.settings.reducedMotion);
  const generation = useLearningStore((s) => s.data.generation);
  const error = useLearningStore((s) => s.error);
  useApplyTheme(theme);
  useExamDeadline();
  useEffect(() => {
    document.documentElement.toggleAttribute('data-reduced-motion', !!reducedMotion);
    return () => document.documentElement.removeAttribute('data-reduced-motion');
  }, [reducedMotion]);
  useEffect(() => {
    document.title = `${route.title} · ThiB`;
  }, [route.title]);
  useEffect(() => {
    if (previous.current !== pathname && !focusSearch)
      document.getElementById('main')?.focus({ preventScroll: true });
    previous.current = pathname;
  }, [pathname, focusSearch]);
  const content = (
    <ErrorBoundary key={pathname}>
      <Suspense
        fallback={
          route.shell === 'exam' ? (
            <ExamLayout title={route.title}>
              <Skeleton label="Đang tải màn hình…" />
            </ExamLayout>
          ) : (
            <Skeleton label="Đang tải màn hình…" />
          )
        }
      >
        <RouteContent
          key={pathname + ':' + (route.id === 'settings' ? '' : (generation ?? ''))}
          route={route}
        />
      </Suspense>
    </ErrorBoundary>
  );
  return (
    <>
      {route.shell === 'exam' ? (
        content
      ) : (
        <AppLayout path={pathname} title={route.title}>
          <PwaUpdateNotice />
          {content}
        </AppLayout>
      )}
      {error && <Toast urgent message={error} />}
    </>
  );
}

type BankState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; bank: QuestionBank };

export function App() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<BankState>({ status: 'loading' });
  const hydrate = useLearningStore((s) => s.hydrate);
  useEffect(() => {
    const controller = new AbortController();
    if (normalizePathname(location.pathname) === normalizePathname(import.meta.env.BASE_URL))
      void loadDashboard().catch(() => {});
    void loadBank(controller.signal)
      .then((bank) => {
        if (controller.signal.aborted) return;
        hydrate(bank.version, bank.questions);
        setState({ status: 'ready', bank });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setState({
            status: 'error',
            message: error instanceof Error ? error.message : 'Lỗi dữ liệu.',
          });
      });
    return () => controller.abort();
  }, [attempt, hydrate]);
  const bank = state.status === 'ready' ? state.bank : null;
  useEffect(() => {
    if (!bank) return;
    const update = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) hydrate(bank.version, bank.questions);
    };
    addEventListener('storage', update);
    return () => removeEventListener('storage', update);
  }, [bank, hydrate]);
  if (state.status === 'loading')
    return (
      <main className="app-status">
        <Skeleton label="Đang tải ngân hàng câu hỏi…" />
      </main>
    );
  if (state.status === 'error')
    return (
      <main className="app-status">
        <ErrorState
          title="Không tải được ngân hàng câu hỏi"
          detail={state.message}
          onRetry={() => {
            setState({ status: 'loading' });
            setAttempt((n) => n + 1);
          }}
        />
        <Suspense fallback={null}>
          <OfflineSettings />
        </Suspense>
      </main>
    );
  return (
    <BankContext.Provider value={state.bank}>
      <Router />
    </BankContext.Provider>
  );
}
