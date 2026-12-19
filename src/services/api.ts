import axios from "axios";
import { Approach, dayKey } from "../domain/asteroids";

// Chave própria via env quando houver; DEMO_KEY tem limite baixo (429).
const apiKey = process.env.REACT_APP_NASA_API_KEY || "DEMO_KEY";
const FEED_CACHE_KEY = "near-earth-asteroids:feed-cache:v1";
const BACKOFF_KEY = "near-earth-asteroids:feed-backoff-until";
const FRESH_MS = 6 * 3600000; // cache fresco: nem chama a NASA
const BACKOFF_MS = 30 * 60000; // após 429, não repetir por 30 min

interface FeedNeo {
  id: string;
  name: string;
  nasa_jpl_url: string;
  is_potentially_hazardous_asteroid: boolean;
  estimated_diameter: { kilometers: { estimated_diameter_min: number; estimated_diameter_max: number } };
  close_approach_data: {
    epoch_date_close_approach: number;
    miss_distance: { kilometers: string };
    relative_velocity: { kilometers_per_hour: string };
  }[];
}
export interface OrbitalDetail {
  orbitClass?: string;
  periodDays?: string;
  perihelionAu?: string;
  aphelionAu?: string;
  observations?: number;
}

function datePlus(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return dayKey(date);
}

type FeedData = { near_earth_objects: Record<string, FeedNeo[]> };

function readCache(): { at: number; data: FeedData } | null {
  try {
    const raw = localStorage.getItem(FEED_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function parseFeed(data: FeedData): Approach[] {
  return Object.values(data.near_earth_objects || {})
    .flatMap((neos) =>
      neos.flatMap((neo) =>
        neo.close_approach_data.map((approach) => ({
          id: `${neo.id}-${approach.epoch_date_close_approach}`,
          name: neo.name,
          hazardous: neo.is_potentially_hazardous_asteroid,
          diameterMinKm: neo.estimated_diameter.kilometers.estimated_diameter_min,
          diameterMaxKm: neo.estimated_diameter.kilometers.estimated_diameter_max,
          approachAt: new Date(approach.epoch_date_close_approach),
          distanceKm: Number(approach.miss_distance.kilometers),
          velocityKmh: Number(approach.relative_velocity.kilometers_per_hour),
          jplUrl: neo.nasa_jpl_url,
        }))
      )
    )
    .sort((a, b) => a.approachAt.getTime() - b.approachAt.getTime());
}

let inFlight: Promise<Approach[]> | null = null;

export function fetchApproaches(): Promise<Approach[]> {
  if (inFlight) return inFlight; // nunca repetir requisição em andamento
  const cache = readCache();
  const now = Date.now();
  if (cache && now - cache.at < FRESH_MS) return Promise.resolve(parseFeed(cache.data));
  const backoffUntil = Number(localStorage.getItem(BACKOFF_KEY) || 0);
  if (now < backoffUntil) {
    if (cache) return Promise.resolve(parseFeed(cache.data));
    return Promise.reject(new Error("A NASA limitou as consultas agora (429). Aguarde alguns minutos e tente de novo."));
  }
  inFlight = axios
    .get<FeedData>("https://api.nasa.gov/neo/rest/v1/feed", {
      params: { start_date: datePlus(0), end_date: datePlus(7), api_key: apiKey },
    })
    .then(({ data }) => {
      try {
        localStorage.setItem(FEED_CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
        localStorage.removeItem(BACKOFF_KEY);
      } catch {}
      return parseFeed(data);
    })
    .catch((error) => {
      const status = error?.response?.status;
      if (status === 429) {
        try { localStorage.setItem(BACKOFF_KEY, String(Date.now() + BACKOFF_MS)); } catch {}
      }
      if (cache) return parseFeed(cache.data); // fallback: última resposta boa
      throw new Error(
        status === 429
          ? "A NASA limitou as consultas agora (429). Aguarde alguns minutos e tente de novo."
          : "Não foi possível carregar os dados da NASA agora. Tente novamente."
      );
    })
    .finally(() => { inFlight = null; });
  return inFlight;
}

const orbitalCache = new Map<string, OrbitalDetail>();
export async function fetchOrbitalDetail(approachId: string): Promise<OrbitalDetail> {
  const neoId = approachId.split("-")[0];
  const cached = orbitalCache.get(neoId);
  if (cached) return cached;
  const { data } = await axios.get(`https://api.nasa.gov/neo/rest/v1/neo/${neoId}`, {
    params: { api_key: apiKey },
  });
  const orbit = data.orbital_data || {};
  const detail: OrbitalDetail = {
    orbitClass: orbit.orbit_class?.orbit_class_type,
    periodDays: orbit.orbital_period,
    perihelionAu: orbit.perihelion_distance,
    aphelionAu: orbit.aphelion_distance,
    observations: orbit.observations_used,
  };
  orbitalCache.set(neoId, detail);
  return detail;
}
