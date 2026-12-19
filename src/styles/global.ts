import { createGlobalStyle } from "styled-components";

export const GlobalStyle = createGlobalStyle`
  :root {
    --background: #050816;
    --panel: rgba(15, 23, 48, 0.82);
    --panel-strong: #101a3a;
    --border: rgba(148, 184, 255, 0.22);
    --text-title: #f4f7ff;
    --text-body: #aab8d8;
    --accent: #6ee7ff;
    --accent-2: #8b7cff;
    --danger: #ff6b81;
    --green: #4ade80;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background:
      radial-gradient(circle at 15% 0%, rgba(84, 41, 204, 0.35), transparent 34rem),
      radial-gradient(circle at 90% 10%, rgba(14, 165, 233, 0.22), transparent 28rem),
      var(--background);
    color: var(--text-title);
    font-family: Poppins, system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  button, input, select { font: inherit; }
  button { cursor: pointer; }
  button:focus-visible, input:focus-visible, select:focus-visible, a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  @media (max-width: 720px) { html { font-size: 87.5%; } }
`;
