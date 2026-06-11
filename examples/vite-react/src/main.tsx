import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

function App() {
  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Styles Iterator Fixture</p>
        <h1>Compare visual directions without touching main.</h1>
        <p className="intro">
          A small Vite and React app used to smoke-test worktree generation, guard checks, and the browser harness.
        </p>
        <div className="actions">
          <a href="#features">View features</a>
          <a href="#contact" className="secondary">Contact team</a>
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
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
