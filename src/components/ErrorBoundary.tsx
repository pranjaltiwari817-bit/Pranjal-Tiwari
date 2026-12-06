import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error) {
          friendly = `${parsed.error} (${parsed.operationType || 'op'} on ${parsed.path || 'db'})`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#090C12] p-6 text-center text-slate-100">
          <div className="w-full max-w-md rounded-2xl border border-red-500/35 bg-[#101521] p-6 shadow-2xl">
            <div className="text-xs font-bold tracking-widest text-amber-400">
              AYODHYA GTA EDITION
            </div>
            <h1 className="mt-2 font-display text-xl font-bold text-white">
              Something went wrong
            </h1>
            <p className="mt-2 break-words text-xs leading-relaxed text-slate-300">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
