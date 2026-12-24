import styled from "styled-components";

export const Container = styled.section`
  display: grid;
  gap: 1.1rem;
  padding-bottom: 1rem;
`;
export const Panel = styled.div.attrs({ "data-pointer-surface": "card" })`
  min-width: 0;
  max-width: 100%;
  background: var(--panel-grad);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: clamp(0.9rem, 2.5vw, 1.6rem);
  box-shadow: var(--shadow);
  backdrop-filter: none;
  @media (max-width: 860px) { backdrop-filter: none; }
  h2 { font-size: 1.18rem; line-height: 1.25; }
  .panel-kicker {
    color: var(--accent);
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    margin-bottom: 0.45rem;
  }
  .panel-sub { color: var(--text-muted); font-size: 0.88rem; line-height: 1.55; margin-top: 0.35rem; }
`;
export const HeroGrid = styled.div<{ $full?: boolean }>`
  display: grid;
  /* Escala em toda a largura (ordem da Beatriz): painel lateral desce
     para baixo da cena em vez de comprimi-la a ~60%. */
  grid-template-columns: ${({ $full }) => ($full ? "minmax(0, 1fr)" : "minmax(0, 1.45fr) minmax(300px, 0.75fr)")};
  gap: clamp(0.9rem, 1.6vw, 1.6rem);
  @media (min-width: 1500px) {
    grid-template-columns: ${({ $full }) => ($full ? "minmax(0, 1fr)" : "minmax(0, 1.8fr) minmax(340px, 0.7fr)")};
  }
  align-items: start;
  @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
`;
export const RadarWrap = styled(Panel)`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  overflow: hidden;
  position: relative;
  &::before {
    content: "";
    position: absolute;
    inset: auto -20% -55% -20%;
    height: 70%;
    background: radial-gradient(closest-side, rgba(56, 189, 248, 0.22), transparent);
    pointer-events: none;
  }
  svg, canvas { width: 100%; max-width: 100%; height: auto; position: relative; display: block; }
  circle.point-hit { cursor: pointer; outline: none; }
  .svg-label {
    fill: var(--svg-label); stroke: var(--svg-label-stroke);
    stroke-width: 5; paint-order: stroke; stroke-linejoin: round; font-weight: 700;
  }
  .svg-orbit { fill: none; stroke: var(--orbit-line); stroke-dasharray: 4 5; stroke-width: 1.6; }
  circle.point-hit:focus-visible { stroke: var(--accent); stroke-width: 2; }
  .radar-stage { position: relative; width: 100%; min-width: 0; }
  /* Cena em escala ocupa a largura do painel; altura limitada à
     viewport para não virar um quadrado de 1600px em telas grandes. */
  svg.planets-svg { width: 100%; height: auto; margin: 0 auto; }
  .closest-callout {
    min-height: 44px; margin: 0.5rem 0 0.25rem; padding: 0.55rem 1rem;
    border: 1px solid var(--accent); border-radius: 999px; cursor: pointer;
    background: var(--button-active-bg); color: var(--text-title); font-size: 0.9rem;
  }
  .radar-empty { color: var(--text-body); margin: 0.5rem 0; }
  /* Filtro mostrar/ocultar planetas: alvo de toque >= 44px, foco visível. */
  .planets-toggle {
    display: inline-flex; align-items: center; gap: 0.5rem;
    min-height: 44px; padding: 0.55rem 1rem; border-radius: 999px;
    border: 1px solid var(--border-strong); background: var(--panel-soft);
    color: var(--text-body); font-size: 0.9rem; font-weight: 700; cursor: pointer;
  }
  .planets-toggle input { width: 18px; height: 18px; accent-color: #38bdf8; cursor: pointer; }
  .planets-toggle input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .planets-toggle[aria-disabled="true"] { opacity: 0.45; cursor: not-allowed; }
  .planets-toggle input:disabled { cursor: not-allowed; }
  .planets-hidden-hint { color: var(--text-muted); font-size: 0.82rem; margin: 0.15rem 0 0.4rem; }
  .radar-tooltip {
    position: absolute; top: 0.5rem; left: 50%; transform: translateX(-50%); z-index: 3;
    max-width: 92%; padding: 0.5rem 0.8rem; border-radius: 0.75rem; pointer-events: none;
    background: var(--tooltip-bg); border: 1px solid var(--border-strong);
    color: var(--text-title); font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .legend i.diamond { border-radius: 2px; transform: rotate(45deg); }
  .planet-detail {
    position: relative; display: grid; gap: 0.3rem; text-align: left;
    width: min(100%, 720px); margin: 0.6rem auto; padding: 0.9rem 1rem;
    background: var(--panel-soft); border: 1px solid var(--border-strong); border-radius: 1rem;
    color: var(--text-body); font-size: 0.9rem; line-height: 1.5;
  }
  .planet-detail strong { color: var(--text-title); font-size: 1.05rem; }
  .legend {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem 1.1rem;
    color: var(--text-body);
    font-size: 0.82rem;
  }
  .legend i {
    display: inline-block;
    width: 0.65rem; height: 0.65rem;
    border-radius: 50%;
    margin-right: 0.4rem;
  }
`;
export const NextPanel = styled(Panel)`
  display: flex;
  flex-direction: column;
  .next-name {
    font-size: clamp(1.35rem, 3vw, 1.8rem);
    font-weight: 700;
    line-height: 1.2;
    overflow-wrap: anywhere;
    margin-top: 0.2rem;
  }
  .next-when { color: var(--text-body); margin-top: 0.4rem; line-height: 1.55; }
  .countdown {
    font-family: Poppins, Inter, sans-serif;
    font-size: clamp(1.6rem, 7vw, 3rem);
    white-space: nowrap;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.05;
    margin: 1rem 0 0.2rem;
    font-variant-numeric: tabular-nums;
  }
  .countdown-label { color: var(--text-muted); font-size: 0.85rem; }
  .day-chart { margin-top: 1.3rem; }
  .next-facts { display: grid; gap: 0.55rem; margin-top: 1.1rem; }
  .next-facts div { display: flex; justify-content: space-between; gap: 1rem; border-top: 1px solid rgba(148,184,255,.14); padding-top: 0.55rem; }
  .next-facts dt { color: var(--text-muted); font-size: 0.82rem; }
  .next-facts dd { color: var(--text-title); font-weight: 700; font-size: 0.88rem; text-align: right; }
  .day-chart h3 { font-size: 0.95rem; font-weight: 700; }
`;
export const Stats = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.7rem;
  margin-top: 1.25rem;
  div {
    background: var(--panel-soft);
    border: 1px solid rgba(148, 184, 255, 0.14);
    border-radius: 1rem;
    padding: 0.95rem;
  }
  strong { display: block; font-size: 1.5rem; line-height: 1.1; font-variant-numeric: tabular-nums; }
  span { color: var(--text-muted); font-size: 0.78rem; line-height: 1.4; display: block; margin-top: 0.3rem; }
  @media (max-width: 560px) {
    grid-template-columns: 1fr 1fr;
    div { padding: 0.75rem; min-width: 0; }
    div:last-child { grid-column: 1 / -1; }
    strong { font-size: 1.2rem; }
  }
