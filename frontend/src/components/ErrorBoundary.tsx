import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'An unexpected UI error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
          <div className="luxury-card w-full rounded-2xl p-7 shadow-elevated">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-50 text-burgundy">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="font-display text-3xl font-bold text-charcoal">Something Went Wrong</h1>
            <p className="mt-2 text-xs text-charcoal-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.assign('/');
              }}
              className="btn-primary mt-5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Return to Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
