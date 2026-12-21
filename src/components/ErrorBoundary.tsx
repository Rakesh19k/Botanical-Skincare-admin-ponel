import { Component, ErrorInfo, ReactNode } from 'react';
import { VerdeaLogo } from './VerdeaLogo';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'An unexpected error occurred.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendlyMessage = `${parsed.operationType?.toUpperCase() || 'DATABASE'} error on ${
            parsed.path || 'Firestore'
          }: ${parsed.error}`;
        }
      } catch {
        // Keep raw message if not JSON
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-gutter-lg">
          <div className="w-full max-w-md rounded-xl liquid-glass-surface p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
            <VerdeaLogo size={38} />
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Something went wrong
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant break-words">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-gutter-lg py-2.5 rounded-md liquid-glass-pill-active font-label text-label-md"
            >
              Reload Console
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
