import {
  BookOpen,
  ChevronLeft,
  Ellipsis,
  House,
  Menu,
  Moon,
  Pencil,
  Route,
  Search,
  Shuffle,
  Sun,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AppLink } from '@/app/navigation';
import { IconButton } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Overlays';
import { resolveTheme, useSystemDark } from '@/hooks/theme';
import { useAppStore } from '@/stores/appStore';
import { useSettingsStore } from '@/stores/learningStore';
import { isCurrent, navigationGroups } from './navigationItems';

function Brand() {
  return (
    <AppLink className="brand" to="/" aria-label="ThiB, trang chủ">
      <span className="brand-mark">
        <Route aria-hidden="true" />
      </span>
      <span className="nav-label">
        <strong>ThiB</strong>
        <small>Ôn lý thuyết hạng B</small>
      </span>
    </AppLink>
  );
}
export function PageContainer({ children, label }: { children: ReactNode; label: string }) {
  return (
    <main id="main" tabIndex={-1} aria-label={label}>
      {children}
    </main>
  );
}
export function DashboardLayout({ children }: { children: ReactNode }) {
  return <div className="stack">{children}</div>;
}

export function Sidebar({ path }: { path: string }) {
  return (
    <aside className="sidebar">
      <Brand />
      <nav id="sidebar-navigation" aria-label="Điều hướng chính">
        {navigationGroups.map((group) => (
          <div className="nav-group" key={group.title}>
            <span className="nav-caption">{group.title}</span>
            {group.items.map(({ to, title, Icon }) => (
              <AppLink
                key={to}
                to={to}
                className="nav-link"
                title={title}
                aria-current={isCurrent(path, to) ? 'page' : undefined}
              >
                <Icon aria-hidden="true" />
                <span className="nav-label">{title}</span>
              </AppLink>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}

export function Header({ title }: { title: string }) {
  const compact = useAppStore((s) => s.sidebarCompact);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const { settings, setTheme } = useSettingsStore();
  const dark = resolveTheme(settings.theme, useSystemDark()) === 'dark';
  return (
    <header className="topbar">
      <div className="top-left">
        <Brand />
        <span className="collapse">
          <IconButton
            label={compact ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            aria-controls="sidebar-navigation"
            aria-expanded={!compact}
            onClick={toggleSidebar}
          >
            <Menu aria-hidden="true" />
          </IconButton>
        </span>
        <span className="page-name">{title}</span>
      </div>
      <div className="top-right">
        <AppLink to="/questions?focus=search" className="icon-button" aria-label="Tìm câu hỏi">
          <Search aria-hidden="true" />
        </AppLink>
        <IconButton
          label={dark ? 'Đổi sang giao diện sáng' : 'Đổi sang giao diện tối'}
          onClick={() => void setTheme(dark ? 'light' : 'dark')}
        >
          {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </IconButton>
      </div>
    </header>
  );
}

export function BottomNavigation({ path }: { path: string }) {
  const open = useAppStore((s) => s.setDrawerOpen);
  const items = [
    { to: '/', title: 'Trang chủ', Icon: House },
    { to: '/questions', title: 'Câu hỏi', Icon: BookOpen },
    { to: '/practice', title: 'Ôn tập', Icon: Pencil },
    { to: '/exam/random', title: 'Thi thử', Icon: Shuffle },
  ];
  return (
    <nav aria-label="Điều hướng điện thoại" className="bottom-nav">
      {items.map(({ to, title, Icon }) => (
        <AppLink
          key={to}
          to={to}
          aria-current={
            isCurrent(path, to) || (to === '/exam/random' && path === '/exam/official')
              ? 'page'
              : undefined
          }
        >
          <Icon aria-hidden="true" />
          {title}
        </AppLink>
      ))}
      <button type="button" aria-haspopup="dialog" onClick={() => open(true)}>
        <Ellipsis aria-hidden="true" />
        Thêm
      </button>
    </nav>
  );
}

export function MobileDrawer({ path }: { path: string }) {
  const open = useAppStore((s) => s.drawerOpen);
  const setOpen = useAppStore((s) => s.setDrawerOpen);
  const close = () => setOpen(false);
  return (
    open && (
      <Modal title="Điều hướng" onClose={close}>
        <nav className="drawer-links" aria-label="Các chức năng ThiB">
          {navigationGroups
            .flatMap((group) => group.items)
            .map(({ to, title, Icon }) => (
              <AppLink
                key={to}
                to={to}
                onClick={close}
                className="nav-link"
                aria-current={isCurrent(path, to) ? 'page' : undefined}
              >
                <Icon aria-hidden="true" />
                {title}
              </AppLink>
            ))}
        </nav>
      </Modal>
    )
  );
}

function SkipLink() {
  return (
    <a
      className="skip"
      href="#main"
      onClick={(event) => {
        event.preventDefault();
        document.getElementById('main')?.focus();
      }}
    >
      Đến nội dung chính
    </a>
  );
}
export function AppLayout({
  path,
  title,
  children,
}: {
  path: string;
  title: string;
  children: ReactNode;
}) {
  const compact = useAppStore((s) => s.sidebarCompact);
  return (
    <>
      <SkipLink />
      <div className={`shell app-shell${compact ? ' compact' : ''}`}>
        <Sidebar path={path} />
        <div className="work">
          <Header title={title} />
          <PageContainer label={title}>{children}</PageContainer>
        </div>
        <BottomNavigation path={path} />
        <MobileDrawer path={path} />
      </div>
    </>
  );
}
export function ExamLayout({
  title,
  timer,
  actions,
  exit,
  children,
}: {
  title: string;
  timer?: ReactNode;
  actions?: ReactNode;
  exit?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <SkipLink />
      <div className="exam-shell">
        <header className="topbar">
          {exit ?? (
            <AppLink className="button secondary" to="/">
              <ChevronLeft aria-hidden="true" />
              Về trang chủ
            </AppLink>
          )}
          {timer}
          {actions}
        </header>
        <PageContainer label={title}>{children}</PageContainer>
      </div>
    </>
  );
}
