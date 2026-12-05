"use client";

import React from "react";

interface State {
  hasError: boolean;
}

/** Graceful React Error Boundary protecting the interactive workspace from unexpected UI exceptions. */
export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="text-sm max-w-md" style={{ color: "var(--apple-ink-secondary)" }}>
            The workspace encountered an unexpected rendering error. Resetting restores a clean session.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="apple-btn-primary px-5 py-2.5 rounded-full text-sm font-medium"
          >
            Reload Workspace
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
