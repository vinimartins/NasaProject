/** Regras puras da câmera do radar 3D (testáveis sem WebGL). */
export const CAMERA_MIN_DISTANCE = 3.5;
export const CAMERA_MAX_DISTANCE = 14;

/**
 * A roda do mouse sobre o canvas rola a página (padrão); zoom só com
 * Ctrl/Cmd — senão o radar sequestra o scroll e o zoom-out extremo
 * deixa a cena ilegível sem caminho de volta.
 */
export function shouldZoomOnWheel(event: { ctrlKey: boolean; metaKey: boolean }): boolean {
  return event.ctrlKey || event.metaKey;
}

export function clampCameraDistance(distance: number): number {
  return Math.min(CAMERA_MAX_DISTANCE, Math.max(CAMERA_MIN_DISTANCE, distance));
}

/**
 * Rótulo 3D proporcional à órbita: internos (órbitas juntas) ganham
 * rótulo menor para não colidir; externos, maior e legível.
 */
export function labelScaleForOrbit(orbitRadius: number): number {
  return Math.min(1.35, Math.max(0.8, 0.62 + orbitRadius * 0.16));
}

/** Só rola até o painel se ele estiver fora da tela (sem salto). */
export function panelNeedsScroll(rect: { top: number; bottom: number }, viewportHeight: number): boolean {
  return rect.top >= viewportHeight || rect.bottom <= 0;
}
