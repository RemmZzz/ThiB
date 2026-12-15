import { useSyncExternalStore } from 'react';
import { LearningStorage } from '@/services/learningStorage';
import type { LearningState } from '@/schemas/learning';

interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaState {
  registration: ServiceWorkerRegistration | null;
  waiting: ServiceWorker | null;
  controlled: boolean;
  online: boolean;
  install: InstallPrompt | null;
  installed: boolean;
  error: boolean;
}

export interface OfflineStatus {
  type: 'status';
  build: string;
  bankVersion: string;
  cached: number;
  shell: number;
  shellTotal: number;
  data: number;
  dataTotal: number;
  total: number;
  bytes: number;
  downloading: boolean;
  ready: boolean;
}

type Reply =
  | OfflineStatus
  | { type: 'progress'; cached: number; total: number }
  | { type: 'error'; message: string }
  | { type: 'activated' }
  | { type: 'deferred' };
type Operation = 'STATUS' | 'DOWNLOAD' | 'REMOVE' | 'ACTIVATE';

let state: PwaState = {
  registration: null,
  waiting: null,
  controlled: false,
  online: true,
  install: null,
  installed: false,
  error: false,
};
const listeners = new Set<() => void>();
let started = false;
const set = (patch: Partial<PwaState>) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const usePwa = () => useSyncExternalStore(subscribe, () => state);
export const pwaAvailable = () =>
  import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext;

export function initializePwa() {
  if (started || !pwaAvailable()) return;
  started = true;
  const media = window.matchMedia('(display-mode: standalone)');
  const standalone = () =>
    media.matches || ('standalone' in navigator && navigator.standalone === true);
  const updateInstalled = () => set({ installed: standalone() });
  const updateOnline = () => set({ online: navigator.onLine });
  updateInstalled();
  updateOnline();
  media.addEventListener('change', updateInstalled);
  window.addEventListener('online', updateOnline);
  window.addEventListener('offline', updateOnline);
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    set({ install: event as InstallPrompt });
  });
  window.addEventListener('appinstalled', () => set({ install: null, installed: true }));
  const register = () => {
    void registerPwa();
  };
  window.addEventListener('focus', () => {
    if (state.registration && navigator.onLine) void state.registration.update().catch(() => {});
  });
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

let watchedRegistration: ServiceWorkerRegistration | null = null;
export async function registerPwa() {
  if (!pwaAvailable()) return;
  try {
    const base = new URL(import.meta.env.BASE_URL, location.origin);
    const registration = await navigator.serviceWorker.register(
      new URL('service-worker.js', base),
      {
        scope: base.pathname,
        updateViaCache: 'none',
      },
    );
    const sync = () =>
      set({
        registration,
        waiting: registration.waiting,
        controlled: navigator.serviceWorker.controller !== null,
        error: !registration.active && !registration.installing && !registration.waiting,
      });
    const watch = () => {
      const installing = registration.installing;
      installing?.addEventListener('statechange', sync);
      sync();
    };
    if (watchedRegistration !== registration) {
      navigator.serviceWorker.addEventListener('controllerchange', sync);
      registration.addEventListener('updatefound', watch);
      watchedRegistration = registration;
      watch();
    } else sync();
  } catch {
    set({ error: true });
  }
}

export async function installPwa() {
  const event = state.install;
  if (!event) return;
  set({ install: null });
  const result = await event.prompt();
  if (result.outcome === 'accepted') set({ installed: true });
}

function send(
  worker: ServiceWorker,
  type: Operation,
  progress?: (cached: number, total: number) => void,
) {
  return new Promise<Exclude<Reply, { type: 'progress' | 'error' }>>((resolve, reject) => {
    const channel = new MessageChannel();
    let timer: number | undefined;
    const cleanup = () => {
      window.clearTimeout(timer);
      channel.port1.close();
    };
    const timeout = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        cleanup();
        reject(new Error('Dịch vụ ngoại tuyến chưa phản hồi. Hãy thử lại.'));
      }, 45000);
    };
    channel.port1.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (data.type === 'progress') {
        timeout();
        progress?.(data.cached, data.total);
        return;
      }
      cleanup();
      if (data.type === 'error') reject(new Error(data.message));
      else resolve(data);
    };
    timeout();
    try {
      worker.postMessage({ type }, [channel.port2]);
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

export async function offlineOperation(
  type: Exclude<Operation, 'ACTIVATE'>,
  progress?: (cached: number, total: number) => void,
) {
  const worker = navigator.serviceWorker.controller ?? state.registration?.active;
  if (!worker) throw new Error('Dịch vụ ngoại tuyến đang chuẩn bị.');
  const reply = await send(worker, type, progress);
  if (reply.type !== 'status') throw new Error('Không đọc được trạng thái ngoại tuyến.');
  return reply;
}

export function hasActiveLearning(data: LearningState) {
  const practice = data.progress.practiceSession;
  return Boolean(
    data.activeExam ||
    (practice && (!('completedAt' in practice) || practice.completedAt === null)),
  );
}

export async function applyPwaUpdate(bankVersion: string) {
  const waiting = state.waiting;
  if (!waiting || !state.controlled || !navigator.locks) return false;
  return navigator.locks.request('thib.learning.write', async () => {
    const saved = new LearningStorage(localStorage, bankVersion).read();
    if (!saved.ok || hasActiveLearning(saved.envelope.data)) return false;
    const next = await send(waiting, 'STATUS');
    if (next.type !== 'status' || next.bankVersion !== bankVersion) return false;
    const controller = navigator.serviceWorker.controller;
    const reload = () => {
      if (navigator.serviceWorker.controller !== controller) location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', reload);
    try {
      const reply = await send(waiting, 'ACTIVATE');
      if (reply.type === 'activated') {
        window.setTimeout(
          () => navigator.serviceWorker.removeEventListener('controllerchange', reload),
          12000,
        );
        return true;
      }
    } catch (error) {
      navigator.serviceWorker.removeEventListener('controllerchange', reload);
      throw error;
    }
    navigator.serviceWorker.removeEventListener('controllerchange', reload);
    return false;
  });
}
