import * as React from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

/**
 * Route-level error boundary (Section 37): never show broken UI.
 * Resets when the route changes.
 */
export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Something went wrong.',
    };
  }

  componentDidCatch(error: unknown): void {
    // Local-first app: log locally; a future phase may add exportable diagnostics.
    console.error('[NEET Prep] Unhandled render error:', error);
  }

  private reset = () => this.setState({ hasError: false, message: '' });

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
          <div className="text-4xl" aria-hidden="true">🩺</div>
          <h2 className="text-lg font-semibold tracking-tight">This section hit a snag</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Your data is safe — everything is stored locally on this device.
            {this.state.message ? ` (${this.state.message})` : ''}
          </p>
          <div className="flex gap-2">
            <Button onClick={this.reset}>Try again</Button>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Reload app
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
