import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary fallback={
    <main className="min-h-screen bg-ink text-paper px-6 py-24">
      <h1 className="font-display text-4xl">Archana Singh</h1>
      <p className="mt-4 text-steel">The portfolio could not finish loading.</p>
      <button className="mt-6 border border-cyan px-4 py-2 text-cyan" onClick={() => window.location.reload()}>Reload portfolio</button>
    </main>
  }>
    <App />
  </ErrorBoundary>
);
