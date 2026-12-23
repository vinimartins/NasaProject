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
    --panel-grad: linear-gradient(160deg, rgba(24, 35, 78, 0.72), var(--panel));
    --card-grad: linear-gradient(165deg, rgba(26, 38, 84, 0.66), var(--panel));
    --featured-grad: linear-gradient(135deg, rgba(14, 42, 92, 0.88), rgba(4, 10, 32, 0.92));
    --input-bg: rgba(5, 9, 28, 0.72);
    --chip-bg: rgba(255, 255, 255, 0.045);
    --button-bg: rgba(255, 255, 255, 0.05);
    --button-active-bg: rgba(110, 231, 255, 0.18);
    --sheet-bg: rgba(8, 14, 38, 0.97);
    --tooltip-bg: rgba(4, 8, 24, 0.94);
    --badge-danger-text: #ffe0e6; --badge-danger-bg: rgba(255, 107, 129, 0.2);
    --badge-ok-text: #c9f7dc; --badge-ok-bg: rgba(74, 222, 128, 0.15);
    --title-grad: linear-gradient(92deg, #ffffff 20%, #bfefff 58%, var(--accent-2));
    --svg-label: #dbe7ff; --svg-label-stroke: #040612;
    --orbit-line: rgba(148, 184, 255, 0.68);
  }

  :root[data-theme="light"] {
    --background: #e8eefc;
    --panel: rgba(255, 255, 255, 0.88);
    --panel-strong: #ffffff;
    --panel-soft: rgba(79, 70, 229, 0.07);
    --border: rgba(67, 56, 202, 0.2);
    --border-strong: rgba(2, 132, 199, 0.6);
    --text-title: #101a3d;
    --text-body: #2b3866;
    --text-muted: #55639a;
    --accent: #0369a1;
    --accent-2: #6d28d9;
    --danger: #be123c;
    --green: #047857;
    --shadow: 0 10px 30px rgba(30, 64, 175, 0.14);
    --panel-grad: linear-gradient(160deg, #ffffff, var(--panel));
    --card-grad: linear-gradient(165deg, #ffffff, var(--panel));
    --featured-grad: linear-gradient(135deg, #e0ecff, #ffffff);
    --input-bg: #ffffff;
    --chip-bg: rgba(37, 99, 235, 0.06);
    --button-bg: rgba(37, 99, 235, 0.05);
    --button-active-bg: rgba(2, 132, 199, 0.16);
    --sheet-bg: rgba(255, 255, 255, 0.98);
    --tooltip-bg: rgba(255, 255, 255, 0.97);
    --badge-danger-text: #881337; --badge-danger-bg: rgba(225, 29, 72, 0.12);
    --badge-ok-text: #065f46; --badge-ok-bg: rgba(5, 150, 105, 0.12);
    --title-grad: linear-gradient(92deg, #0b1533 20%, #0369a1 58%, var(--accent-2));
    --svg-label: #1e3a8a; --svg-label-stroke: #ffffff;
    --orbit-line: rgba(30, 64, 175, 0.78);
  }
  :root[data-theme="light"] .stellar-bg { opacity: 0.1; }
  :root[data-theme="light"] body {
    background:
      radial-gradient(46rem 32rem at 6% -10%, rgba(167, 139, 250, 0.38), transparent 62%),
      radial-gradient(40rem 28rem at 98% 0%, rgba(56, 189, 248, 0.34), transparent 60%),
      radial-gradient(34rem 26rem at 50% 108%, rgba(110, 231, 255, 0.22), transparent 62%),
      linear-gradient(180deg, #f2f6ff 0%, var(--background) 42%, #dfe8fb 100%);
    background-attachment: fixed;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  [hidden] { display: none !important; }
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
