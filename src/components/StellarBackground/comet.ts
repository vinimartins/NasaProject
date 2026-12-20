// Cometa que persegue o mouse: cabeça com inércia (mola amortecida) e
// cauda de partículas que nascem atrás dela e apagam. Lógica pura para
// testar sem canvas; o desenho fica no StellarBackground.
export type CometParticle = {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; r: number; hue: number;
};
export type Comet = {
  x: number; y: number; vx: number; vy: number;
  particles: CometParticle[]; spawnCarry: number;
};

export const COMET_MAX_PARTICLES = 90;

export function createComet(x: number, y: number): Comet {
  return { x, y, vx: 0, vy: 0, particles: [], spawnCarry: 0 };
}

// Avança um frame. `active=false` (sobre cards/controles ou sem mouse):
// a cabeça congela, nenhuma partícula nasce e a cauda só apaga — custo
// mínimo por cima do conteúdo, como pedido.
export function stepComet(
  comet: Comet,
  target: { x: number; y: number },
  active: boolean,
  dtMs: number,
  random: () => number = Math.random
): Comet {
  const dt = Math.min(Math.max(dtMs, 0), 50) / 16.667; // frames de ~60fps
  if (active && dt > 0) {
    // Mola amortecida: persegue com atraso, acelera de longe e
    // desacelera ao chegar, sem oscilar em volta do cursor.
    const stiffness = 0.045;
    const damping = Math.pow(0.82, dt);
    comet.vx = (comet.vx + (target.x - comet.x) * stiffness * dt) * damping;
    comet.vy = (comet.vy + (target.y - comet.y) * stiffness * dt) * damping;
    comet.x += comet.vx * dt;
    comet.y += comet.vy * dt;

    const speed = Math.hypot(comet.vx, comet.vy);
    // Cauda proporcional à velocidade: parado vira só um brilho suave.
    comet.spawnCarry += Math.min(6, speed * 0.55) * dt;
    while (comet.spawnCarry >= 1 && comet.particles.length < COMET_MAX_PARTICLES) {
      comet.spawnCarry -= 1;
      const spread = 1.6 + speed * 0.12;
      comet.particles.push({
        x: comet.x + (random() - 0.5) * spread,
        y: comet.y + (random() - 0.5) * spread,
        // Partícula fica para trás: herda parte da velocidade ao contrário.
        vx: -comet.vx * (0.12 + random() * 0.2) + (random() - 0.5) * 0.5,
        vy: -comet.vy * (0.12 + random() * 0.2) + (random() - 0.5) * 0.5,
        life: 0,
        maxLife: 34 + random() * 30,
        r: 0.8 + random() * 2.1,
        hue: random() < 0.25 ? 265 : random() < 0.5 ? 195 : 215,
      });
    }
    if (comet.particles.length >= COMET_MAX_PARTICLES) comet.spawnCarry = 0;
  } else {
    comet.vx = 0;
    comet.vy = 0;
    comet.spawnCarry = 0;
  }

  comet.particles = comet.particles.filter((p) => {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.96, dt);
    p.vy *= Math.pow(0.96, dt);
    return p.life < p.maxLife;
  });
  return comet;
}

export function cometSpeed(comet: Comet): number {
  return Math.hypot(comet.vx, comet.vy);
}
