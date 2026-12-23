import {
  ASTEROID_MAX_RADIUS_3D,
  ASTEROID_SELECTED_SCALE,
  PLANETS,
  PLANET_LABEL_BOX,
  SUN_DIAMETER_KM,
  asteroidRadius3d,
  bodyDrawRadius,
  bodyRadius3d,
  diameterVsEarth,
  distanceMillionKm,
  planetAngle,
  planetDrawRadius,
  planetLabelPosition,
  planetLabelPositions,
  planetName,
  planetPosition,
  planetOrbitRadius,
  orbitVisible,
  planetVisible,
  visiblePlanets,
} from "./planets";

describe("planetas em escala", () => {
  it("órbitas crescem com a distância real e Netuno é a externa", () => {
    const radii = PLANETS.map((p) => planetOrbitRadius(p.au));
    expect([...radii].sort((a, b) => a - b)).toEqual(radii);
    expect(PLANETS[PLANETS.length - 1].name).toBe("Netuno");
    expect(distanceMillionKm(PLANETS[2])).toBeCloseTo(149.6, 0);
  });

  it("dimensão relativa: Júpiter ~11 Terras, Mercúrio menor que a Terra", () => {
    const jupiter = PLANETS.find((p) => p.name === "Júpiter")!;
    const mercury = PLANETS[0];
    expect(diameterVsEarth(jupiter)).toBeGreaterThan(10);
    expect(diameterVsEarth(jupiter)).toBeLessThan(12);
    expect(diameterVsEarth(mercury)).toBeLessThan(1);
    expect(planetDrawRadius(jupiter.diameterKm)).toBeGreaterThan(
      planetDrawRadius(mercury.diameterKm)
    );
  });

  it("proporções log: Sol > Júpiter > Terra > Mercúrio, ordem real preservada", () => {
    const byDiameter = [...PLANETS].sort((a, b) => b.diameterKm - a.diameterKm);
    const radii = byDiameter.map((p) => bodyDrawRadius(p.diameterKm));
    expect([...radii].sort((a, b) => b - a)).toEqual(radii);
    const earth = PLANETS[2];
    const jupiter = PLANETS.find((p) => p.name === "Júpiter")!;
    expect(bodyDrawRadius(SUN_DIAMETER_KM)).toBeGreaterThan(bodyDrawRadius(jupiter.diameterKm));
    expect(bodyDrawRadius(jupiter.diameterKm)).toBeGreaterThan(bodyDrawRadius(earth.diameterKm));
    // Sol desenhado não engole a órbita de Mercúrio.
    expect(bodyDrawRadius(SUN_DIAMETER_KM)).toBeLessThan(planetOrbitRadius(PLANETS[0].au));
  });

  it("asteroide nunca maior que planeta, nem selecionado nem gigante", () => {
    const mercury3d = bodyRadius3d(PLANETS[0].diameterKm);
    expect(asteroidRadius3d(0.01)).toBeLessThan(asteroidRadius3d(0.1));
    expect(asteroidRadius3d(0.1)).toBeLessThan(asteroidRadius3d(1));
    expect(asteroidRadius3d(50)).toBe(ASTEROID_MAX_RADIUS_3D);
    expect(ASTEROID_MAX_RADIUS_3D * ASTEROID_SELECTED_SCALE).toBeLessThan(mercury3d);
  });

  it("internos espaçados: Mercúrio–Vênus não é aglomerado", () => {
    const [mercury, venus, earth, mars] = PLANETS;
    expect(planetOrbitRadius(venus.au) - planetOrbitRadius(mercury.au)).toBeGreaterThan(18);
    expect(planetOrbitRadius(mars.au) - planetOrbitRadius(earth.au)).toBeGreaterThan(8);
  });

  it("ângulo aproximado é finito e avança com o tempo", () => {
    const earth = PLANETS[2];
    const a = planetAngle(earth, Date.UTC(2026, 11, 20));
    const b = planetAngle(earth, Date.UTC(2026, 11, 21));
    expect(Number.isFinite(a)).toBe(true);
    expect(b).not.toBeCloseTo(a);
  });
});

