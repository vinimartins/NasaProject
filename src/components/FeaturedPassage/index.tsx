import { useEffect, useState } from "react";
import styled from "styled-components";
import { Approach, LUNAR_DISTANCE_KM } from "../../domain/asteroids";

/**
 * Destaque da passagem do 2026 YV, conferido nos dados de aproximação
 * da NASA/JPL CNEOS: 21/12/2026 às 10:01 UTC = 07:01 em São Paulo,
 * a 2,658 distâncias lunares. Fica fora do fluxo da API para aparecer
 * mesmo se a consulta da semana estiver em cache ou indisponível.
 */
export const FEATURED_PASSAGE = {
  name: "2026 YV",
  // 2026-12-21T07:01:00-03:00 (America/Sao_Paulo)
  approachAtMs: Date.UTC(2026, 11, 21, 10, 1, 0),
  lunarDistances: 2.658,
  diameterMeters: "40–89 m",
  velocityKmS: "8,8 km/s",
};

/** O destaque também entra nos dados: cards, busca, radar e painel. */
export function featuredApproach(): Approach {
  return {
    id: "featured-2026-yv",
    name: FEATURED_PASSAGE.name,
    hazardous: false,
    diameterMinKm: 0.04,
    diameterMaxKm: 0.089,
    approachAt: new Date(FEATURED_PASSAGE.approachAtMs),
    distanceKm: FEATURED_PASSAGE.lunarDistances * LUNAR_DISTANCE_KM,
    velocityKmh: 8.8 * 3600,
    jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2026%20YV",
  };
}

export function isFeaturedActive(nowMs: number): boolean {
  return nowMs < FEATURED_PASSAGE.approachAtMs
    && FEATURED_PASSAGE.approachAtMs - nowMs <= 7 * 86400000;
}

/** Inclui o destaque sem duplicar se a API já trouxer o 2026 YV. */
export function withFeaturedApproach(items: Approach[], nowMs = Date.now()): Approach[] {
  if (!isFeaturedActive(nowMs)) return items;
  const featured = featuredApproach();
  const rest = items.filter(
    (item) => item.name.replace(/[()]/g, "").trim().toLowerCase() !== "2026 yv"
  );
  return [...rest, featured];
}

export function featuredCountdown(nowMs: number): string {
  const diff = FEATURED_PASSAGE.approachAtMs - nowMs;
  if (diff <= 0) return "passagem agora";
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
}

const Wrap = styled.article.attrs({ "data-pointer-surface": "card" })`
  margin: 0 0 1rem;
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
  padding: 1.1rem 1.25rem;
  border-radius: 18px;
  border: 1px solid rgba(110, 231, 255, 0.45);
  background: linear-gradient(135deg, rgba(14, 42, 92, 0.88), rgba(4, 10, 32, 0.92));
  box-shadow: 0 0 32px rgba(56, 189, 248, 0.22);
  color: #eaf2ff;

  .kicker {
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    font-size: 0.72rem;
    font-weight: 800;
    color: #6ee7ff;
  }
  h2 {
    margin: 0.3rem 0 0.2rem;
    font-size: clamp(1.5rem, 4vw, 2.2rem);
    line-height: 1.1;
  }
  .when {
    margin: 0;
    color: #c9d4f2;
  }
  .grid {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem 2rem;
    margin-top: 0.9rem;
    align-items: end;
  }
  @media (max-width: 560px) {
    padding: 1rem;
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.9rem 1rem;
      align-items: start;
    }
    .grid > :first-child { grid-column: 1 / -1; }
    .countdown {
      display: block;
      font-size: clamp(1.4rem, 7.5vw, 2rem);
      white-space: nowrap;
      letter-spacing: -0.02em;
    }
    h2 { font-size: clamp(1.35rem, 6.5vw, 1.6rem); overflow-wrap: break-word; }
    .fact strong { font-size: 1.1rem; }
  }
  .countdown {
    font-size: clamp(1.6rem, 5vw, 2.6rem);
    font-variant-numeric: tabular-nums;
    color: #fff;
    line-height: 1;
  }
  .label {
    display: block;
    margin-top: 0.3rem;
    font-size: 0.8rem;
    color: #c9d4f2;
  }
  .fact strong {
    font-size: 1.25rem;
    color: #6ee7ff;
  }
  .source {
    margin: 0.9rem 0 0;
    font-size: 0.8rem;
    color: #93a7d4;
  }
`;

export function FeaturedPassage() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (!isFeaturedActive(now)) return null;

  return (
    <Wrap aria-label="Destaque: passagem do asteroide 2026 YV">
      <p className="kicker">Destaque da semana</p>
      <h2>Asteroide 2026 YV passa perto da Terra</h2>
      <p className="when">
        Segunda, 21/12 às 07:01 (São Paulo) · 2,658 distâncias lunares
      </p>
      <div className="grid">
        <div>
          <strong className="countdown">{featuredCountdown(now)}</strong>
          <span className="label">contagem regressiva ao vivo</span>
        </div>
        <div className="fact">
          <strong>2,658×</strong>
          <span className="label">a distância da Lua</span>
        </div>
        <div className="fact">
          <strong>{FEATURED_PASSAGE.diameterMeters}</strong>
          <span className="label">diâmetro estimado</span>
        </div>
        <div className="fact">
          <strong>{FEATURED_PASSAGE.velocityKmS}</strong>
          <span className="label">velocidade relativa</span>
        </div>
      </div>
      <p className="source">
        Dados de aproximação da NASA/JPL CNEOS. Passagem segura, sem risco de
        impacto.
      </p>
    </Wrap>
  );
}
