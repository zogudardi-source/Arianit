import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  // Fix: Replaced the constructor and separate state declaration with a single class property for state initialization.
  // This is a more modern and concise syntax for React class components and
  // resolves a TypeScript error where the 'props' property was not being recognized on the component instance.
  public state: State = {
    hasError: false,
    error: undefined,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error: error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error in ErrorBoundary:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 m-4 md:p-8 md:m-8 bg-red-50 border-2 border-red-200 rounded-lg text-red-800">
          <h1 className="text-2xl font-bold mb-4">Ein Fehler ist aufgetreten.</h1>
          <p className="mb-2">Die Anwendung konnte nicht korrekt geladen werden. Bitte versuchen Sie, die Seite neu zu laden.</p>
          <p className="mb-4">Wenn das Problem weiterhin besteht, überprüfen Sie bitte die Browser-Konsole (Taste F12) auf detaillierte Fehlermeldungen.</p>
          {this.state.error && (
            <details className="p-2 mt-4 bg-red-100 rounded cursor-pointer">
                <summary>Technische Details</summary>
                <pre className="mt-2 text-sm whitespace-pre-wrap break-all">
                    {this.state.error.toString()}
                </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
