import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ErrorBoundary } from './ErrorBoundary';
import { initializePwa } from '@/features/pwa/pwaClient';
import '@/styles/main.css';
import '@/styles/utilities.tw.css';

const root = document.getElementById('root');
initializePwa();
if (root)
  createRoot(root).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
