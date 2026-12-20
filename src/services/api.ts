import { Approach, dayKey } from "../domain/asteroids";

// Chave própria via env quando houver; DEMO_KEY tem limite baixo (429).
const apiKey = process.env.REACT_APP_NASA_API_KEY || "DEMO_KEY";
const FEED_CACHE_KEY = "near-earth-asteroids:feed-cache:v2";
const BACKOFF_KEY = "near-earth-asteroids:backoff:v2";
const ORBITAL_CACHE_KEY = "near-earth-asteroids:orbital-cache:v1";
const LOCK_KEY = "near-earth-asteroids:feed-lock";
const FRESH_MS = 12 * 3600000; // aproximações da semana mudam pouco: 12h sem chamar a NASA
const ORBITAL_FRESH_MS = 30 * 24 * 3600000; // órbita é praticamente fixa: 30 dias
const LOCK_MS = 20000;
const TIMEOUT_MS = 12000;


// fetch nativo (sem axios): menos peso no bundle, mesmo timeout/backoff.
class HttpError extends Error { constructor(public status:number, public retryAfter?:number){super(String(status));} }
async function getJson<T>(url:string, params:Record<string,string>):Promise<T>{
  const qs=new URLSearchParams(params).toString();
  const ctrl=new AbortController(); const timer=setTimeout(()=>ctrl.abort(),TIMEOUT_MS);
  try{
    const res=await fetch(`${url}?${qs}`,{signal:ctrl.signal});
    if(!res.ok) throw new HttpError(res.status, Number(res.headers.get("retry-after"))||undefined);
    return await res.json() as T;
  } finally { clearTimeout(timer); }
}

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
type FeedCache = { at: number; startDate: string; data: FeedData };

function storageGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function storageSet(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch {}
}
function storageRemove(key: string) {
  try { localStorage.removeItem(key); } catch {}
}

