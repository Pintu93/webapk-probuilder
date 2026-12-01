import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error?.message || 'An unexpected runtime error occurred.';
    try {
      const parsed = JSON.parse(message) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        message = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090d16] p-6 text-slate-100">
          <div className="w-full max-w-md rounded-xl border border-amber-500/40 bg-[#111827] p-6 shadow-2xl">
            <h2 className="font-['Chakra_Petch'] text-xl font-bold tracking-wider text-amber-400">
              OPERATIONAL INTERRUPT
            </h2>
            <p className="mt-2 text-sm text-slate-300">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold tracking-wider text-slate-950 transition hover:bg-amber-400"
            >
              RELOAD COMMAND INTERFACE
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
