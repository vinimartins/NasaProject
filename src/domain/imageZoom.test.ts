import {
  clampPan,
  clampScale,
  fitScale,
  maxScale,
  stepZoom,
  toggleZoom,
  zoomAtPoint,
} from "./imageZoom";

describe("imageZoom (domínio puro)", () => {
  it("ajustar cabe na tela sem recortar (contain)", () => {
    // Terra 1920x1920 em viewport 1200x800: manda a altura.
    expect(fitScale({ width: 1200, height: 800 }, { width: 1920, height: 1920 }))
      .toBeCloseTo(800 / 1920);
    // Vênus 2245x1096 em 390x700: manda a largura.
    expect(fitScale({ width: 390, height: 700 }, { width: 2245, height: 1096 }))
      .toBeCloseTo(390 / 2245);
  });

  it("nunca amplia além da resolução real (Mercúrio 504px)", () => {
    const fit = fitScale({ width: 1600, height: 1000 }, { width: 504, height: 471 });
    expect(fit).toBe(1); // ajustar já é o tamanho real, sem upscale
    expect(maxScale(fit)).toBe(1);
    expect(clampScale(3, maxScale(fit))).toBe(1);
    expect(toggleZoom(1, maxScale(fit))).toBe(1);
  });

  it("teto de zoom é o tamanho real, no máximo 4x o ajuste", () => {
    const fit = fitScale({ width: 1200, height: 800 }, { width: 1920, height: 1920 });
    expect(maxScale(fit)).toBeCloseTo(1920 / 800); // 2.4x = 1:1 real
    expect(maxScale(0.1)).toBe(4);
    expect(stepZoom(1, 1, 2.4)).toBeCloseTo(1.25);
    expect(stepZoom(2.3, 1, 2.4)).toBe(2.4);
    expect(stepZoom(1, -1, 2.4)).toBe(1);
  });

  it("duplo clique alterna ajustar <-> 2x (respeitando o teto)", () => {
    expect(toggleZoom(1, 2.4)).toBe(2);
    expect(toggleZoom(2, 2.4)).toBe(1);
    expect(toggleZoom(1, 1.5)).toBe(1.5);
  });

  it("pan limitado nas bordas: imagem não foge da tela", () => {
    const viewport = { width: 1000, height: 800 };
    const scaled = { width: 1600, height: 1600 };
    expect(clampPan({ x: 9999, y: -9999 }, scaled, viewport)).toEqual({ x: 300, y: -400 });
    // Menor que a tela: sem pan.
    expect(clampPan({ x: 50, y: 50 }, { width: 500, height: 400 }, viewport))
      .toEqual({ x: 0, y: 0 });
  });

  it("zoom no ponto mantém o ponto sob o cursor", () => {
    const next = zoomAtPoint(
      { scale: 1, pan: { x: 0, y: 0 } },
      2,
      { x: 100, y: 50 },
      4
    );
    expect(next.scale).toBe(2);
    expect(next.pan).toEqual({ x: -100, y: -50 });
  });
});
