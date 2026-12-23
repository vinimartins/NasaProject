import { flybyFor, flybyOffset, flybyPosition, hashSeed } from "./orbit";

describe("modelo heliocêntrico: flyby junto à Terra, sem órbita geocêntrica", () => {
  it("é determinístico por asteroide e direção é unitária", () => {
    const a = flybyFor("2026 YV", 2.658);
    expect(a).toEqual(flybyFor("2026 YV", 2.658));
    expect(Math.hypot(a.direction.x, a.direction.y, a.direction.z)).toBeCloseTo(1);
    expect(hashSeed("x")).toBeGreaterThanOrEqual(0);
    expect(hashSeed("x")).toBeLessThan(1);
  });

  it("afastamento cresce com a distância real (escala log)", () => {
    expect(flybyOffset(2)).toBeLessThan(flybyOffset(20));
    expect(flybyOffset(20)).toBeLessThan(flybyOffset(200));
    expect(flybyOffset(10000)).toBe(flybyOffset(200));
  });

  it("na passagem está no afastamento; longe dela se afasta, sem voltar", () => {
    const flyby = flybyFor("teste-1", 30);
    const at = flybyPosition(flyby, 0);
    expect(Math.hypot(at.x, at.y, at.z)).toBeCloseTo(flyby.offset, 5);
    const dist = (d: number) => {
      const p = flybyPosition(flyby, d);
      return Math.hypot(p.x, p.y, p.z);
    };
    expect(dist(3)).toBeGreaterThan(dist(0));
    expect(dist(-3)).toBeGreaterThan(dist(0));
    expect(dist(6)).toBeGreaterThan(dist(3));
  });
});
