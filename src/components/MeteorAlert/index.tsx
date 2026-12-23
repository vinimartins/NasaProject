import { useEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { usePrefs } from "../../preferences";

/**
 * Simulação fictícia de meteoro perigoso em página inteira.
 * Cena SVG procedural (sem assets externos, leve): Terra com oceanos,
 * continentes, nuvens, terminador e atmosfera; meteoro rochoso
 * irregular com crateras, facetas, textura, rastro de plasma e
 * faíscas; impacto com flash, onda de choque e ejeção. Claramente
 * rotulado como simulação, fecha com botão/Esc/clique no fundo e
 * respeita prefers-reduced-motion (cena estática, sem pulso).
 */
const pulse = keyframes`
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: .78; transform: scale(1.035); }
`;
const vignette = keyframes`
  0%, 100% { opacity: .45; }
  50% { opacity: .9; }
`;
const flight = keyframes`
  0% { transform: translate(-260px, 40px) rotate(27deg) scale(.42); opacity: 0; }
  7% { opacity: 1; }
  72% { transform: translate(905px, 408px) rotate(27deg) scale(1.02); opacity: 1; }
  80% { transform: translate(972px, 442px) rotate(27deg) scale(1.1); opacity: 0; }
  100% { transform: translate(972px, 442px) rotate(27deg) scale(1.1); opacity: 0; }
`;
const tumble = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(52deg); }
`;
const flicker = keyframes`
  0%, 100% { opacity: .82; }
  45% { opacity: 1; }
  70% { opacity: .66; }
`;
const sparkFly = keyframes`
  0% { transform: translate(0, 0); opacity: 0; }
  18% { opacity: 1; }
  100% { transform: translate(-190px, 26px); opacity: 0; }
`;
const flash = keyframes`
  0%, 73% { transform: scale(.15); opacity: 0; }
  79% { opacity: 1; }
  88%, 100% { transform: scale(2.5); opacity: 0; }
`;
const shock = keyframes`
  0%, 74% { transform: scale(.12); opacity: 0; }
  80% { opacity: .95; }
  100% { transform: scale(2.9); opacity: 0; }
`;
const ejecta = keyframes`
  0%, 74% { transform: translate(0, 0) scale(.4); opacity: 0; }
  80% { opacity: 1; }
  100% { transform: translate(-150px, -120px) scale(1.15); opacity: 0; }
`;
const shake = keyframes`
  0%, 76%, 100% { transform: translate(0, 0); }
  80% { transform: translate(7px, -5px); }
  84% { transform: translate(-7px, 5px); }
  88% { transform: translate(4px, 3px); }
  92% { transform: translate(-3px, -2px); }
`;
const cloudDrift = keyframes`
  from { transform: translateX(-14px); }
  to { transform: translateX(18px); }
