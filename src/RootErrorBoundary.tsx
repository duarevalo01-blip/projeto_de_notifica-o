import React, { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { error: Error | null };

export class RootErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            fontFamily: "system-ui, sans-serif",
            padding: "2rem",
            maxWidth: 560,
            margin: "0 auto",
            color: "#0a1628",
            background: "#f0f3f8",
            minHeight: "100vh",
          }}
        >
          <h1 style={{ fontSize: "1.25rem" }}>Erro na aplicação</h1>
          <p>{this.state.error.message}</p>
          <p style={{ fontSize: "0.9rem", color: "#5c6b82" }}>
            Abre a consola (F12), recarrega e confirma que o backend está em execução.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
