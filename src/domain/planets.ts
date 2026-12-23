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
export const SUN_DIAMETER_KM = 1_392_700;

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
 * Raio da órbita em escala logarítmica da distância real ao Sol: em
 * escala linear Netuno (30 UA) empurraria os planetas internos para
 * dentro do Sol. O expoente < 1 abre espaço entre os internos (antes
 * Mercúrio–Marte viravam um aglomerado) sem inverter a ordem; o
 * rótulo de cada órbita mostra a distância real em UA.
 */
export function planetOrbitRadius(au: number): number {
  const min = Math.log10(PLANETS[0].au);
  const max = Math.log10(PLANETS[PLANETS.length - 1].au);
  const fraction = (Math.log10(au) - min) / (max - min);
  return 40 + Math.pow(fraction, 0.9) * 153;
}

/**
 * Raio desenhado de um corpo (Sol ou planeta) em escala logarítmica
 * do diâmetro real, ancorada na Terra: preserva a ordem real
 * Sol > Júpiter > Saturno > Urano > Netuno > Terra > Vênus > Marte >
 * Mercúrio de forma legível. Em escala linear o Sol (109 Terras)
 * engoliria o desenho e Mercúrio sumiria.
 */
export function bodyDrawRadius(diameterKm: number): number {
  return 4.6 + 4.2 * Math.log10(diameterKm / EARTH_DIAMETER_KM);
}

export function planetDrawRadius(diameterKm: number): number {
  return bodyDrawRadius(diameterKm);
}

/** Mesmo raio log, em unidades do mundo 3D (órbita ÷ 46). */
export function bodyRadius3d(diameterKm: number): number {
  return bodyDrawRadius(diameterKm) / 38;
}

export const ASTEROID_MAX_RADIUS_3D = 0.05;
export const ASTEROID_SELECTED_SCALE = 1.35;

/**
 * Raio 3D do asteroide: log do diâmetro real, exagerado para ser
 * visível, mas com teto abaixo de Mercúrio — nem selecionado um
 * asteroide pode parecer maior que um planeta.
 */
export function asteroidRadius3d(diameterKm: number): number {
  const meters = Math.max(diameterKm * 1000, 5);
  return Math.min(ASTEROID_MAX_RADIUS_3D, 0.02 + 0.01 * Math.log10(meters));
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

/** Caixa reservada ao rótulo em duas linhas (nome + UA) no viewBox. */
export const PLANET_LABEL_BOX = { width: 84, height: 34 } as const;

/** Posição desenhada do planeta na vista em escala (centro 200,200). */
export function planetPosition(planet: Planet, nowMs: number): { x: number; y: number } {
  const angle = planetAngle(planet, nowMs);
  const orbitR = planetOrbitRadius(planet.au);
  return { x: 200 + Math.cos(angle) * orbitR, y: 200 + Math.sin(angle) * orbitR };
}

/**
 * Rótulo ancorado NO planeta (não num ângulo fixo da órbita — isso
 * fazia "Netuno" aparecer junto a Saturno). Deslocamento radial para
 * fora + tangencial alternado por índice para vizinhos não colidirem,
 * clampado ao viewBox -32..432; a linha-guia liga rótulo e planeta.
 */
export function planetLabelPosition(
  planet: Planet,
  nowMs: number = Date.now()
): { x: number; y: number } {
  const index = PLANETS.findIndex((p) => p.name === planet.name);
  const angle = planetAngle(planet, nowMs);
  const pos = planetPosition(planet, nowMs);
  const radial = 26 + planetDrawRadius(planet.diameterKm);
  const tangent = (index % 2 === 0 ? 1 : -1) * 14;
  const clamp = (value: number, half: number) =>
    Math.min(432 - half - 2, Math.max(-32 + half + 2, value));
  return {
    x: clamp(pos.x + Math.cos(angle) * radial - Math.sin(angle) * tangent, PLANET_LABEL_BOX.width / 2),
    y: clamp(pos.y + Math.sin(angle) * radial + Math.cos(angle) * tangent, PLANET_LABEL_BOX.height / 2),
  };
}

/** Nome do planeta no idioma da UI (domínio guarda PT e EN). */
export function planetName(planet: Planet, lang: "pt" | "en"): string {
  return lang === "en" ? planet.nameEn : planet.name;
}
