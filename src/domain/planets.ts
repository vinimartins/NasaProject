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
 * Filtro mostrar/ocultar planetas (único, todas as vistas): ocultos,
 * ficam só Sol e Terra — a Terra é a referência das aproximações,
 * sem ela o radar perde o sentido. Vale escala, 3D e radar 2D.
 */
export function planetVisible(planet: Planet, showPlanets: boolean): boolean {
  return showPlanets || planet.name === "Terra";
}

export function visiblePlanets(showPlanets: boolean): Planet[] {
  return PLANETS.filter((planet) => planetVisible(planet, showPlanets));
}

/**
 * Filtro mostrar/ocultar órbitas: independência TOTAL do filtro de
 * planetas — órbitas aparecem mesmo com os planetas ocultos (e
 * vice-versa). No radar 2D os anéis são distância de passagem
 * (não órbitas) e os toggles ficam desabilitados lá.
 */
export function orbitVisible(showOrbits: boolean): boolean {
  return showOrbits;
}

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
export const PLANET_LABEL_BOX = { width: 88, height: 36 } as const;

/**
 * Vista em escala larga (800×400): projeção inclinada do sistema —
 * órbitas elípticas (rx = 1,9×ry) para a cena ocupar toda a largura
 * em telas grandes sem virar um quadrado gigante. Distâncias e
 * tamanhos seguem a escala log declarada; só a projeção é inclinada.
 */
export const SCALE_CENTER = { x: 400, y: 200 } as const;
export const SCALE_X = 1.9;
export const SCALE_VIEWBOX = { width: 800, height: 400 } as const;

/** Posição desenhada do planeta na vista em escala larga. */
export function planetPosition(planet: Planet, nowMs: number): { x: number; y: number } {
  const angle = planetAngle(planet, nowMs);
  const orbitR = planetOrbitRadius(planet.au);
  return {
    x: SCALE_CENTER.x + Math.cos(angle) * orbitR * SCALE_X,
    y: SCALE_CENTER.y + Math.sin(angle) * orbitR,
  };
}

/**
 * Rótulo ancorado NO planeta (não num ângulo fixo da órbita — isso
 * fazia "Netuno" aparecer junto a Saturno). Deslocamento radial para
 * fora + tangencial alternado por índice para vizinhos não colidirem,
 * clampado ao viewBox 800×400; a linha-guia liga rótulo e planeta.
 */
export function planetLabelPosition(
  planet: Planet,
  nowMs: number = Date.now()
): { x: number; y: number } {
  const index = PLANETS.findIndex((p) => p.name === planet.name);
  const angle = planetAngle(planet, nowMs);
  const pos = planetPosition(planet, nowMs);
  const radial = 24 + planetDrawRadius(planet.diameterKm);
  const tangent = (index % 2 === 0 ? 1 : -1) * 14;
  const clampX = (value: number) =>
    Math.min(SCALE_VIEWBOX.width - PLANET_LABEL_BOX.width / 2 - 2, Math.max(PLANET_LABEL_BOX.width / 2 + 2, value));
  const clampY = (value: number) =>
    Math.min(SCALE_VIEWBOX.height - PLANET_LABEL_BOX.height / 2 - 2, Math.max(PLANET_LABEL_BOX.height / 2 + 2, value));
  return {
    x: clampX(pos.x + Math.cos(angle) * radial * 1.5 - Math.sin(angle) * tangent),
    y: clampY(pos.y + Math.sin(angle) * radial + Math.cos(angle) * tangent),
  };
}

/**
 * Anti-colisão de rótulos: parte do rótulo ancorado e relaxa as
 * caixas (nome+UA) até nenhuma sobrepor outra nem cobrir outro
 * planeta/Sol — Vênus/Marte colidiam e Saturno lia como Netuno.
 * Determinístico (mesma data, mesmo layout), com mola fraca para o
 * rótulo continuar junto ao próprio planeta (linha-guia curta).
 */
export function planetLabelPositions(nowMs: number): Map<string, { x: number; y: number }> {
  const { width: w, height: h } = PLANET_LABEL_BOX;
  const clampX = (v: number) => Math.min(SCALE_VIEWBOX.width - w / 2 - 2, Math.max(w / 2 + 2, v));
  const clampY = (v: number) => Math.min(SCALE_VIEWBOX.height - 20, Math.max(16, v));
  const bodies = PLANETS.map((p) => planetPosition(p, nowMs));
  // Rótulo do Sol já ocupa o centro: Mercúrio não pode cair sobre ele.
  const placed: { x: number; y: number }[] = [
    { x: SCALE_CENTER.x, y: SCALE_CENTER.y + bodyDrawRadius(SUN_DIAMETER_KM) + 15 },
  ];
  const result = new Map<string, { x: number; y: number }>();
  // Internos primeiro (região apertada); candidatos em anéis ao redor
  // do planeta, do mais perto ao mais longe — primeiro sem colisão vence.
  const order = PLANETS.map((p, i) => ({ p, i })).sort((a, b) => a.p.au - b.p.au);
  for (const { p, i } of order) {
    const pos = bodies[i];
    const anchor = planetLabelPosition(p, nowMs);
    const candidates: { x: number; y: number }[] = [anchor];
    for (const radius of [38, 52, 68, 86, 106, 128, 152, 178]) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        candidates.push({
          x: clampX(pos.x + Math.cos(a) * radius * 1.35),
          y: clampY(pos.y + Math.sin(a) * radius),
        });
      }
    }
    const collides = (c: { x: number; y: number }) =>
      placed.some((o) => Math.abs(c.x - o.x) < w + 8 && Math.abs(c.y - o.y) < h + 6) ||
      // Inclui o PRÓPRIO planeta: excluir ele deixava o círculo de
      // Netuno sobre o próprio rótulo ("Netu…o") na validação visual.
      bodies.some(
        (b, j) =>
          Math.abs(c.x - b.x) < w / 2 + planetDrawRadius(PLANETS[j].diameterKm) + 2 &&
          Math.abs(c.y - b.y) < h / 2 + planetDrawRadius(PLANETS[j].diameterKm) + 2
      ) ||
      (Math.abs(c.x - SCALE_CENTER.x) < w / 2 + bodyDrawRadius(SUN_DIAMETER_KM) + 3 &&
        Math.abs(c.y - SCALE_CENTER.y) < h / 2 + bodyDrawRadius(SUN_DIAMETER_KM) + 3);
    // Sem candidato perfeito, o de menor sobreposição — nunca o
    // anchor colidindo por padrão (rótulos encostados na validação).
    const overlap = (c: { x: number; y: number }) =>
      placed.reduce((sum, o) => sum + Math.max(0, w + 8 - Math.abs(c.x - o.x)) * Math.max(0, h + 6 - Math.abs(c.y - o.y)), 0);
    const chosen = candidates.find((c) => !collides(c)) ??
      candidates.reduce((best, c) => (overlap(c) < overlap(best) ? c : best), candidates[0]);
    placed.push(chosen);
    result.set(p.name, chosen);
  }
  return result;
}

/** Nome do planeta no idioma da UI (domínio guarda PT e EN). */
export function planetName(planet: Planet, lang: "pt" | "en"): string {
  return lang === "en" ? planet.nameEn : planet.name;
}
