import { CAMERA_MAX_DISTANCE, CAMERA_MIN_DISTANCE, clampCameraDistance, labelScaleForOrbit, panelNeedsScroll, shouldZoomOnWheel } from "./camera";

describe("câmera do radar 3D", () => {
  it("roda sem modificador rola a página; Ctrl/Cmd dá zoom", () => {
    expect(shouldZoomOnWheel({ ctrlKey: false, metaKey: false })).toBe(false);
    expect(shouldZoomOnWheel({ ctrlKey: true, metaKey: false })).toBe(true);
    expect(shouldZoomOnWheel({ ctrlKey: false, metaKey: true })).toBe(true);
  });
  it("distância da câmera fica dentro do enquadramento legível", () => {
    expect(clampCameraDistance(100)).toBe(CAMERA_MAX_DISTANCE);
    expect(clampCameraDistance(0.5)).toBe(CAMERA_MIN_DISTANCE);
    expect(clampCameraDistance(10)).toBe(10);
  });
  it("rótulo interno menor que o externo, com teto", () => {
    expect(labelScaleForOrbit(1)).toBeLessThan(labelScaleForOrbit(4));
    expect(labelScaleForOrbit(99)).toBe(1.35);
    expect(labelScaleForOrbit(0)).toBe(0.8);
  });
  it("painel visível não rola a página; fora da tela, rola", () => {
    expect(panelNeedsScroll({ top: 100, bottom: 400 }, 800)).toBe(false);
    expect(panelNeedsScroll({ top: 900, bottom: 1200 }, 800)).toBe(true);
    expect(panelNeedsScroll({ top: -300, bottom: -10 }, 800)).toBe(true);
  });
});
