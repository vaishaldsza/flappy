import React from "react";
import { defaultStorageAdapter } from "../state/StorageAdapter";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  confirmWipe: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "", confirmWipe: false };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, errorMessage: error.message };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="page">
        <div className="game-container" style={{ padding: 20, display: "flex", alignItems: "center" }}>
          <div className="modal-card" style={{ margin: "0 auto" }}>
            <h3>Something went wrong</h3>
            <p className="info-note">{this.state.errorMessage || "Unexpected runtime error."}</p>
            <button
              type="button"
              className="primary-cta full-width"
              onClick={() => window.location.reload()}
            >
              Reload Game
            </button>

            {!this.state.confirmWipe ? (
              <button
                type="button"
                className="secondary-cta full-width"
                onClick={() => this.setState({ confirmWipe: true })}
              >
                Reset Save Data...
              </button>
            ) : (
              <div className="btn-stack">
                <p className="auth-error">Confirm: erase local save data?</p>
                <button
                  type="button"
                  className="danger-btn"
                  onClick={() => {
                    defaultStorageAdapter.reset();
                    window.location.reload();
                  }}
                >
                  Yes, Reset Save
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }
}