`;
export const Controls = styled(Panel)`
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) auto auto auto;
  gap: 0.75rem;
  align-items: end;
  label { color: var(--text-body); display: grid; gap: 0.45rem; font-size: 0.82rem; font-weight: 700; }
  input, select {
    min-height: 48px;
    width: 100%;
    border: 1px solid var(--border);
    border-radius: 0.85rem;
    background: var(--input-bg);
    color: var(--text-title);
    padding: 0 0.95rem;
  }
  input::placeholder { color: var(--text-muted); }
  input:focus, select:focus { border-color: var(--border-strong); outline: none; box-shadow: 0 0 0 3px rgba(110,231,255,.18); }
  .filter-summary { grid-column: 1 / -1; color: var(--text-muted); font-size: 0.86rem; }
  .chips-row {
    grid-column: 1 / -1;
    display: flex;
    gap: 0.75rem;
    align-items: flex-start;
    margin-top: 0.35rem;
  }
  .chips-row > :first-child { flex: 1 1 auto; min-width: 0; }
  .chips-actions { display: flex; gap: 0.5rem; flex: 0 0 auto; }
  .chips-actions button { min-height: 44px; padding: 0.5rem 0.95rem; font-size: 0.86rem; white-space: nowrap; }
  @media (max-width: 1100px) { grid-template-columns: minmax(0,1fr) minmax(0,1fr); }
  @media (max-width: 640px) {
    .filter-summary { grid-column: 1 / -1; color: var(--text-muted); font-size: 0.86rem; }
  .chips-row { flex-direction: column; }
    .chips-actions { width: 100%; }
    .chips-actions button { flex: 1; }
  }
  @media (max-width: 540px) { grid-template-columns: minmax(0, 1fr); button { min-width: 0; white-space: normal; } }
`;
export const Button = styled.button<{ active?: boolean }>`
  min-height: 48px;
  border: 1px solid ${({ active }) => (active ? "var(--accent)" : "var(--border)")};
  border-radius: 999px;
  background: ${({ active }) => (active ? "var(--button-active-bg)" : "var(--button-bg)")};
  color: var(--text-title);
  font-weight: 700;
  font-size: 0.9rem;
  padding: 0.6rem 1.05rem;
  transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
  &:hover:not(:disabled) { border-color: var(--accent); transform: translateY(-1px); }