describe("planetName PT/EN", () => {
  it("todos os planetas têm nome nos dois idiomas", () => {
    PLANETS.forEach((p) => {
      expect(planetName(p, "pt")).toBe(p.name);
      expect(planetName(p, "en")).toBe(p.nameEn);
      expect(p.nameEn.length).toBeGreaterThan(2);
    });
    expect(planetName(PLANETS[2], "en")).toBe("Earth");
  });
});

describe("rótulos dos planetas ancorados no planeta", () => {
  it("caixa no viewBox e perto do próprio planeta, em várias datas", () => {
    const box = PLANET_LABEL_BOX;
    for (const now of [Date.UTC(2026, 11, 23), Date.UTC(2027, 5, 1), Date.UTC(2025, 0, 15)]) {
      for (const p of PLANETS) {
        const label = planetLabelPosition(p, now);
        const pos = planetPosition(p, now);
        expect(label.x - box.width / 2).toBeGreaterThanOrEqual(0);
        expect(label.x + box.width / 2).toBeLessThanOrEqual(800);
        expect(label.y - box.height / 2).toBeGreaterThanOrEqual(0);
        expect(label.y + box.height / 2).toBeLessThanOrEqual(400);
        // Ancorado: nunca do outro lado da órbita (troca Netuno/Saturno).
        expect(Math.hypot(label.x - pos.x, label.y - pos.y)).toBeLessThan(95);
      }
    }
  });

  it("anti-colisão: caixas não sobrepõem nem cobrem outro planeta", () => {
    const box = PLANET_LABEL_BOX;
    for (let m = 0; m < 24; m++) { const now = Date.UTC(2026, m, 7);
      const labels = planetLabelPositions(now);
      const entries = PLANETS.map((p) => ({ p, label: labels.get(p.name)!, pos: planetPosition(p, now) }));
      for (let i = 0; i < entries.length; i++) {
        // Junto ao próprio planeta (linha-guia curta).
        expect(Math.hypot(entries[i].label.x - entries[i].pos.x, entries[i].label.y - entries[i].pos.y)).toBeLessThan(175);
        for (let j = i + 1; j < entries.length; j++) {
          const dx = Math.abs(entries[i].label.x - entries[j].label.x);
          const dy = Math.abs(entries[i].label.y - entries[j].label.y);
          expect(dx >= box.width || dy >= box.height).toBe(true);
        }
        // Não cobre o ponto de nenhum planeta, nem o próprio
        // (Saturno ≠ Netuno; círculo de Netuno sobre "Netu…o").
        for (const other of entries) {
          const covers =
            Math.abs(entries[i].label.x - other.pos.x) < box.width / 2 + planetDrawRadius(other.p.diameterKm) &&
            Math.abs(entries[i].label.y - other.pos.y) < box.height / 2 + planetDrawRadius(other.p.diameterKm);
          expect(covers).toBe(false);
        }
        // Nem cobre o Sol (Mercúrio colado no Sol na validação).
        const coversSun =
          Math.abs(entries[i].label.x - 400) < box.width / 2 + bodyDrawRadius(SUN_DIAMETER_KM) &&
          Math.abs(entries[i].label.y - 200) < box.height / 2 + bodyDrawRadius(SUN_DIAMETER_KM);
        expect(coversSun).toBe(false);
      }
    }
  });
});

describe("filtro mostrar/ocultar planetas", () => {
  it("mostrando: os 8 planetas; ocultando: só a Terra (referência)", () => {
    expect(visiblePlanets(true)).toHaveLength(8);
    expect(visiblePlanets(false).map((p) => p.name)).toEqual(["Terra"]);
    expect(PLANETS.every((p) => planetVisible(p, true))).toBe(true);
    expect(PLANETS.filter((p) => planetVisible(p, false))).toHaveLength(1);
  });
});

describe("filtro mostrar/ocultar órbitas (independente)", () => {
  it("órbita exige planeta visível E órbitas ligadas", () => {
    const jupiter = PLANETS.find((p) => p.name === "Júpiter")!;
    const earth = PLANETS.find((p) => p.name === "Terra")!;
    expect(orbitVisible(jupiter, true, true)).toBe(true);
    expect(orbitVisible(jupiter, true, false)).toBe(false);
    expect(orbitVisible(jupiter, false, true)).toBe(false);
    expect(orbitVisible(earth, false, true)).toBe(true);
    expect(orbitVisible(earth, false, false)).toBe(false);
  });
});
