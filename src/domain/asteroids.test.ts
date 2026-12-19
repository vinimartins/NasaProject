import { dayKey, sizeComparison, toCsv, velocityComparison } from "./asteroids";

test("agrupa o dia no fuso de São Paulo", () => {
  expect(dayKey(new Date("2026-12-19T02:30:00Z"))).toBe("2026-12-18");
});

test("compara tamanho e velocidade em linguagem simples", () => {
  expect(sizeComparison(0.03)).toContain("baleia-azul");
  expect(velocityComparison(27600)).toContain("1,0× a ISS");
});

test("exporta CSV com cabeçalho e escape", () => {
  const csv = toCsv([
    {
      id: "1",
      name: 'Asteroide "A"',
      hazardous: false,
      diameterMinKm: 0.01,
      diameterMaxKm: 0.02,
      approachAt: new Date("2026-12-18T12:00:00Z"),
      distanceKm: 384400,
      velocityKmh: 30000,
      jplUrl: "https://example.com",
    },
  ]);
  expect(csv).toContain("nome,aproximacao_iso");
  expect(csv).toContain('""A""');
});

import {
  Approach,
  RADAR_RINGS,
  distanceMeterPercent,
  layoutRadar,
  radarRadius,
  upcomingApproaches,
} from "./asteroids";

function approach(id: string, hoursFromNow: number, lunar: number): Approach {
  return {
    id,
    name: id,
    hazardous: false,
    diameterMinKm: 0.01,
    diameterMaxKm: 0.02,
    approachAt: new Date(Date.now() + hoursFromNow * 3600000),
    distanceKm: lunar * 384400,
    velocityKmh: 30000,
    jplUrl: "https://example.com",
  };
}

test("janela de 7 dias exclui passadas e além da janela", () => {
  const now = Date.now();
  const items = [approach("passada", -2, 20), approach("futura", 5, 20), approach("longe", 24 * 8, 20)];
  expect(upcomingApproaches(items, now).map((i) => i.id)).toEqual(["futura"]);
});

test("escala do radar distribui a faixa real entre os anéis", () => {
  const radii = [16.7, 50, 100, 190.3].map(radarRadius);
  expect(radii[0]).toBeLessThan(radarRadius(RADAR_RINGS[0]));
  expect(radii[3]).toBeLessThanOrEqual(radarRadius(200));
  expect(radii[3] - radii[0]).toBeGreaterThan(80);
  for (let i = 1; i < radii.length; i++) expect(radii[i]).toBeGreaterThan(radii[i - 1]);
});

test("layout do radar separa pares sobrepostos sem mudar o raio", () => {
  const now = Date.now();
  const items = Array.from({ length: 12 }, (_, i) => approach(String(i), 24, 60));
  const points = layoutRadar(items, now);
  points.forEach((p) => expect(p.radius).toBeCloseTo(radarRadius(60)));
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++)
      expect(Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y)).toBeGreaterThanOrEqual(13);
});

test("medidor de distância é monotônico na escala log", () => {
  expect(distanceMeterPercent(1)).toBe(0);
  expect(distanceMeterPercent(20)).toBeGreaterThan(distanceMeterPercent(5));
  expect(distanceMeterPercent(200)).toBe(100);
});
