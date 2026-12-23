import {
  PLANETS,
  PLANET_LABEL_BOX,
  diameterVsEarth,
  distanceMillionKm,
  planetAngle,
  planetDrawRadius,
  planetLabelPosition,
  planetName,
  planetOrbitRadius,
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

describe("rótulos dos planetas sem corte nem colisão", () => {
  it.each(["scale", "radar"] as const)(
    "vista %s: caixa inteira no viewBox e sem sobreposição",
    (view) => {
      const planets = view === "radar"
        ? PLANETS.filter((p) => p.name !== "Terra")
        : PLANETS;
      const box = PLANET_LABEL_BOX[view];
      const placed = planets.map((p) => ({ name: p.name, ...planetLabelPosition(p, view) }));
      for (const { name, x, y } of placed) {
        expect(x - box.width / 2).toBeGreaterThanOrEqual(-24);
        expect(x + box.width / 2).toBeLessThanOrEqual(424);
        expect(y - box.height / 2).toBeGreaterThanOrEqual(-24);
        expect(y + box.height / 2).toBeLessThanOrEqual(424);
        expect(name.length).toBeGreaterThan(2);
      }
      for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) {
          const overlap =
            Math.abs(placed[i].x - placed[j].x) < box.width &&
            Math.abs(placed[i].y - placed[j].y) < box.height;
          expect(`${placed[i].name}×${placed[j].name}:${overlap}`).toBe(
            `${placed[i].name}×${placed[j].name}:false`
          );
        }
      }
    }
  );
});
