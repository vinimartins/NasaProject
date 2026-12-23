// Modelo heliocêntrico honesto do radar 3D.
//
// Sol no centro; planetas (incl. a Terra) orbitam o Sol em posição
// angular aproximada (longitude média). Asteroides NÃO orbitam a
// Terra: o feed do NeoWs só traz a aproximação (instante, distância,
// velocidade), sem elementos orbitais — então cada asteroide é
// posicionado junto à Terra no instante da passagem, com afastamento
// em escala log da distância real, e deriva numa trajetória aberta
// esquemática. Nada de órbita fechada em torno da Terra nem efeméride
// inventada.
export type Vec3 = { x: number; y: number; z: number };

export type Flyby = {
  offset: number;
  direction: Vec3;
  drift: Vec3;
};

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

const unit = (v: Vec3): Vec3 => {
  const length = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / length, y: v.y / length, z: v.z / length };
};

/**
 * Afastamento esquemático: log da distância real em distâncias
 * lunares, contido junto à Terra para o aglomerado de asteroides não
 * cobrir os planetas internos vizinhos.
 */
export function flybyOffset(lunarDistance: number): number {
  const clamped = Math.min(200, Math.max(1, lunarDistance));
  return 0.1 + 0.34 * (Math.log10(clamped) / Math.log10(200));
}

export function flybyFor(id: string, lunarDistance: number): Flyby {
  const theta = hashSeed(id + ":flyby") * Math.PI * 2;
  const inclination = (hashSeed(id + ":inc") - 0.5) * 1.1;
  const direction = unit({
    x: Math.cos(theta) * Math.cos(inclination),
    y: Math.sin(inclination),
    z: Math.sin(theta) * Math.cos(inclination),
  });
  const drift = unit({
    x: -Math.sin(theta),
    y: (hashSeed(id + ":drift") - 0.5) * 0.6,
    z: Math.cos(theta),
  });
  return { offset: flybyOffset(lunarDistance), direction, drift };
}

/**
 * Posição relativa à Terra. dtDays: dias desde a aproximação.
 * Em dt=0 a distância é o afastamento da passagem; longe dela o
 * asteroide se afasta (trajetória aberta, nunca volta em órbita).
 */
export function flybyPosition(flyby: Flyby, dtDays: number): Vec3 {
  const spread = flyby.offset * (1 + 0.18 * Math.abs(dtDays));
  const along = dtDays * 0.11;
  return {
    x: flyby.direction.x * spread + flyby.drift.x * along,
    y: flyby.direction.y * spread + flyby.drift.y * along,
    z: flyby.direction.z * spread + flyby.drift.z * along,
  };
}
