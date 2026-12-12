import { RefreshCw, TriangleExclamationPoint } from 'lucide-react';
import React from 'react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  /**
   * Keys identifying the rendered content. When any key changes, the error
   * state resets and children render again (the react-error-boundary pattern),
   * so callers need no remounting `key`.
   */
  resetKeys?: unknown[];
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

function resetKeysEqual(a: unknown[] | undefined, b: unknown[] | undefined): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  return a.every((value, index) => Object.is(value, b[index]));
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught a render error', error, info);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && !resetKeysEqual(prevProps.resetKeys, this.props.resetKeys)) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div role="alert" className="flex min-h-75 items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-danger-500/10 flex items-center justify-center">
              <TriangleExclamationPoint size={24} className="text-danger-500" />
            </div>
            <h2 className="text-lg font-semibold text-fg mb-2">Couldn't load this page</h2>
            <p className="text-sm text-fg-muted mb-4">
              This page could not finish loading. Try again or go back.
            </p>
            <Button
              variant="primary"
              onClick={this.handleReset}
              startIcon={<RefreshCw size={14} />}
            >
              Try again
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
