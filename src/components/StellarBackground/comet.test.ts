import { COMET_MAX_PARTICLES, cometSpeed, createComet, stepComet } from "./comet";

const seeded = () => 0.5;

describe("cometa que persegue o mouse", () => {
  it("persegue o alvo com atraso e converge sem oscilar", () => {
    const comet = createComet(0, 0);
    for (let i = 0; i < 240; i++) stepComet(comet, { x: 400, y: 200 }, true, 16.7, seeded);
    expect(Math.hypot(400 - comet.x, 200 - comet.y)).toBeLessThan(2);
    expect(cometSpeed(comet)).toBeLessThan(0.5);
  });

  it("gera cauda de partículas atrás da cabeça, com teto", () => {
    const comet = createComet(0, 0);
    for (let i = 0; i < 40; i++) stepComet(comet, { x: 900, y: 0 }, true, 16.7, seeded);
    expect(comet.particles.length).toBeGreaterThan(10);
    expect(comet.particles.length).toBeLessThanOrEqual(COMET_MAX_PARTICLES);
    // Cauda atrás: partículas em média atrás da cabeça no eixo do movimento.
    const avgX = comet.particles.reduce((s, p) => s + p.x, 0) / comet.particles.length;
    expect(avgX).toBeLessThan(comet.x);
  });

  it("sobre cards (inativo) congela a cabeça, não gera partícula e a cauda apaga", () => {
    const comet = createComet(0, 0);
    for (let i = 0; i < 30; i++) stepComet(comet, { x: 500, y: 0 }, true, 16.7, seeded);
    const frozenX = comet.x;
    const before = comet.particles.length;
    expect(before).toBeGreaterThan(0);
    for (let i = 0; i < 200; i++) stepComet(comet, { x: 900, y: 300 }, false, 16.7, seeded);
    expect(comet.x).toBe(frozenX);
    expect(comet.particles.length).toBe(0);
  });
});
