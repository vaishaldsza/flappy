import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { GameStoreProvider } from "./state/GameStore";
import "./styles/app.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <GameStoreProvider>
        <App />
      </GameStoreProvider>
    </ErrorBoundary>
  </StrictMode>
);