function readCache(): FeedCache | null {
  try {
    const raw = storageGet(FEED_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const valid = parsed && typeof parsed.at === "number" && typeof parsed.startDate === "string"
      && parsed.data && typeof parsed.data.near_earth_objects === "object" && parsed.data.near_earth_objects;
    if (!valid) { if (raw) storageRemove(FEED_CACHE_KEY); return null; }
    return parsed;
  } catch {
    storageRemove(FEED_CACHE_KEY);
    return null;
  }
}
function parseFeed(data: FeedData): Approach[] {
  return Object.values(data?.near_earth_objects || {})
    .flatMap((neos) => (Array.isArray(neos) ? neos : []))
    .flatMap((neo) => {
      const diameter = neo?.estimated_diameter?.kilometers;
      if (!neo?.id || !neo?.name || !diameter || !Array.isArray(neo.close_approach_data)) return [];
      return neo.close_approach_data
        .filter((a) => Number.isFinite(a?.epoch_date_close_approach)
          && Number.isFinite(Number(a?.miss_distance?.kilometers))
          && Number.isFinite(Number(a?.relative_velocity?.kilometers_per_hour)))
        .map((approach) => ({
          id: `${neo.id}-${approach.epoch_date_close_approach}`,
          name: neo.name,
          hazardous: neo.is_potentially_hazardous_asteroid,
          diameterMinKm: neo.estimated_diameter.kilometers.estimated_diameter_min,
          diameterMaxKm: neo.estimated_diameter.kilometers.estimated_diameter_max,
          approachAt: new Date(approach.epoch_date_close_approach),
          distanceKm: Number(approach.miss_distance.kilometers),
          velocityKmh: Number(approach.relative_velocity.kilometers_per_hour),
          jplUrl: neo.nasa_jpl_url || "",
        }));
    })
    .sort((a, b) => a.approachAt.getTime() - b.approachAt.getTime());
}

// --- Backoff compartilhado (feed + orbital): respeita Retry-After e
// dobra a espera a cada 429 seguido (30min → 1h → 2h, teto), com jitter.
interface Backoff { until: number; strikes: number }
function readBackoff(): Backoff {
  try {
    const parsed = JSON.parse(storageGet(BACKOFF_KEY) || "null");
    if (parsed && typeof parsed.until === "number") return parsed;
  } catch {}
  return { until: 0, strikes: 0 };
}
export function backoffMsFor(strikes: number, retryAfterSeconds?: number): number {
  if (retryAfterSeconds && retryAfterSeconds > 0) return Math.min(retryAfterSeconds * 1000, 2 * 3600000);
  const base = Math.min(30 * 60000 * 2 ** Math.max(0, strikes - 1), 2 * 3600000);
  return base + Math.random() * 60000; // jitter de até 1min dessincroniza abas/visitantes
}
function registerRateLimit(error: any) {
  const retryAfter = Number(error?.retryAfter);
  const strikes = readBackoff().strikes + 1;
  storageSet(BACKOFF_KEY, JSON.stringify({
    until: Date.now() + backoffMsFor(strikes, Number.isFinite(retryAfter) ? retryAfter : undefined),
    strikes,
  }));
}
function clearBackoff() { storageRemove(BACKOFF_KEY); }

let inFlight: Promise<Approach[]> | null = null;

function refreshFeed(cache: FeedCache | null): Promise<Approach[]> {
  if (inFlight) return inFlight; // dedupe: nunca repetir requisição em andamento
  // Dedupe entre abas: outra aba já buscando + cache utilizável = usa o cache.
  const lockAt = Number(storageGet(LOCK_KEY) || 0);
  if (cache && Date.now() - lockAt < LOCK_MS) return Promise.resolve(parseFeed(cache.data));
  storageSet(LOCK_KEY, String(Date.now()));
  inFlight = getJson<FeedData>("https://api.nasa.gov/neo/rest/v1/feed", {
      start_date: datePlus(0), end_date: datePlus(7), api_key: apiKey,
    })
    .then((data) => {
      storageSet(FEED_CACHE_KEY, JSON.stringify({ at: Date.now(), startDate: datePlus(0), data }));
      clearBackoff();
      return parseFeed(data);
    })
    .catch((error) => {
      if (error?.status === 429) registerRateLimit(error);
      if (cache) return parseFeed(cache.data); // fallback: última resposta boa
      throw new Error(
        error?.status === 429
          ? "A NASA limitou as consultas agora (429). Aguarde alguns minutos e tente de novo."
          : "Não foi possível carregar os dados da NASA agora. Tente novamente."
      );
    })
    .finally(() => {
      inFlight = null;
      storageRemove(LOCK_KEY);
    });
  return inFlight;
}

/**
 * Cache-first com stale-while-revalidate: havendo cache, a tela abre na
 * hora com ele (zero espera de rede) e a atualização roda em segundo
 * plano só se o cache passou de 12h ou virou o dia — chamando onUpdate
 * com os dados novos. Sem cache, uma única requisição deduplicada.
 */
export function fetchApproaches(onUpdate?: (items: Approach[]) => void): Promise<Approach[]> {
  const cache = readCache();
  const now = Date.now();
  const stale = !cache || now - cache.at >= FRESH_MS || cache.startDate !== datePlus(0);
  if (cache) {
    if (stale && now >= readBackoff().until) {
      refreshFeed(cache).then((items) => onUpdate?.(items)).catch(() => {});
    }
    return Promise.resolve(parseFeed(cache.data));
  }
  if (now < readBackoff().until) {
    return Promise.reject(new Error("A NASA limitou as consultas agora (429). Aguarde alguns minutos e tente de novo."));
  }
  return refreshFeed(null);
}

// --- Detalhe orbital: cache persistente de 30 dias + dedupe em voo +
// mesmo backoff do feed. Clicar no mesmo asteroide nunca rechama a NASA.
type OrbitalCache = Record<string, { at: number; detail: OrbitalDetail }>;
function readOrbitalCache(): OrbitalCache {
  try {
    const parsed = JSON.parse(storageGet(ORBITAL_CACHE_KEY) || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch { return {}; }
}
const orbitalInFlight = new Map<string, Promise<OrbitalDetail>>();

export function fetchOrbitalDetail(approachId: string): Promise<OrbitalDetail> {
  const neoId = approachId.split("-")[0];
  // Destaque editorial (2026 YV) não é id NeoWs: não gastar requisição.
  if (!/^\d+$/.test(neoId)) return Promise.resolve({});
  const cached = readOrbitalCache()[neoId];
  if (cached && Date.now() - cached.at < ORBITAL_FRESH_MS) return Promise.resolve(cached.detail);
  const pending = orbitalInFlight.get(neoId);
  if (pending) return pending;
  if (Date.now() < readBackoff().until) {
    return cached ? Promise.resolve(cached.detail) : Promise.resolve({});
  }
  const request = getJson<any>(`https://api.nasa.gov/neo/rest/v1/neo/${neoId}`, { api_key: apiKey })
    .then((data) => {
      const orbit = data.orbital_data || {};
      const detail: OrbitalDetail = {
        orbitClass: orbit.orbit_class?.orbit_class_type,
        periodDays: orbit.orbital_period,
        perihelionAu: orbit.perihelion_distance,
        aphelionAu: orbit.aphelion_distance,
        observations: orbit.observations_used,
      };
      const all = readOrbitalCache();
      all[neoId] = { at: Date.now(), detail };
      storageSet(ORBITAL_CACHE_KEY, JSON.stringify(all));
      return detail;
    })
    .catch((error) => {
      if (error?.status === 429) registerRateLimit(error);
      return cached ? cached.detail : {};
    })
    .finally(() => orbitalInFlight.delete(neoId));
  orbitalInFlight.set(neoId, request);
  return request;
}
