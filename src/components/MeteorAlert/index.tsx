import { useEffect, useRef } from "react";
import styled, { keyframes } from "styled-components";
import { usePrefs } from "../../preferences";

/**
 * Simulação fictícia de meteoro perigoso em página inteira: overlay
 * com sinal ALERTA pulsante, meteoro atravessando em direção à Terra
 * e impacto simulado. Claramente rotulado como simulação (nenhum
 * dado real), leve (transform/opacity), fecha com botão/Esc/clique
 * no fundo e respeita prefers-reduced-motion (sem voo nem pulso).
 */
const pulse = keyframes`
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: .72; transform: scale(1.045); }
`;
const vignette = keyframes`
  0%, 100% { opacity: .55; }
  50% { opacity: .95; }
`;
const flight = keyframes`
  0% { transform: translate(-12vw, -8vh) rotate(24deg) scale(.55); opacity: 0; }
  8% { opacity: 1; }
  78% { transform: translate(68vw, 58vh) rotate(24deg) scale(1.15); opacity: 1; }
  88%, 100% { transform: translate(76vw, 66vh) rotate(24deg) scale(1.3); opacity: 0; }
`;
const shock = keyframes`
  0%, 76% { transform: scale(.2); opacity: 0; }
  84% { opacity: .95; }
  100% { transform: scale(2.6); opacity: 0; }
`;
const shake = keyframes`
  0%, 78%, 100% { transform: translate(0, 0); }
  82% { transform: translate(6px, -4px); }
  86% { transform: translate(-6px, 4px); }
  90% { transform: translate(4px, 2px); }
  94% { transform: translate(-3px, -2px); }
`;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 90;
  overflow: hidden;
  background: radial-gradient(ellipse at 78% 72%, rgba(127, 29, 29, .38), rgba(3, 5, 18, .9) 62%);
  color: #fff;
  animation: ${shake} 5.2s ease-in-out both;
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(ellipse at center, transparent 52%, rgba(220, 38, 38, .5) 100%);
    animation: ${vignette} 1.1s ease-in-out infinite;
  }
  .banner {
    position: absolute;
    top: clamp(.8rem, 4vh, 2.2rem);
    left: 50%;
    transform: translateX(-50%);
    text-align: center;
    width: min(92vw, 760px);
  }
  .alert {
    display: inline-block;
    font-size: clamp(2.4rem, 9vw, 5.2rem);
    font-weight: 900;
    letter-spacing: .14em;
    color: #fecaca;
    text-shadow: 0 0 24px rgba(239, 68, 68, .95), 0 2px 0 #7f1d1d;
    animation: ${pulse} 1.1s ease-in-out infinite;
  }
  .simulation {
    display: block;
    margin-top: .35rem;
    font-weight: 800;
    letter-spacing: .3em;
    font-size: clamp(.72rem, 2.4vw, .95rem);
    color: #fde68a;
  }
  .meteor {
    position: absolute;
    top: 0;
    left: 0;
    width: clamp(90px, 16vw, 190px);
    height: 26px;
    border-radius: 999px;
    background: linear-gradient(90deg, transparent, rgba(251, 146, 60, .25) 45%, #f97316 82%, #fff7ed);
    filter: drop-shadow(0 0 18px rgba(249, 115, 22, .9));
    animation: ${flight} 5.2s cubic-bezier(.55, .06, .68, .19) both;
  }
  .meteor::after {
    content: "";
    position: absolute;
    right: -14px;
    top: 50%;
    width: 42px;
    height: 42px;
    transform: translateY(-50%);
    border-radius: 46% 54% 58% 42%;
    background: radial-gradient(circle at 35% 30%, #fed7aa, #ea580c 55%, #7c2d12);
    box-shadow: 0 0 34px rgba(249, 115, 22, 1);
  }
  .earth {
    position: absolute;
    right: 6vw;
    bottom: 7vh;
    width: clamp(110px, 20vw, 210px);
    aspect-ratio: 1;
    border-radius: 50%;
    background:
      radial-gradient(circle at 32% 30%, rgba(255,255,255,.75), transparent 34%),
      radial-gradient(circle at 62% 58%, #22c55e 0 16%, transparent 17%),
      radial-gradient(circle at 38% 68%, #16a34a 0 13%, transparent 14%),
      radial-gradient(circle at 45% 40%, #38bdf8, #1d4ed8 68%, #172554);
    box-shadow: 0 0 54px rgba(56, 189, 248, .75), inset -22px -16px 44px rgba(0,0,0,.55);
  }
  .shock {
    position: absolute;
    right: calc(6vw + clamp(24px, 4vw, 48px));
    bottom: calc(7vh + clamp(24px, 4vw, 48px));
    width: clamp(70px, 13vw, 140px);
    aspect-ratio: 1;
    border: 4px solid rgba(254, 202, 202, .95);
    border-radius: 50%;
    animation: ${shock} 5.2s ease-out both;
  }
  .caption {
    position: absolute;
    left: 50%;
    bottom: clamp(1rem, 5vh, 2.6rem);
    transform: translateX(-50%);
    width: min(92vw, 640px);
    text-align: center;
    font-size: clamp(.92rem, 2.6vw, 1.08rem);
    line-height: 1.55;
    color: #fee2e2;
    text-shadow: 0 1px 8px rgba(0,0,0,.8);
  }
  .caption strong { display: block; color: #fff; margin-bottom: .3rem; }
  .close {
    position: absolute;
    top: 1rem;
    right: 1rem;
    min-height: 48px;
    padding: .6rem 1.1rem;
    border-radius: 999px;
    border: 1px solid rgba(254, 202, 202, .8);
    background: rgba(69, 10, 10, .82);
    color: #fff;
    font-weight: 800;
    cursor: pointer;
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
    &::before, .alert, .shock { animation: none; }
    .meteor {
      animation: none;
      transform: translate(38vw, 30vh) rotate(24deg);
      opacity: 1;
    }
  }
`;

export function MeteorAlert({ onClose }: { onClose: () => void }) {
  const { t } = usePrefs();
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
      <div className="banner" aria-hidden="true">
        <span className="alert">⚠ {t("meteorAlert")} ⚠</span>
        <span className="simulation">{t("meteorSimulation")}</span>
      </div>
      <div className="meteor" aria-hidden="true" />
      <div className="earth" aria-hidden="true" />
      <div className="shock" aria-hidden="true" />
      <p className="caption">
        <strong>{t("meteorImpact")} · {t("meteorSimulation")}</strong>
        {t("meteorText")}
      </p>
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
