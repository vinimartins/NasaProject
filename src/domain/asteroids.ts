export interface Approach {
  id: string;
  name: string;
  hazardous: boolean;
  diameterMinKm: number;
  diameterMaxKm: number;
  approachAt: Date;
  distanceKm: number;
  velocityKmh: number;
  jplUrl: string;
}

export const LUNAR_DISTANCE_KM = 384400;
export const TIME_ZONE = "America/Sao_Paulo";

export function dayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export type Lang = "pt" | "en";
export const localeOf = (lang: Lang) => (lang === "en" ? "en-US" : "pt-BR");

export function formatDateTime(date: Date, lang: Lang = "pt"): string {
  return new Intl.DateTimeFormat(localeOf(lang), {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function sizeComparison(diameterKm: number, lang: Lang = "pt"): string {
  const meters = diameterKm * 1000;
  const en = lang === "en";
  if (meters < 15) return en ? "smaller than a bus" : "menor que um ônibus";
  if (meters < 35) return en ? "the size of a blue whale" : "tamanho de uma baleia-azul";
  if (meters < 120) return en ? "comparable to a football field" : "comparável a um campo de futebol";
  if (meters < 400) return en ? "comparable to the Eiffel Tower" : "comparável à Torre Eiffel";
  return en ? "taller than the Eiffel Tower" : "maior que a Torre Eiffel";
}

export function velocityComparison(velocityKmh: number, lang: Lang = "pt"): string {
  const sound = velocityKmh / 1235;
  const iss = velocityKmh / 27600;
  const fmt = (n: number) =>
    n.toLocaleString(localeOf(lang), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return lang === "en"
    ? `${fmt(sound)}× the speed of sound · ${fmt(iss)}× the ISS`
    : `${fmt(sound)}× a velocidade do som · ${fmt(iss)}× a ISS`;
}

export function toCsv(items: Approach[]): string {
  const escape = (value: string | number) =>
    `"${String(value).replace(/"/g, '""')}"`;
  const rows = items.map((item) =>
    [
      item.name,
      item.approachAt.toISOString(),
      item.distanceKm.toFixed(0),
      (item.distanceKm / LUNAR_DISTANCE_KM).toFixed(2),
      item.diameterMinKm.toFixed(3),
      item.diameterMaxKm.toFixed(3),
      item.velocityKmh.toFixed(0),
      item.hazardous ? "sim" : "não",
      item.jplUrl,
    ]
      .map(escape)
      .join(",")
  );
  return [
    "nome,aproximacao_iso,distancia_km,distancias_lunares,diametro_min_km,diametro_max_km,velocidade_kmh,potencialmente_perigoso,nasa_jpl",
    ...rows,
  ].join("\n");
}

export const WINDOW_DAYS = 7;
const DAY_MS = 24 * 3600000;

/** Janela única do site: de agora até 7 dias à frente. Passadas ficam fora. */
export function upcomingApproaches(items: Approach[], nowMs: number): Approach[] {
  return items
    .filter((item) => {
      const t = item.approachAt.getTime();
      return t >= nowMs && t <= nowMs + WINDOW_DAYS * DAY_MS;
    })
    .sort((a, b) => a.approachAt.getTime() - b.approachAt.getTime());
}

/** As próximas N aproximações da janela, em ordem de passagem. */
export function nextApproaches(items: Approach[], nowMs: number, limit = 5): Approach[] {
  return upcomingApproaches(items, nowMs).slice(0, Math.max(0, limit));
}

export interface WatchWindow {
  /** Dia simulado (0–7) do instante da passagem, relativo ao início da janela. */
  approachDay: number;
  /** Início/fim da animação "assistir": ±12h ao redor da passagem, dentro da janela. */
  startDay: number;
  endDay: number;
}

/**
 * Janela de tempo para assistir à aproximação no radar: o instante da
 * passagem vira o centro da animação, sem sair da janela de 7 dias.
 * É só posicionamento do tempo simulado — nenhuma órbita nova é calculada.
 */
export function watchWindow(item: Approach, windowStartMs: number): WatchWindow {
  const approachDay = Math.min(
    WINDOW_DAYS,
    Math.max(0, (item.approachAt.getTime() - windowStartMs) / DAY_MS)
  );
  return {
    approachDay,
    startDay: Math.max(0, approachDay - 0.5),
    endDay: Math.min(WINDOW_DAYS, approachDay + 0.5),
  };
}

export type ApproachSort = "date" | "distance" | "size" | "velocity";
export interface ApproachFilters {
  search?: string;
  day?: string;
  hazardOnly?: boolean;
  favoritesOnly?: boolean;
  favoriteIds?: string[];
  /** Teto de distância em distâncias lunares; 0/undefined = sem teto. */
  maxLunar?: number;
  sort?: ApproachSort;
}

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Filtro + ordenação puros (busca sem acento/caixa, teto em luas). */
export function filterApproaches(items: Approach[], filters: ApproachFilters): Approach[] {
  const query = normalize(filters.search || "");
  const result = items.filter(
    (item) =>
      (!query || normalize(item.name).includes(query) || normalize(item.id).includes(query)) &&
      (!filters.day || dayKey(item.approachAt) === filters.day) &&
      (!filters.hazardOnly || item.hazardous) &&
      (!filters.favoritesOnly || (filters.favoriteIds || []).includes(item.id)) &&
      (!filters.maxLunar || item.distanceKm / LUNAR_DISTANCE_KM <= filters.maxLunar)
  );
  return [...result].sort((a, b) =>
    filters.sort === "distance"
      ? a.distanceKm - b.distanceKm
      : filters.sort === "size"
      ? b.diameterMaxKm - a.diameterMaxKm
      : filters.sort === "velocity"
      ? b.velocityKmh - a.velocityKmh
      : a.approachAt.getTime() - b.approachAt.getTime()
  );
}

export function groupByDay(items: Approach[]): [string, number][] {
  const grouped = new Map<string, number>();
  items.forEach((item) => {
    const key = dayKey(item.approachAt);
    grouped.set(key, (grouped.get(key) || 0) + 1);
  });
  return Array.from(grouped.entries()).sort();
}

/**
 * Escala radial logarítmica honesta para a faixa real das passagens
 * (tipicamente ~15×–200× a Lua): anéis em 20/50/100/200× e raio
 * proporcional a log10(distância), sem teto que cole tudo no anel externo.
 */
export const RADAR_RINGS = [20, 50, 100, 200];
export const RADAR_MAX_RADIUS = 184;
const RADAR_MIN_LUNAR = 1;
const RADAR_INNER_RADIUS = 8;

export function radarRadius(lunar: number): number {
  const clamped = Math.min(200, Math.max(RADAR_MIN_LUNAR, lunar));
  const fraction =
    Math.log10(clamped / RADAR_MIN_LUNAR) / Math.log10(200 / RADAR_MIN_LUNAR);
  return RADAR_INNER_RADIUS + fraction * (RADAR_MAX_RADIUS - RADAR_INNER_RADIUS);
}

/** Posição 0–100 do marcador de distância do card, na mesma escala log. */
export function distanceMeterPercent(lunar: number): number {
  const clamped = Math.min(200, Math.max(1, lunar));
  return (Math.log10(clamped) / Math.log10(200)) * 100;
}

export interface RadarPoint {
  item: Approach;
  x: number;
  y: number;
  radius: number;
}

/**
 * Ângulo = momento da passagem dentro da janela de 7 dias; raio = distância.
 * Pares sobrepostos são separados tangencialmente (só o ângulo muda, a
 * distância representada pelo raio nunca é alterada).
 */
export function layoutRadar(items: Approach[], windowStartMs: number): RadarPoint[] {
  const points = items.map((item) => {
    const fraction = Math.min(
      1,
      Math.max(0, (item.approachAt.getTime() - windowStartMs) / (WINDOW_DAYS * DAY_MS))
    );
    return {
      item,
      angle: fraction * Math.PI * 2 - Math.PI / 2,
      radius: radarRadius(item.distanceKm / LUNAR_DISTANCE_KM),
    };
  });
  const MIN_GAP = 16;
  for (let iteration = 0; iteration < 80; iteration++) {
    let moved = false;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i];
        const b = points[j];
        const ax = Math.cos(a.angle) * a.radius;
        const ay = Math.sin(a.angle) * a.radius;
        const bx = Math.cos(b.angle) * b.radius;
        const by = Math.sin(b.angle) * b.radius;
        const dx = bx - ax;
        const dy = by - ay;
        const dist = Math.hypot(dx, dy);
        if (dist >= MIN_GAP) continue;
        moved = true;
        const push = ((MIN_GAP - dist) / 2 + 0.5) / Math.max(a.radius, b.radius);
        const direction = dist === 0 ? (j % 2 === 0 ? 1 : -1) : Math.sign(dx * -Math.sin(a.angle) + dy * Math.cos(a.angle)) || 1;
        a.angle -= push * direction;
        b.angle += push * direction;
      }
    }
    if (!moved) break;
  }
  return points.map(({ item, angle, radius }) => ({
    item,
    radius,
    x: 200 + Math.cos(angle) * radius,
    y: 200 + Math.sin(angle) * radius,
  }));
}