`;
export const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;
  max-width: 100%;
  padding-bottom: 0.25rem;
  scrollbar-width: thin;
  button { min-height: 44px; padding: 0.5rem 0.85rem; font-size: 0.86rem; white-space: nowrap; flex: 0 0 auto; }
`;
export const DayChart = styled.div`
  display: grid;
  align-items: end;
  gap: 0.45rem;
  min-height: 128px;
  padding-top: 0.6rem;
  button { text-align: center; color: var(--text-body); font-size: 0.78rem; line-height: 1.45; min-width: 44px; min-height: 44px; background: none; border: 1px solid transparent; border-radius: 0.75rem; cursor: pointer; padding: 0.25rem 0; }
  button.active { border-color: var(--accent); background: var(--button-active-bg); }
  button strong { color: var(--text-title); font-size: 0.85rem; }
  i {
    display: block;
    margin: 0 auto 0.5rem;
    width: min(2rem, 78%);
    min-height: 14px;
    border-radius: 999px 999px 0.3rem 0.3rem;
    background: linear-gradient(180deg, var(--accent), var(--accent-2));
    box-shadow: 0 8px 24px rgba(110, 231, 255, 0.22);
  }
`;
export const ResultsHead = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 0.6rem 1rem;
  padding: 0.4rem 0.2rem 0;
  h2 { font-size: 1.35rem; }
  p { color: var(--text-muted); font-size: 0.9rem; }
`;
export const Cards = styled.div`
  display: grid;
  align-items: start;
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 1rem;
  @media (max-width: 560px) { grid-template-columns: minmax(0, 1fr); }
`;
export const Card = styled.article.attrs({ "data-pointer-surface": "card" })<{ danger: boolean; selected?: boolean; minimized?: boolean }>`
  /* Minimizado não herda a altura intrínseca do expandido nem estica na linha. */
  content-visibility: ${({ minimized }) => (minimized ? "visible" : "auto")};
  contain-intrinsic-size: auto ${({ minimized }) => (minimized ? "110px" : "340px")};
  align-self: start;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  background: var(--card-grad);
  border: 1px solid ${({ danger, selected }) =>
    selected ? "var(--accent)" : danger ? "rgba(255,122,144,0.5)" : "var(--border)"};
  border-radius: var(--radius);
  padding: 1.15rem;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  transition: transform 0.15s ease, border-color 0.15s ease;
  &:hover { transform: translateY(-2px); border-color: var(--border-strong); }
  h3 { font-size: 1.12rem; margin: 0.7rem 0 0.25rem; overflow-wrap: anywhere; }
  .when { color: var(--text-muted); font-size: 0.86rem; }
  .distance {
    display: flex; align-items: baseline; gap: 0.45rem;
    margin: 1rem 0 0.35rem;
  }
  .distance strong { font-size: 1.85rem; line-height: 1; font-variant-numeric: tabular-nums; }
  .distance span { color: var(--text-body); font-size: 0.85rem; }
  .meter {
    position: relative;
    height: 0.45rem; border-radius: 999px;
    background: linear-gradient(90deg, rgba(255,122,144,.55), rgba(110,231,255,.35));
    margin: 0.35rem 0.35rem 0.3rem;
  }
  .meter i {
    position: absolute; top: 50%;
    width: 0.95rem; height: 0.95rem; border-radius: 50%;
    transform: translate(-50%, -50%);
    background: var(--text-title);
    border: 3px solid var(--accent);
    box-shadow: 0 2px 10px rgba(0,0,0,.45);
  }
  .meter-scale {
    display: flex; justify-content: space-between; gap: 0.5rem;
    color: var(--text-muted); font-size: 0.72rem; margin-bottom: 1rem;
  }
  .metrics {
    display: grid; grid-template-columns: 1fr 1fr; gap: 0.7rem;
    margin-bottom: 1rem;
  }
  .metrics div { background: var(--panel-soft); border-radius: 0.85rem; padding: 0.75rem; }
  .metrics dt { color: var(--text-muted); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; }
  .metrics dd { color: var(--text-title); font-size: 0.9rem; font-weight: 650; line-height: 1.45; margin-top: 0.3rem; }
  .metrics dd small { display: block; color: var(--text-muted); font-weight: 500; }
  .card-action { margin-top: auto; width: 100%; }
