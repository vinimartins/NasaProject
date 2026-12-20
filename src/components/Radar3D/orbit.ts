// Órbitas inclinadas do radar 4D: cada asteroide viaja numa elipse
// inclinada em torno da Terra; o tempo simulado (play da semana) move
// o parâmetro orbital. Determinístico por id, sem inventar efeméride:
// é visualização da passagem (distância = raio na escala log do radar).
export type OrbitElements = {
  radius: number; // raio médio na escala do radar
  eccentricity: number; // 0–0.35, elipse suave
  inclination: number; // rad, inclinação do plano orbital
  node: number; // rad, rotação do plano
  phase: number; // rad, posição no instante da aproximação
};

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export function orbitFor(id: string, radius: number, approachAngle: number): OrbitElements {
  const a = hashSeed(id);
  const b = hashSeed(id + ":inc");
  const c = hashSeed(id + ":node");
  return {
    radius,
    eccentricity: 0.08 + a * 0.27,
    inclination: (b - 0.5) * 1.15, // até ~±33°
    node: c * Math.PI * 2,
    phase: approachAngle,
  };
}

/** Posição no instante simulado. dtDays: dias desde a aproximação. */
export function orbitPosition(
  orbit: OrbitElements,
  dtDays: number
): { x: number; y: number; z: number } {
  // Período visual: órbitas próximas giram mais rápido (Kepler qualitativo).
  const periodDays = 3 + orbit.radius * 1.6;
  const u = orbit.phase + (dtDays / periodDays) * Math.PI * 2;
  const r = orbit.radius * (1 - orbit.eccentricity * Math.cos(u));
  // Ponto no plano orbital, depois inclina e gira o plano (node).
  const px = Math.cos(u) * r;
  const pz = Math.sin(u) * r;
  const y = -Math.sin(orbit.inclination) * pz;
  const zInclined = Math.cos(orbit.inclination) * pz;
  return {
    x: Math.cos(orbit.node) * px - Math.sin(orbit.node) * zInclined,
    y,
    z: Math.sin(orbit.node) * px + Math.cos(orbit.node) * zInclined,
  };
}
