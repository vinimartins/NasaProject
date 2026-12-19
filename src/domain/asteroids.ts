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

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function sizeComparison(diameterKm: number): string {
  const meters = diameterKm * 1000;
  if (meters < 15) return "menor que um ônibus";
  if (meters < 35) return "tamanho de uma baleia-azul";
  if (meters < 120) return "comparável a um campo de futebol";
  if (meters < 400) return "comparável à Torre Eiffel";
  return "maior que a Torre Eiffel";
}

export function velocityComparison(velocityKmh: number): string {
  const sound = velocityKmh / 1235;
  const iss = velocityKmh / 27600;
  return `${sound.toFixed(1).replace(".", ",")}× a velocidade do som · ${iss
    .toFixed(1)
    .replace(".", ",")}× a ISS`;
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
