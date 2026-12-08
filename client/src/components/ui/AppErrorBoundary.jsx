import { Component } from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage:
        error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      console.error('[AppErrorBoundary]', error);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[60vh] items-center justify-center bg-app-bg p-6"
        >
          <Card className="max-w-md p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-xl font-semibold text-navy">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              A view encountered an unexpected error. Your saved records are safe.
            </p>
            {this.state.errorMessage ? (
              <p className="mt-2 rounded-md bg-surface-muted px-3 py-1.5 text-xs text-secondary">
                {this.state.errorMessage}
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Button variant="secondary" onClick={this.handleReset}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try Again
              </Button>
              <Button onClick={() => window.location.assign('/dashboard')}>
                <Home className="h-4 w-4" aria-hidden="true" />
                Reload Dashboard
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
