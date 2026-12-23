import { createGlobalStyle } from "styled-components";

export const GlobalStyle = createGlobalStyle`
  :root {
    --background: #040612;
    --panel: rgba(13, 20, 44, 0.78);
    --panel-strong: #0d1533;
    --panel-soft: rgba(148, 184, 255, 0.07);
    --border: rgba(148, 184, 255, 0.2);
    --border-strong: rgba(110, 231, 255, 0.45);
    --text-title: #f6f8ff;
    --text-body: #c9d4f2;
    --text-muted: #aebadd;
    --accent: #6ee7ff;
    --accent-2: #9d8cff;
    --danger: #ff7a90;
    --green: #5eeaa0;
    --radius: 1.25rem;
    --shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
  }

  :root[data-theme="light"] {
    --background: #eef2fb;
    --panel: rgba(255, 255, 255, 0.86);
    --panel-strong: #ffffff;
    --panel-soft: rgba(37, 99, 235, 0.07);
    --border: rgba(30, 64, 175, 0.22);
    --border-strong: rgba(2, 132, 199, 0.55);
    --text-title: #0b1533;
    --text-body: #27355e;
    --text-muted: #4b5a85;
    --accent: #0369a1;
    --accent-2: #6d28d9;
    --danger: #be123c;
    --green: #047857;
    --shadow: 0 10px 30px rgba(30, 64, 175, 0.14);
  }
  :root[data-theme="light"] .stellar-bg { opacity: 0.14; }
  :root[data-theme="light"] body {
    background: linear-gradient(180deg, #f4f7ff 0%, var(--background) 46%, #e2e9fa 100%);
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  html, body { max-width: 100%; overflow-x: hidden; }
  body {
    min-height: 100vh;
    background:
      radial-gradient(1px 1px at 12% 18%, rgba(255,255,255,.85) 50%, transparent 51%),
      radial-gradient(1px 1px at 78% 8%, rgba(255,255,255,.7) 50%, transparent 51%),
      radial-gradient(1.5px 1.5px at 42% 32%, rgba(255,255,255,.55) 50%, transparent 51%),
      radial-gradient(1px 1px at 88% 44%, rgba(255,255,255,.65) 50%, transparent 51%),
      radial-gradient(1px 1px at 24% 68%, rgba(255,255,255,.5) 50%, transparent 51%),
      radial-gradient(42rem 30rem at 8% -8%, rgba(109, 72, 255, 0.34), transparent 62%),
      radial-gradient(38rem 28rem at 96% 2%, rgba(14, 165, 233, 0.26), transparent 60%),
      linear-gradient(180deg, #05071a 0%, var(--background) 46%, #03040d 100%);
    background-attachment: fixed;
    color: var(--text-title);
    font-family: Inter, Poppins, system-ui, -apple-system, "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }
  h1, h2, h3 { font-family: Poppins, Inter, system-ui, sans-serif; letter-spacing: -0.02em; }
  button, input, select { font: inherit; }
  button { cursor: pointer; }
  button:disabled { cursor: not-allowed; opacity: 0.45; }
  button:focus-visible, input:focus-visible, select:focus-visible, a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  ::selection { background: rgba(110, 231, 255, 0.35); }
  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    *, *::before, *::after { transition: none !important; animation: none !important; }
  }
`;
