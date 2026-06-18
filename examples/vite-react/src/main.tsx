import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

function App() {
  return (
    <div className="page">
      <div className="grid-overlay" aria-hidden="true" />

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
          <div className="hero-main">
            <span className="badge">New · multi-variant previews</span>
            <p className="eyebrow">Styles Iterator Fixture</p>
            <h1>
              Compare visual directions
              <span className="hero-break"> without touching main.</span>
            </h1>
            <p className="intro">
              A lightweight Vite and React surface for smoke-testing worktree generation,
              guard checks, and the browser harness — styled with Swiss precision.
            </p>
            <div className="actions">
              <a href="#features" className="button">View features</a>
              <a href="#contact" className="secondary">Contact team</a>
            </div>
          </div>

          <aside className="hero-aside" aria-label="Product summary">
            <dl className="meta-list">
              <div className="meta-item">
                <dt>Scope</dt>
                <dd>Presentational only</dd>
              </div>
              <div className="meta-item">
                <dt>Runtime</dt>
                <dd>Isolated worktrees</dd>
              </div>
              <div className="meta-item">
                <dt>Output</dt>
                <dd>Reviewable diffs</dd>
              </div>
            </dl>
          </aside>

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
          <header className="section-head">
            <p className="eyebrow">Capabilities</p>
            <h2 className="section-title">Built for controlled iteration</h2>
          </header>

          <article>
            <span className="index">01</span>
            <h2>Fast setup</h2>
            <p>Minimal files keep fixture runs quick and reviewable.</p>
          </article>
          <article>
            <span className="index">02</span>
            <h2>Responsive surface</h2>
            <p>Cards and typography give agents enough styling surface to modify.</p>
          </article>
          <article>
            <span className="index">03</span>
            <h2>Static behavior</h2>
            <p>No app logic, auth, APIs, or package scripts need to change during style iterations.</p>
          </article>
        </section>

        <footer id="contact" className="footer">
          <div className="footer-brand">
            <span className="brand-mark" aria-hidden="true" />
            <span>Iterator</span>
          </div>
          <p className="footer-note">Example fixture · v01 minimal swiss saas · color pass</p>
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
