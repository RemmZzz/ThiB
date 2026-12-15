import { useSyncExternalStore } from 'react';
import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { normalizePathname } from '@/config/routes';

const navigationEvent = 'thib:navigation';
const subscribe = (callback: () => void) => {
  window.addEventListener('popstate', callback);
  window.addEventListener(navigationEvent, callback);
  return () => {
    window.removeEventListener('popstate', callback);
    window.removeEventListener(navigationEvent, callback);
  };
};
const snapshot = () => window.location.pathname + window.location.search;
const basePath = () => import.meta.env.BASE_URL.replace(/\/$/, '');
export function useLocation() {
  const current = useSyncExternalStore(subscribe, snapshot);
  const separator = current.indexOf('?');
  const pathname = separator === -1 ? current : current.slice(0, separator);
  const search = separator === -1 ? '' : current.slice(separator + 1);
  const base = basePath();
  const relative =
    base && (pathname === base || pathname.startsWith(base + '/'))
      ? pathname.slice(base.length)
      : pathname;
  return { pathname: normalizePathname(relative), search, params: new URLSearchParams(search) };
}
export function appHref(path: string) {
  return basePath() + path;
}

export function navigate(path: string, { replace = false, scroll = true } = {}) {
  const href = appHref(path);
  if (snapshot() === href) return;
  if (replace) history.replaceState(null, '', href);
  else history.pushState(null, '', href);
  if (scroll) window.scrollTo({ top: 0 });
  window.dispatchEvent(new Event(navigationEvent));
}

export function AppLink({
  to,
  onClick,
  ...props
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string }) {
  function handle(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (
      !event.defaultPrevented &&
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey &&
      (!props.target || props.target === '_self')
    ) {
      event.preventDefault();
      navigate(to);
    }
  }
  return <a {...props} href={appHref(to)} onClick={handle} />;
}
