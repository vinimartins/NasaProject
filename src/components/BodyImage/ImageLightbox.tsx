import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import styled, { keyframes } from "styled-components";
import {
  clampPan, fitScale, maxScale, stepZoom, toggleZoom, zoomAtPoint,
  FIT, type Size, type ZoomState,
} from "../../domain/imageZoom";
import { usePrefs } from "../../preferences";

/**
 * Apresentação da imagem em tela cheia com zoom/pan — reaproveita o
 * padrão de overlay/foco/Esc do MeteorAlert e os rótulos de zoom do
 * Radar3D. Regra de escala/pan é do domínio puro imageZoom; aqui só
 * apresentação e gestos. Mesma src já carregada: nenhuma requisição
 * nova, zoom só com transform.
 */
const present = keyframes`
  from { opacity: 0; transform: scale(.94); }
  to { opacity: 1; transform: scale(1); }
`;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 95;
  display: grid;
  grid-template-rows: auto 1fr auto;
  background: rgba(1, 3, 13, 0.94);
  backdrop-filter: blur(6px);
  color: #f8fafc;
  padding: max(0.6rem, env(safe-area-inset-top)) max(0.6rem, env(safe-area-inset-right))
    max(0.6rem, env(safe-area-inset-bottom)) max(0.6rem, env(safe-area-inset-left));
  .bar {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    justify-content: flex-end;
    flex-wrap: wrap;
  }
  .bar .scale { min-width: 3.4rem; text-align: center; font-variant-numeric: tabular-nums; }
  .bar button {
    min-width: 44px;
    min-height: 44px;
    padding: 0 0.7rem;
    border-radius: 999px;
    border: 1px solid rgba(219, 234, 254, 0.45);
    background: rgba(15, 23, 42, 0.85);
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .bar button:focus-visible { outline: 3px solid #7dd3fc; outline-offset: 2px; }
  .bar button:disabled { opacity: 0.45; cursor: default; }
  .stage {
    position: relative;
    overflow: hidden;
    display: grid;
    place-items: center;
    touch-action: none;
    cursor: zoom-in;
  }
  .stage.zoomed { cursor: grab; }
  .stage:active { cursor: grabbing; }
  .present {
    animation: ${present} 280ms ease;
    will-change: transform;
  }
  .present svg { width: min(96vw, 1100px); }
  .present img, .present svg {
    display: block;
    max-width: 96vw;
    max-height: 82vh;
    width: auto;
    height: auto;
    object-fit: contain;
    user-select: none;
    -webkit-user-drag: none;
  }
  .caption {
    text-align: center;
    font-size: 0.88rem;
    line-height: 1.45;
    padding-top: 0.5rem;
  }
  .caption a { color: #bae6fd; font-weight: 700; }
  @media (prefers-reduced-motion: reduce) {
    .present { animation: none; }
  }
`;

export function ImageLightbox({
  label,
  naturalSize,
  caption,
  onClose,
  children,
}: {
  label: string;
  /** Resolução real conhecida (domínio/natural); sem ela, teto 4x. */
  naturalSize?: Size | null;
  caption: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = usePrefs();
  const [zoom, setZoom] = useState<ZoomState>(FIT);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; scale: number } | null>(null);
  const lastTap = useRef(0);

  const viewport = (): Size => {
    const el = stageRef.current;
    return el
      ? { width: el.clientWidth, height: el.clientHeight }
      : { width: window.innerWidth, height: window.innerHeight };
  };
  const fit = naturalSize ? fitScale(viewport(), naturalSize) : 0.25;
  const max = maxScale(fit);

  const apply = useCallback(
    (next: ZoomState) => {
      const vp = viewport();
      const base = naturalSize
        ? { width: naturalSize.width * fit, height: naturalSize.height * fit }
        : vp;
      const scaled = { width: base.width * next.scale, height: base.height * next.scale };
      setZoom({ scale: next.scale, pan: clampPan(next.pan, scaled, vp) });
    },
    // fit deriva da viewport no gesto; recalculado a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [naturalSize, fit]
  );

  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "+" || event.key === "=")
        apply({ ...zoom, scale: stepZoom(zoom.scale, 1, max) });
      else if (event.key === "-")
        apply({ ...zoom, scale: stepZoom(zoom.scale, -1, max) });
      else if (event.key === "0") setZoom(FIT);
      else if (event.key.startsWith("Arrow")) {
        event.preventDefault();
        const step = 48;
        apply({
          ...zoom,
          pan: {
            x: zoom.pan.x + (event.key === "ArrowLeft" ? step : event.key === "ArrowRight" ? -step : 0),
            y: zoom.pan.y + (event.key === "ArrowUp" ? step : event.key === "ArrowDown" ? -step : 0),
          },
        });
      } else if (event.key === "Tab") {
        // Foco preso no diálogo (padrão MeteorAlert).
        const buttons = stageRef.current?.closest("[role='dialog']")
          ?.querySelectorAll<HTMLButtonElement>("button:not(:disabled), a[href]");
        if (!buttons?.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [apply, max, onClose, zoom]);

  const pointFromCenter = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    return rect
      ? { x: clientX - (rect.left + rect.width / 2), y: clientY - (rect.top + rect.height / 2) }
      : { x: 0, y: 0 };
  };

  const toggleAt = (clientX: number, clientY: number) => {
    const target = toggleZoom(zoom.scale, max);
    apply(target === 1 ? FIT : zoomAtPoint(zoom, target, pointFromCenter(clientX, clientY), max));
  };

  return (
    <Overlay
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="bar">
        <button type="button" aria-label={t("zoomOut")} disabled={zoom.scale <= 1}
          onClick={() => apply({ ...zoom, scale: stepZoom(zoom.scale, -1, max) })}>−</button>
        <span className="scale" aria-live="polite">{Math.round(zoom.scale * 100)}%</span>
        <button type="button" aria-label={t("zoomIn")} disabled={zoom.scale >= max}
          onClick={() => apply({ ...zoom, scale: stepZoom(zoom.scale, 1, max) })}>+</button>
        <button type="button" onClick={() => setZoom(FIT)}>{t("fitPhoto")}</button>
        <button type="button" ref={closeRef} aria-label={t("closePhoto")} onClick={onClose}>✕</button>
      </div>
      <div
        ref={stageRef}
        className={zoom.scale > 1 ? "stage zoomed" : "stage"}
        onDoubleClick={(event) => toggleAt(event.clientX, event.clientY)}
        onWheel={(event) => {
          if (!event.ctrlKey && !event.metaKey) return;
          event.preventDefault();
          const factor = event.deltaY < 0 ? 1.15 : 1 / 1.15;
          apply(zoomAtPoint(zoom, zoom.scale * factor, pointFromCenter(event.clientX, event.clientY), max));
        }}
        onPointerDown={(event) => {
          (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          if (pointers.current.size === 2) {
            const [a, b] = Array.from(pointers.current.values());
            pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), scale: zoom.scale };
          }
          const now = Date.now();
          if (event.pointerType === "touch" && now - lastTap.current < 300)
            toggleAt(event.clientX, event.clientY);
          lastTap.current = now;
        }}
        onPointerMove={(event) => {
          const previous = pointers.current.get(event.pointerId);
          if (!previous) return;
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          if (pointers.current.size === 2 && pinch.current) {
            const [a, b] = Array.from(pointers.current.values());
            const distance = Math.hypot(a.x - b.x, a.y - b.y);
            const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            apply(zoomAtPoint(zoom, pinch.current.scale * (distance / pinch.current.distance),
              pointFromCenter(center.x, center.y), max));
          } else if (zoom.scale > 1) {
            apply({
              ...zoom,
              pan: {
                x: zoom.pan.x + event.clientX - previous.x,
                y: zoom.pan.y + event.clientY - previous.y,
              },
            });
          }
        }}
        onPointerUp={(event) => {
          pointers.current.delete(event.pointerId);
          if (pointers.current.size < 2) pinch.current = null;
        }}
        onPointerCancel={(event) => pointers.current.delete(event.pointerId)}
      >
        <div
          className="present"
          style={{
            transform: `translate(${zoom.pan.x}px, ${zoom.pan.y}px) scale(${zoom.scale})`,
            transition: pointers.current.size ? "none" : "transform 180ms ease",
          }}
        >
          {children}
        </div>
      </div>
      <div className="caption">{caption}</div>
    </Overlay>
  );
}