`;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 90;
  overflow: hidden;
  background: #01030d;
  color: #fff;
  .scene {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    animation: ${shake} 9s ease-in-out both;
  }
  .vignette {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(ellipse at center, transparent 50%, rgba(220, 38, 38, .52) 100%);
    animation: ${vignette} 1.1s ease-in-out infinite;
  }
  .banner {
    position: absolute;
    top: clamp(.7rem, 3.5vh, 2rem);
    left: 50%;
    transform: translateX(-50%);
    text-align: center;
    width: min(94vw, 780px);
    padding: .55rem 1rem .7rem;
    border-radius: 18px;
    background: rgba(30, 2, 2, .55);
    border: 1px solid rgba(248, 113, 113, .55);
    backdrop-filter: blur(3px);
  }
  .alert {
    display: inline-block;
    font-size: clamp(2.2rem, 8vw, 4.6rem);
    line-height: 1;
    font-weight: 900;
    letter-spacing: .14em;
    color: #fecaca;
    text-shadow: 0 0 26px rgba(239, 68, 68, .95), 0 2px 0 #7f1d1d;
    animation: ${pulse} 1.1s ease-in-out infinite;
  }
  .simulation {
    display: block;
    margin-top: .3rem;
    font-weight: 800;
    letter-spacing: .3em;
    font-size: clamp(.7rem, 2.3vw, .95rem);
    color: #fde68a;
  }
  .meteor-flight { animation: ${flight} 9s cubic-bezier(.5, .05, .7, .25) both; }
  .rock { animation: ${tumble} 9s linear both; transform-origin: 0 0; }
  .plasma { animation: ${flicker} .32s ease-in-out infinite; }
  .spark { animation: ${sparkFly} 1.15s linear infinite; }
  .flash { transform-origin: 972px 442px; animation: ${flash} 9s ease-out both; }
  .shock { transform-origin: 972px 442px; animation: ${shock} 9s ease-out both; }
  .ejecta { animation: ${ejecta} 9s ease-out both; }
  .clouds { animation: ${cloudDrift} 9s ease-in-out both; }
  .caption {
    position: absolute;
    left: clamp(.8rem, 4vw, 3rem);
    bottom: clamp(.9rem, 4.5vh, 2.4rem);
    width: min(88vw, 520px);
    text-align: left;
    font-size: clamp(.92rem, 2.5vw, 1.06rem);
    line-height: 1.55;
    color: #fee2e2;
    text-shadow: 0 1px 10px rgba(0,0,0,.9);
  }
  .caption strong { display: block; color: #fff; margin-bottom: .3rem; }
  .close {
    position: absolute;
    top: 1rem;
    right: 1rem;
    min-height: 48px;
    padding: .6rem 1.1rem;
    border-radius: 999px;
    border: 1px solid rgba(254, 202, 202, .85);
    background: rgba(69, 10, 10, .85);
    color: #fff;
    font-weight: 800;
    cursor: pointer;
  }
  @media (prefers-reduced-motion: reduce) {
    .scene, .vignette, .alert, .rock, .plasma, .spark, .flash,
    .shock, .ejecta, .clouds { animation: none; }
    .flash, .shock, .ejecta { opacity: 0; }
    .meteor-flight {
      animation: none;
      transform: translate(620px, 300px) rotate(27deg) scale(.9);
      opacity: 1;
    }
  }
`;

/** Estrelas determinísticas (mesma cena a cada abertura, sem Math.random). */
const STARS = Array.from({ length: 170 }, (_, i) => {
  const x = (i * 613 + 97) % 1600;
  const y = (i * 389 + 53) % 900;
  const r = ((i * 7) % 10) / 6 + 0.5;
  const o = 0.25 + ((i * 13) % 70) / 100;
  return { x, y, r, o };
});

/** Faíscas do rastro: posição/atraso determinísticos atrás da rocha. */
const SPARKS = Array.from({ length: 30 }, (_, i) => ({
  x: -70 - ((i * 47) % 330),
  y: ((i * 31) % 64) - 32,
  r: 1.6 + ((i * 3) % 5),
  delay: (i % 10) * 0.11,
  warm: i % 3 !== 0,
}));

/** Contorno irregular da rocha (não é um círculo). */
const ROCK_PATH =
  "M-72,-18 L-52,-52 L-16,-68 L26,-60 L58,-38 L74,-4 L62,34 L34,62 L-6,72 L-44,54 L-68,22 Z";

