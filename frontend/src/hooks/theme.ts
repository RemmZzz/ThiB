import { useLayoutEffect, useSyncExternalStore } from 'react';
import type { Theme } from '@/schemas/learning';

export function resolveTheme(choice: Theme, systemDark: boolean) {
  return choice === 'system' ? (systemDark ? 'dark' : 'light') : choice;
}

const query = '(prefers-color-scheme: dark)';
function subscribe(callback: () => void) {
  const media = matchMedia(query);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
const systemDark = () => matchMedia(query).matches;
export const useSystemDark = () => useSyncExternalStore(subscribe, systemDark);

export function useApplyTheme(choice: Theme) {
  const dark = useSystemDark();
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = resolveTheme(choice, dark);
  }, [choice, dark]);
}
