"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class EngineErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Engine Rendering Error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-12 text-center bg-white rounded-3xl border border-red-100 shadow-2xl max-w-2xl mx-auto my-12">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Rendering Engine Halted</h2>
          <p className="text-slate-500 mb-8">
            The configuration contains a structure that the current engine cannot process. 
            This is likely due to an inconsistent model relationship or an invalid page mapping.
          </p>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left mb-8 overflow-auto max-h-40">
            <code className="text-xs text-red-600 font-mono">
              {this.state.error?.toString()}
            </code>
          </div>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="flex items-center gap-2 px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all mx-auto shadow-lg shadow-slate-200"
          >
            <RefreshCcw className="w-4 h-4" />
            Try Re-rendering
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
