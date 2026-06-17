import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

function App() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/">Styles Iterator</a>
        <nav className="topnav" aria-label="Primary">
          <a href="#features">Features</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <section className="intro-block">
        <div className="intro-copy">
          <p className="kicker">Vite React fixture</p>
          <h1>Compare UI directions without disturbing the app surface.</h1>
          <p className="intro">
            Built to smoke-test worktree generation, guard checks, and browser harness flows while keeping the product layer unchanged.
          </p>
        </div>
        <div className="meta-panel" aria-label="Project notes">
          <div>
            <span>Scope</span>
            <strong>Visual styling only</strong>
          </div>
          <div>
            <span>Footprint</span>
            <strong>Small, reviewable edits</strong>
          </div>
          <div>
            <span>Behavior</span>
            <strong>Static fixture, no logic changes</strong>
          </div>
        </div>
      </section>

      <section id="features" className="feature-list" aria-label="Features">
        <article className="feature-card">
          <span>01</span>
          <h2>Fast setup</h2>
          <p>Minimal files keep each iteration quick to inspect and easy to compare.</p>
        </article>
        <article className="feature-card">
          <span>02</span>
          <h2>Responsive surface</h2>
          <p>Layout, spacing, and typography provide enough range for a meaningful style pass.</p>
        </article>
        <article className="feature-card">
          <span>03</span>
          <h2>Static behavior</h2>
          <p>Routes, scripts, and application logic remain untouched during design exploration.</p>
        </article>
      </section>

      <footer id="contact">
        <p>Example fixture for reviewing isolated style directions.</p>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
