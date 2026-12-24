import { CAMERA_MAX_DISTANCE, CAMERA_MIN_DISTANCE, HIGHLIGHT_LABEL_LIFT, HIGHLIGHT_LABEL_SCALE, HIGHLIGHT_RING_RADIUS, clampCameraDistance, labelScaleForOrbit, panelNeedsScroll, shouldZoomOnWheel } from "./camera";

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

describe("revalidação PR #35: destaque do Assistir legível", () => {
  it("anel maior que o da PR #35 (0.16) para ser visto na cena inteira", () => {
    expect(HIGHLIGHT_RING_RADIUS).toBeGreaterThanOrEqual(0.24);
  });
  it("rótulo do assistido acima dos rótulos de Vênus/Terra/Marte e menor", () => {
    // Lifts dos planetas internos: até size+0.16+3*0.24 ≈ 0.95.
    expect(HIGHLIGHT_LABEL_LIFT).toBeGreaterThanOrEqual(1.0);
    expect(HIGHLIGHT_LABEL_SCALE).toBeLessThanOrEqual(0.9);
  });
});

import { highlightLabelLift, labelCanvasSize } from "./camera";
describe("revalidação v36: rótulo sem truncar e anti-colisão", () => {
  it("canvas cresce com o texto longo (nome não truncado)", () => {
    const short = labelCanvasSize(120);
    const long = labelCanvasSize(420);
    expect(long.width).toBeGreaterThan(short.width);
    expect(long.width).toBeGreaterThanOrEqual(420 + 44);
    expect(long.aspect).toBeCloseTo(long.width / long.height);
  });
  it("rótulo do assistido sobe acima de Marte/Terra próximos", () => {
    const lift = highlightLabelLift({ x: 0, z: 0 }, [
      { x: 0.2, z: 0.1, lift: 0.95 },
      { x: 3, z: 3, lift: 1.4 },
    ]);
    expect(lift).toBeGreaterThan(0.95 + 0.3);
    expect(highlightLabelLift({ x: 9, z: 9 }, [{ x: 0, z: 0, lift: 0.9 }])).toBeGreaterThanOrEqual(1.05);
  });
});
