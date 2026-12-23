export interface Planet {
  name: string;
  nameEn: string;
  /** Distância média ao Sol em unidades astronômicas (UA). */
  au: number;
  diameterKm: number;
  periodDays: number;
  color: string;
  /** Longitude média em J2000 (graus), para posição aproximada. */
  meanLongitudeJ2000: number;
}

export const AU_KM = 149_597_870.7;
export const EARTH_DIAMETER_KM = 12_742;

/** Dados orbitais médios (NASA Planetary Fact Sheet). */
export const PLANETS: Planet[] = [
  { name: "Mercúrio", nameEn: "Mercury", au: 0.387, diameterKm: 4_879, periodDays: 88, color: "#b8a89a", meanLongitudeJ2000: 252.25 },
  { name: "Vênus", nameEn: "Venus", au: 0.723, diameterKm: 12_104, periodDays: 224.7, color: "#e8c47a", meanLongitudeJ2000: 181.98 },
  { name: "Terra", nameEn: "Earth", au: 1, diameterKm: EARTH_DIAMETER_KM, periodDays: 365.25, color: "#38bdf8", meanLongitudeJ2000: 100.46 },
  { name: "Marte", nameEn: "Mars", au: 1.524, diameterKm: 6_779, periodDays: 687, color: "#e07a4f", meanLongitudeJ2000: 355.45 },
  { name: "Júpiter", nameEn: "Jupiter", au: 5.203, diameterKm: 139_820, periodDays: 4_331, color: "#d8b48f", meanLongitudeJ2000: 34.4 },
  { name: "Saturno", nameEn: "Saturn", au: 9.537, diameterKm: 116_460, periodDays: 10_747, color: "#e6d3a3", meanLongitudeJ2000: 49.94 },
  { name: "Urano", nameEn: "Uranus", au: 19.19, diameterKm: 50_724, periodDays: 30_589, color: "#8fd8dd", meanLongitudeJ2000: 313.23 },
  { name: "Netuno", nameEn: "Neptune", au: 30.07, diameterKm: 49_244, periodDays: 59_800, color: "#6f8dff", meanLongitudeJ2000: 304.88 },
];

/**
 * Raio no desenho em escala logarítmica da distância real: em escala
 * linear Netuno (30 UA) empurraria os planetas internos para dentro
 * do Sol. O rótulo de cada órbita mostra a distância real em UA.
 */
export function planetOrbitRadius(au: number): number {
  const min = Math.log10(PLANETS[0].au);
  const max = Math.log10(PLANETS[PLANETS.length - 1].au);
  return 34 + ((Math.log10(au) - min) / (max - min)) * 148;
}

/** Tamanho no desenho proporcional ao log do diâmetro real (exagerado). */
export function planetDrawRadius(diameterKm: number): number {
  return 3 + Math.log10(diameterKm / PLANETS[0].diameterKm) * 7.5;
}

export function diameterVsEarth(planet: Planet): number {
  return planet.diameterKm / EARTH_DIAMETER_KM;
}

export function distanceMillionKm(planet: Planet): number {
  return (planet.au * AU_KM) / 1_000_000;
}

/** Posição angular aproximada hoje (longitude média, órbita circular). */
export function planetAngle(planet: Planet, nowMs: number): number {
  const daysSinceJ2000 = (nowMs - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const longitude = planet.meanLongitudeJ2000 + (360 / planet.periodDays) * daysSinceJ2000;
  return ((longitude % 360) * Math.PI) / 180 - Math.PI / 2;
}

/**
 * Ângulo (graus) do rótulo de cada órbita nas vistas SVG. Ângulo fixo
 * por índice empilhava rótulos internos (Mercúrio×Vênus) e cortava os
 * externos na borda; estes foram escolhidos para caixas de rótulo sem
 * colisão entre si, com o Sol/Terra e com os rótulos de anel/data do
 * radar 2D (provado em planets.test.ts).
 */
const LABEL_ANGLES: Record<"scale" | "radar", Record<string, number>> = {
  scale: {
    "Mercúrio": -135, "Vênus": 40, "Terra": 165, "Marte": -30,
    "Júpiter": 95, "Saturno": -140, "Urano": 10, "Netuno": -65,
  },
  radar: {
    "Mercúrio": 180, "Vênus": 65, "Marte": -35,
    "Júpiter": 130, "Saturno": -125, "Urano": 35, "Netuno": -15,
  },
};

/** Caixa reservada ao rótulo (largura × altura em unidades do viewBox). */
export const PLANET_LABEL_BOX = {
  scale: { width: 84, height: 34 },
  radar: { width: 68, height: 24 },
} as const;

/**
 * Posição do rótulo da órbita no SVG 400×400 (viewBox -24 -24 448 448),
 * clampada para a caixa inteira caber no viewBox — nunca cortada.
 */
export function planetLabelPosition(
  planet: Planet,
  view: "scale" | "radar"
): { x: number; y: number } {
  const angle = ((LABEL_ANGLES[view][planet.name] ?? -90) * Math.PI) / 180;
  const orbitR = planetOrbitRadius(planet.au);
  const box = PLANET_LABEL_BOX[view];
  const clamp = (value: number, half: number) =>
    Math.min(424 - half - 2, Math.max(-24 + half + 2, value));
  return {
    x: clamp(200 + Math.cos(angle) * orbitR, box.width / 2),
    y: clamp(200 + Math.sin(angle) * orbitR, box.height / 2),
  };
}

/** Nome do planeta no idioma da UI (domínio guarda PT e EN). */
export function planetName(planet: Planet, lang: "pt" | "en"): string {
  return lang === "en" ? planet.nameEn : planet.name;
}
