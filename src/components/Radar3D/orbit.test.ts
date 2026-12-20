import { hashSeed, orbitFor, orbitPosition } from "./orbit";

describe("órbitas inclinadas 4D", () => {
  it("é determinística por asteroide e inclina o plano", () => {
    const a = orbitFor("2026 YV", 1.2, 0.5);
    const b = orbitFor("2026 YV", 1.2, 0.5);
    expect(a).toEqual(b);
    expect(Math.abs(a.inclination)).toBeLessThanOrEqual(0.575);
    expect(hashSeed("x")).toBeGreaterThanOrEqual(0);
    expect(hashSeed("x")).toBeLessThan(1);
  });

  it("tempo simulado move o asteroide ao longo da órbita inclinada", () => {
    const orbit = orbitFor("teste-1", 2.5, 0);
    const p0 = orbitPosition(orbit, 0);
    const p1 = orbitPosition(orbit, 1.5);
    expect(Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z)).toBeGreaterThan(0.2);
    // Sai do plano equatorial em algum ponto da órbita (inclinação real).
    const ys = [0, 1, 2, 3, 4, 5].map((d) => Math.abs(orbitPosition(orbit, d).y));
    expect(Math.max(...ys)).toBeGreaterThan(0.05);
    // Distância à Terra fica na faixa da elipse (raio ± excentricidade).
    for (const d of [0, 1, 2, 3]) {
      const p = orbitPosition(orbit, d);
      const dist = Math.hypot(p.x, p.y, p.z);
      expect(dist).toBeGreaterThan(orbit.radius * (1 - orbit.eccentricity) - 0.01);
      expect(dist).toBeLessThan(orbit.radius * (1 + orbit.eccentricity) + 0.01);
    }
  });
});
