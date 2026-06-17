import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

function App() {
  return (
    <div className="page">
      <header className="nav">
        <a className="brand" href="#top">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">Iterator</span>
        </a>
        <nav className="nav-links" aria-label="Primary">
          <a href="#features">Features</a>
          <a href="#stats">Metrics</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="nav-actions">
          <a href="#contact" className="nav-link">Sign in</a>
          <a href="#features" className="button">Get started</a>
        </div>
      </header>

      <main className="shell" id="top">
        <section className="hero">
          <span className="badge">New · multi-variant previews</span>
          <p className="eyebrow">Styles Iterator Fixture</p>
          <h1>Compare visual directions without touching main.</h1>
          <p className="intro">
            A small Vite and React app used to smoke-test worktree generation, guard checks, and the browser harness.
          </p>
          <div className="actions">
            <a href="#features" className="button">View features</a>
            <a href="#contact" className="secondary">Contact team</a>
          </div>
          <ul className="trust" aria-label="Trusted by">
            <li>Acme</li>
            <li>Globex</li>
            <li>Umbra</li>
            <li>Initech</li>
          </ul>
        </section>

        <section id="stats" className="stats" aria-label="Metrics">
          <div className="stat">
            <strong>3×</strong>
            <span>variants per run</span>
          </div>
          <div className="stat">
            <strong>0</strong>
            <span>changes to main</span>
          </div>
          <div className="stat">
            <strong>~90s</strong>
            <span>to first preview</span>
          </div>
          <div className="stat">
            <strong>100%</strong>
            <span>isolated worktrees</span>
          </div>
        </section>

        <section id="features" className="grid" aria-label="Features">
          <article>
            <span>01</span>
            <h2>Fast setup</h2>
            <p>Minimal files keep fixture runs quick and reviewable.</p>
          </article>
          <article>
            <span>02</span>
            <h2>Responsive surface</h2>
            <p>Cards and typography give agents enough styling surface to modify.</p>
          </article>
          <article>
            <span>03</span>
            <h2>Static behavior</h2>
            <p>No app logic, auth, APIs, or package scripts need to change during style iterations.</p>
          </article>
        </section>

        <footer id="contact">example fixture</footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
