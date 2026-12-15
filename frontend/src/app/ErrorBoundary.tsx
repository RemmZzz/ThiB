import { Component } from 'react';
import type { ReactNode } from 'react';
import { ErrorState } from '@/components/ui/Primitives';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="app-status">
        <ErrorState
          title="Không thể hiển thị trang"
          detail="Hãy tải lại để thử mở trang một lần nữa."
          onRetry={() => window.location.reload()}
        />
      </div>
    ) : (
      this.props.children
    );
  }
}