export function MeteorAlert({ onClose }: { onClose: () => void }) {
  const { t } = usePrefs();
  const [run, setRun] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <Overlay
      role="alertdialog"
      aria-modal="true"
      aria-label={`${t("meteorAlert")} — ${t("meteorSimulation")}`}
      onClick={onClose}
    >
      <svg
        key={run}
        className="scene"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="ma-space" cx="72%" cy="62%" r="85%">
            <stop offset="0%" stopColor="#12224d" />
            <stop offset="42%" stopColor="#060b24" />
            <stop offset="100%" stopColor="#01030d" />
          </radialGradient>
          <radialGradient id="ma-earth-glow" cx="50%" cy="50%" r="50%">
            <stop offset="62%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="82%" stopColor="#38bdf8" stopOpacity=".28" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ma-ocean" cx="34%" cy="28%" r="82%">
            <stop offset="0%" stopColor="#5b8fc4" />
            <stop offset="34%" stopColor="#17548f" />
            <stop offset="68%" stopColor="#0b3f8f" />
            <stop offset="100%" stopColor="#041b47" />
          </radialGradient>
          <linearGradient id="ma-land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5d7d55" />
            <stop offset="55%" stopColor="#3d5c3a" />
            <stop offset="100%" stopColor="#8a7a45" />
          </linearGradient>
          <radialGradient id="ma-terminator" cx="30%" cy="26%" r="86%">
            <stop offset="52%" stopColor="#000" stopOpacity="0" />
            <stop offset="82%" stopColor="#000" stopOpacity=".38" />
            <stop offset="100%" stopColor="#000" stopOpacity=".78" />
          </radialGradient>
          <radialGradient id="ma-rock" cx="32%" cy="26%" r="88%">
            <stop offset="0%" stopColor="#9c8a74" />
            <stop offset="38%" stopColor="#57463a" />
            <stop offset="72%" stopColor="#3d2f26" />
            <stop offset="100%" stopColor="#17100c" />
          </radialGradient>
          <linearGradient id="ma-plasma" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0" />
            <stop offset="55%" stopColor="#ea580c" stopOpacity=".38" />
            <stop offset="84%" stopColor="#fbbf24" stopOpacity=".85" />
            <stop offset="100%" stopColor="#fff7ed" />
          </linearGradient>
          <radialGradient id="ma-flash" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="34%" stopColor="#fde68a" />
            <stop offset="68%" stopColor="#f97316" stopOpacity=".75" />
            <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
          </radialGradient>
          <filter id="ma-soft" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id="ma-softer" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <filter id="ma-rock-texture">
            <feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="4" seed="7" />
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .9 .9 .9 0 -.55" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>
          <clipPath id="ma-earth-clip">
            <circle cx="1160" cy="570" r="192" />
          </clipPath>
          <clipPath id="ma-rock-clip">
            <path d={ROCK_PATH} />
          </clipPath>
        </defs>

        <rect width="1600" height="900" fill="url(#ma-space)" />
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e0f2fe" opacity={s.o} />
        ))}

        {/* Terra procedural: atmosfera, oceanos, continentes, nuvens */}
        <circle cx="1160" cy="570" r="270" fill="url(#ma-earth-glow)" />
        <circle cx="1160" cy="570" r="192" fill="url(#ma-ocean)" />
        <g clipPath="url(#ma-earth-clip)" transform="translate(-85,-80) scale(0.92) translate(100,55)">
          <path fill="url(#ma-land)" opacity=".82" d="M1052,520 q58,-72 138,-58 q64,10 52,58 q-8,40 -54,44 q-16,34 -58,30 q-62,-6 -78,-74 Z" />
          <path fill="url(#ma-land)" opacity=".8" d="M1128,648 q52,-18 82,22 q26,42 -6,92 q-26,44 -62,30 q-38,-16 -34,-70 q2,-48 20,-74 Z" />
          <path fill="url(#ma-land)" opacity=".82" d="M1308,500 q88,-44 150,10 q52,46 18,96 q-30,42 -92,34 q-66,-8 -88,-56 q-16,-52 12,-84 Z" />
          <path fill="url(#ma-land)" opacity=".76" d="M1362,700 q70,-26 112,22 q34,42 -8,78 q-44,34 -96,6 q-44,-28 -36,-66 q4,-28 28,-40 Z" />
          <path fill="#d9c98f" opacity=".5" d="M1170,470 q44,-20 76,4 q-30,22 -76,-4 Z M1330,612 q52,-14 84,14 q-44,20 -84,-14 Z" />
          <ellipse cx="1245" cy="428" rx="150" ry="34" fill="#f8fafc" opacity=".9" filter="url(#ma-soft)" />
          <g className="clouds" fill="#ffffff" opacity=".42" filter="url(#ma-softer)">
            <path d="M1040,560 q90,-34 190,-8 q-70,30 -190,8 Z" />
            <path d="M1180,700 q120,-40 230,-6 q-96,36 -230,6 Z" />
            <path d="M1085,640 q70,-24 140,-4 q-58,24 -140,4 Z" />
            <path d="M1300,540 q86,-26 160,-2 q-66,26 -160,2 Z" />
          </g>
          <circle cx="1160" cy="570" r="192" fill="url(#ma-terminator)" />
        </g>
        <circle cx="1160" cy="570" r="194" fill="none" stroke="#7dd3fc" strokeWidth="3" opacity=".75" />
        <circle cx="1160" cy="570" r="206" fill="none" stroke="#38bdf8" strokeWidth="10" opacity=".22" filter="url(#ma-soft)" />

        {/* Meteoro: rastro de plasma, faíscas e rocha com crateras */}
        <g className="meteor-flight">
          <g className="plasma">
            <path d="M-720,0 L-58,-13 Q-18,0 -58,15 Z" fill="url(#ma-plasma)" opacity=".38" filter="url(#ma-softer)" />
            <path d="M-560,0 L-52,-8 Q-14,0 -52,10 Z" fill="url(#ma-plasma)" opacity=".62" filter="url(#ma-soft)" />
            <path d="M-420,0 L-46,-4 Q-10,0 -46,5 Z" fill="#fff7ed" opacity=".85" filter="url(#ma-soft)" />
          </g>
          {SPARKS.map((s, i) => (
            <circle
              key={i}
              className="spark"
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={s.warm ? "#fbbf24" : "#fff7ed"}
              style={{ animationDelay: `${s.delay}s` }}
            />
          ))}
          <circle cx="-6" cy="0" r="64" fill="#f97316" opacity=".26" filter="url(#ma-softer)" />
          <g className="rock">
            <path d={ROCK_PATH} fill="url(#ma-rock)" stroke="#0c0705" strokeWidth="3" />
            <g clipPath="url(#ma-rock-clip)">
              <path d="M-72,-18 L-16,-68 L8,-6 L-30,34 L-68,22 Z" fill="#ffffff" opacity=".13" />
              <path d="M26,-60 L74,-4 L34,62 L8,-6 Z" fill="#000000" opacity=".28" />
              <path d="M-30,34 L8,-6 L34,62 L-6,72 L-44,54 Z" fill="#000000" opacity=".18" />
              <rect x="-80" y="-80" width="160" height="160" fill="#000" filter="url(#ma-rock-texture)" opacity=".5" />
              <g fill="#241812" stroke="#9a7d63" strokeWidth="2">
                <ellipse cx="-26" cy="-26" rx="17" ry="12" transform="rotate(-18 -26 -26)" />
                <ellipse cx="28" cy="8" rx="21" ry="15" transform="rotate(14 28 8)" />
                <ellipse cx="-8" cy="38" rx="13" ry="9" />
                <ellipse cx="40" cy="-34" rx="10" ry="7" />
                <ellipse cx="-46" cy="18" rx="9" ry="6" />
              </g>
              
            </g>
            <path d="M58,-38 L74,-4 L62,34" fill="none" stroke="#fdba74" strokeWidth="4" strokeLinecap="round" opacity=".9" filter="url(#ma-soft)" />
          </g>
        </g>

        {/* Impacto simulado na atmosfera */}
        <g className="ejecta" fill="#fbbf24">
          <circle cx="972" cy="442" r="7" />
          <circle cx="944" cy="420" r="5" />
          <circle cx="998" cy="412" r="4" />
          <circle cx="960" cy="470" r="5" />
          <circle cx="922" cy="450" r="3.5" />
        </g>
        <circle className="flash" cx="972" cy="442" r="120" fill="url(#ma-flash)" />
        <circle className="shock" cx="972" cy="442" r="92" fill="none" stroke="#fecaca" strokeWidth="5" opacity=".9" />
        <circle className="shock" cx="972" cy="442" r="62" fill="none" stroke="#fdba74" strokeWidth="3" opacity=".8" />
      </svg>
      <div className="vignette" aria-hidden="true" />
      <div className="banner" aria-hidden="true">
        <span className="alert">⚠ {t("meteorAlert")} ⚠</span>
        <span className="simulation">{t("meteorSimulation")}</span>
      </div>
      <p className="caption">
        <strong>{t("meteorImpact")} · {t("meteorSimulation")}</strong>
        {t("meteorText")}
      </p>
      <button
        type="button"
        className="close"
        style={{ right: "auto", left: "1rem" }}
        onClick={(event) => {
          event.stopPropagation();
          setRun((r) => r + 1);
        }}
      >
        {t("replayMeteor")}
      </button>
      <button
        ref={closeRef}
        type="button"
        className="close"
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
      >
        ✕ {t("closeSimulation")}
      </button>
    </Overlay>
  );
}
