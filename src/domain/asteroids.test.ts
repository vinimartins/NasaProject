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
