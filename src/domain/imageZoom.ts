/**
 * Regra pura de zoom da foto apresentada (lightbox) — sem React/DOM.
 * Escala 1 = ajuste inteiro na tela (contain, sem recorte); o teto é
 * a resolução real da foto: nunca ampliar além dela (Mercúrio 504px
 * não vira borrão), no máximo 4x o ajuste.
 */
export interface Size { width: number; height: number }
export interface Pan { x: number; y: number }
export interface ZoomState { scale: number; pan: Pan }

export const FIT: ZoomState = { scale: 1, pan: { x: 0, y: 0 } };

/** Escala de ajuste: imagem inteira na viewport, sem upscale. */
export function fitScale(viewport: Size, image: Size): number {
  if (!image.width || !image.height) return 1;
  return Math.min(viewport.width / image.width, viewport.height / image.height, 1);
}

/** Teto relativo ao ajuste: 1:1 real (1/fit), limitado a 4x. */
export function maxScale(fit: number): number {
  if (fit >= 1) return 1;
  return Math.min(4, 1 / fit);
}

export function clampScale(scale: number, max: number): number {
  return Math.min(Math.max(scale, 1), Math.max(max, 1));
}

export function stepZoom(scale: number, direction: 1 | -1, max: number): number {
  return clampScale(direction > 0 ? scale * 1.25 : scale / 1.25, max);
}

/** Duplo clique/toque: ajustar <-> 2x (respeitando o teto). */
export function toggleZoom(scale: number, max: number): number {
  return scale > 1 ? 1 : clampScale(2, max);
}

/** Pan limitado: a imagem ampliada não foge da tela. */
export function clampPan(pan: Pan, scaled: Size, viewport: Size): Pan {
  const limitX = Math.max(0, (scaled.width - viewport.width) / 2);
  const limitY = Math.max(0, (scaled.height - viewport.height) / 2);
  return {
    x: Math.min(Math.max(pan.x, -limitX), limitX),
    y: Math.min(Math.max(pan.y, -limitY), limitY),
  };
}

/** Zoom mantendo o ponto (relativo ao centro) sob o cursor/dedo. */
export function zoomAtPoint(
  state: ZoomState,
  nextScale: number,
  point: Pan,
  max: number
): ZoomState {
  const scale = clampScale(nextScale, max);
  const ratio = scale / state.scale;
  return {
    scale,
    pan: scale === 1
      ? { x: 0, y: 0 }
      : {
          x: point.x - (point.x - state.pan.x) * ratio,
          y: point.y - (point.y - state.pan.y) * ratio,
        },
  };
}
