"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { message: string | null };

export class StudioErrorBoundary extends Component<Props, State> {
  state: State = { message: null };

  static getDerivedStateFromError(error: Error): State {
    return { message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    void info;
    void error;
  }

  render() {
    if (this.state.message) {
      return <p className="text-sm text-red-700">{this.state.message}</p>;
    }
    return this.props.children;
  }
}
