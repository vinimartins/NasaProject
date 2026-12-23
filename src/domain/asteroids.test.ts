import { dayKey, formatDateTime, sizeComparison, toCsv, velocityComparison } from "./asteroids";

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
  nextApproaches,
  radarRadius,
  upcomingApproaches,
  watchWindow,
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

test("comparações e data em inglês quando lang=en", () => {
  expect(sizeComparison(0.03, "en")).toContain("blue whale");
  expect(velocityComparison(27600, "en")).toContain("1.0× the ISS");
  expect(formatDateTime(new Date("2026-12-21T10:01:00Z"), "en")).toMatch(/Dec/);
  expect(formatDateTime(new Date("2026-12-21T10:01:00Z"))).toMatch(/dez/);
});

test("próximas 5 aproximações em ordem, sem passadas nem além da janela", () => {
  const now = Date.now();
  const items = [
    approach("passada", -1, 20),
    ...[50, 10, 30, 20, 40, 60, 70].map((h, i) => approach(`f${i}`, h, 20)),
    approach("longe", 24 * 8, 20),
  ];
  const next = nextApproaches(items, now);
  expect(next).toHaveLength(5);
  expect(next.map((i) => i.id)).toEqual(["f1", "f3", "f2", "f4", "f0"]);
  expect(nextApproaches(items, now, 0)).toEqual([]);
});

test("janela de assistir centra ±12h na passagem, limitada à semana", () => {
  const start = Date.now();
  const mid = approach("meio", 72, 20);
  mid.approachAt = new Date(start + 72 * 3600000);
  expect(watchWindow(mid, start)).toEqual({ approachDay: 3, startDay: 2.5, endDay: 3.5 });

  const early = approach("cedo", 2, 20);
  early.approachAt = new Date(start + 2 * 3600000);
  const wEarly = watchWindow(early, start);
  expect(wEarly.startDay).toBe(0);
  expect(wEarly.endDay).toBeCloseTo(2 / 24 + 0.5);

  const late = approach("tarde", 24 * 7, 20);
  late.approachAt = new Date(start + 24 * 7 * 3600000);
  expect(watchWindow(late, start)).toEqual({ approachDay: 7, startDay: 6.5, endDay: 7 });
});

import { filterApproaches } from "./asteroids";

test("filtros: teto em luas, busca sem acento e ordenar por velocidade", () => {
  const near = approach("Perto", 5, 3);
  const far = approach("Longe", 2, 80);
  far.velocityKmh = 90000;
  const accented = approach("Acentuado Águia", 3, 10);
  const items = [far, near, accented];
  expect(filterApproaches(items, { maxLunar: 20 }).map((i) => i.id)).toEqual(["Acentuado Águia", "Perto"]);
  expect(filterApproaches(items, { search: "aguia" }).map((i) => i.id)).toEqual(["Acentuado Águia"]);
  expect(filterApproaches(items, { sort: "velocity" })[0].id).toBe("Longe");
  expect(filterApproaches(items, { sort: "distance" })[0].id).toBe("Perto");
});
