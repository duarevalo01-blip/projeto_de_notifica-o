import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { RootErrorBoundary } from "./RootErrorBoundary";

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("Elemento #root em falta no index.html");
}

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>,
);