`;
export const CardTop = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  align-items: center;
  min-width: 0;
  flex-wrap: wrap;
`;
export const FavoriteButton = styled(Button)`
  min-width: 48px;
  padding: 0.6rem 0.8rem;
  font-size: 1.05rem;
  line-height: 1;
`;
export const Badge = styled.span<{ danger: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border-radius: 999px;
  padding: 0.35rem 0.7rem;
  font-size: 0.74rem;
  font-weight: 800;
  color: ${({ danger }) => (danger ? "var(--badge-danger-text)" : "var(--badge-ok-text)")};
  background: ${({ danger }) => (danger ? "var(--badge-danger-bg)" : "var(--badge-ok-bg)")};
  border: 1px solid ${({ danger }) => (danger ? "rgba(255,122,144,.45)" : "rgba(94,234,160,.35)")};
`;
export const Detail = styled(Panel)`
  border-color: var(--border-strong);
  h2 { font-size: 1.5rem; overflow-wrap: anywhere; }
  p { color: var(--text-body); line-height: 1.65; }
  a { color: var(--accent); font-weight: 700; }
  .detail-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
    gap: 0.75rem;
    margin: 1.1rem 0;
  }
  .detail-grid div { background: var(--panel-soft); border-radius: 0.95rem; padding: 0.9rem; }
  .detail-grid dt { color: var(--text-muted); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; }
  .detail-grid dd { font-size: 1.02rem; font-weight: 700; line-height: 1.45; margin-top: 0.35rem; overflow-wrap: anywhere; }
`;
export const Message = styled(Panel)`
  text-align: center;
  padding: clamp(2rem, 6vw, 3.5rem) 1.25rem;
  h2 { margin-bottom: 0.6rem; }
  p { color: var(--text-body); line-height: 1.65; margin: 0 auto 1.2rem; max-width: 520px; }
  .orbit {
    width: 4.5rem; height: 4.5rem; margin: 0 auto 1.2rem;
    border: 1px solid var(--border-strong); border-radius: 50%;
    display: grid; place-items: center; position: relative;
  }
  .orbit::before {
    content: ""; width: 1.1rem; height: 1.1rem; border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #bff3ff, #38bdf8 65%, #0369a1);
  }
  .orbit::after {
    content: ""; position: absolute; width: 0.55rem; height: 0.55rem; border-radius: 50%;
    background: var(--accent); top: 0.35rem; right: 0.65rem;
    box-shadow: 0 0 18px var(--accent);
  }
`;
export const Footer = styled.footer`
  color: var(--text-muted);
  font-size: 0.86rem;
  line-height: 1.65;
  text-align: center;
  padding: 0.5rem 1rem 0;
  a { color: var(--accent); }
`;

/* Em fluxo, logo apos o radar: fixed no rodape sobrepunha slider, data
   e "Mostrar planetas" no meio da pagina (padding no fim nao resolve). */
export const SelectionSheet = styled.div.attrs({ "data-pointer-surface": "card" })`
  width: min(720px, 100%);
  margin: 0 auto;
  display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;
  padding: 0.7rem 0.8rem; border-radius: 1.1rem;
  background: var(--sheet-bg); border: 1px solid var(--border-strong); color: var(--text-title);
  box-shadow: var(--shadow);
  div { flex: 1 1 220px; min-width: 0; display: grid; gap: 0.15rem; }
  strong { overflow-wrap: anywhere; color: var(--text-title); font-size: 1rem; }
  span { color: var(--text-body); font-size: 0.88rem; }
  button { min-height: 44px; flex: 0 0 auto; white-space: nowrap; color: var(--text-title); background: var(--button-active-bg); border-color: var(--border-strong); }
`;

export const NextFive = styled(Panel)`
  h2 { font-size: 1.2rem; color: var(--text-title); }
  .next-five-hint { color: var(--text-body); font-size: 0.92rem; line-height: 1.55; margin-top: 0.3rem; }
  .next-five-strip {
    display: flex; gap: 0.75rem; margin-top: 0.9rem;
    @media (min-width: 1100px) { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); overflow-x: visible; }
    overflow-x: auto; padding-bottom: 0.35rem;
    -webkit-overflow-scrolling: touch; overscroll-behavior-x: contain;
    scrollbar-width: thin; max-width: 100%;
  }
  .next-five-item {
    flex: 1 1 205px; min-width: min(205px, 82vw);
    display: flex; flex-direction: column; gap: 0.3rem;
    background: var(--panel-soft); border: 1px solid var(--border);
    border-radius: 1rem; padding: 0.9rem;
  }
  .next-five-item.selected {
    border: 2px solid var(--accent);
    background: var(--button-active-bg);
    box-shadow: 0 0 0 3px var(--button-active-bg), var(--shadow);
  }
  .next-five-item strong { color: var(--text-title); overflow-wrap: anywhere; }
  .next-five-item .when { color: var(--text-body); font-size: 0.86rem; }
  .next-five-item .lunar { color: var(--text-body); font-size: 0.9rem; font-weight: 700; font-variant-numeric: tabular-nums; }
  .next-five-item button {
    margin-top: auto; min-height: 44px; width: 100%;
    white-space: nowrap; font-size: 0.86rem; padding: 0.55rem 0.6rem;
    color: var(--text-title); background: var(--button-active-bg); border-color: var(--border-strong);
  }
`;
