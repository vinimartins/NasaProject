/**
 * Imagem realista ao clicar num corpo — URLs DIRETAS verificadas
 * visualmente (2026-12-23), sem busca dinâmica: a busca escolhia
 * ilustração do Kepler p/ Terra, foto de foguete p/ Júpiter e
 * thumbnail P&B p/ Netuno, e os links da busca são só preview.
 * Cada planeta aponta para a rendição ~large/~orig conferida em
 * dimensões reais (1920px na maioria; Mercúrio 504px é o disco
 * inteiro de maior resolução da biblioteca — exibido sem ampliar).
 * Crédito único, missão e limite honesto na legenda. Asteroide
 * comum: rocha ilustrativa DECLARADA; visitado busca foto com
 * rejeição de ilustração/© e rendições do endpoint /asset.
 */

export const IMAGED_ASTEROIDS = [
  "Bennu", "Ryugu", "Itokawa", "Eros", "Vesta", "Ceres", "Didymos",
  "Dimorphos", "Dinkinesh", "Lutetia", "Steins", "Gaspra", "Ida",
  "Mathilde", "Annefrank", "Braille", "Arrokoth",
] as const;

export function imagedAsteroidName(neoName: string): string | null {
  const found = IMAGED_ASTEROIDS.find((name) =>
    new RegExp(`\\b${name}\\b`, "i").test(neoName)
  );
  return found ?? null;
}

export interface CuratedPlanetImage {
  nasaId: string;
  mission: string;
  title: string;
  credit: string;
  /** URL direta da rendição verificada (nunca ~thumb/~medium). */
  src: string;
  /** Largura real em px da rendição, conferida no download. */
  width: number;
  height: number;
  notePt?: string;
  noteEn?: string;
}

const asset = (id: string, rendition: string) =>
  `https://images-assets.nasa.gov/image/${id}/${id}~${rendition}.jpg`;

/** Conferidas visualmente uma a uma (contato 2026-12-23). */
export const CURATED_PLANET_IMAGES: Record<string, CuratedPlanetImage> = {
  Mercury: {
    nasaId: "PIA16850", mission: "MESSENGER", title: "Mercury in enhanced color",
    credit: "NASA / Johns Hopkins APL / Carnegie Institution",
    src: asset("PIA16850", "orig"), width: 504, height: 471,
    notePt: "Cores realçadas da MESSENGER; é o disco inteiro de maior resolução na biblioteca da NASA, exibido sem ampliar.",
    noteEn: "MESSENGER enhanced color; the highest-resolution full disk in NASA's library, shown without upscaling.",
  },
  Venus: {
    nasaId: "PIA23791", mission: "Mariner 10", title: "Venus from Mariner 10",
    credit: "NASA / JPL-Caltech",
    src: asset("PIA23791", "orig"), width: 2245, height: 1096,
    notePt: "Duas vistas das nuvens de Vênus (Mariner 10, 1974); a superfície fica escondida sob as nuvens.",
    noteEn: "Two views of Venus's clouds (Mariner 10, 1974); the surface hides beneath the clouds.",
  },
  Earth: {
    nasaId: "GSFC_20171208_Archive_e000678", mission: "DSCOVR/EPIC",
    title: "Earth from DSCOVR/EPIC", credit: "NASA / NOAA",
    src: asset("GSFC_20171208_Archive_e000678", "large"), width: 1920, height: 1920,
  },
  Mars: {
    nasaId: "GSFC_20171208_Archive_e000332", mission: "Hubble",
    title: "Mars portrait near close approach", credit: "NASA / ESA / STScI",
    src: asset("GSFC_20171208_Archive_e000332", "large"), width: 1920, height: 1920,
  },
  Jupiter: {
    nasaId: "PIA04866", mission: "Cassini", title: "Cassini Jupiter Portrait",
    credit: "NASA / JPL / Space Science Institute",
    src: asset("PIA04866", "large"), width: 1536, height: 1920,
  },
  Saturn: {
    nasaId: "PIA11141", mission: "Cassini", title: "Saturn, four years on",
    credit: "NASA / JPL / Space Science Institute",
    src: asset("PIA11141", "large"), width: 1920, height: 929,
  },
  Uranus: {
    nasaId: "PIA02963", mission: "Hubble", title: "Bright clouds on Uranus",
    credit: "NASA / JPL / STScI",
    src: asset("PIA02963", "large"), width: 1893, height: 1920,
    notePt: "Cores representativas (Hubble, infravermelho próximo): não é o que o olho veria.",
    noteEn: "Representative colors (Hubble, near-infrared): not what the eye would see.",
  },
  Neptune: {
    nasaId: "PIA01492", mission: "Voyager 2", title: "Neptune full disk",
    credit: "NASA / JPL",
    src: asset("PIA01492", "large"), width: 1920, height: 1917,
    notePt: "Voyager 2, 1989 — única sonda que visitou Netuno.",
    noteEn: "Voyager 2, 1989 — the only spacecraft to visit Neptune.",
  },
};

export interface NasaImage {
  src: string;
  title: string;
  credit: string;
  sourceUrl: string;
  mission?: string;
  notePt?: string;
  noteEn?: string;
  /** Largura real: o painel nunca amplia além dela (sem borrão). */
  width?: number;
  height?: number;
}

export function curatedPlanetImage(nameEn: string): NasaImage | null {
  const c = CURATED_PLANET_IMAGES[nameEn];
  if (!c) return null;
  return {
    src: c.src, title: c.title, credit: c.credit, mission: c.mission,
    notePt: c.notePt, noteEn: c.noteEn, width: c.width, height: c.height,
    sourceUrl: `https://images.nasa.gov/details/${encodeURIComponent(c.nasaId)}`,
  };
}

interface NasaItem {
  data?: Array<{
    title?: string;
    description?: string;
    center?: string;
    secondary_creator?: string;
    nasa_id?: string;
  }>;
  links?: Array<{ href?: string; width?: number }>;
}

const REJECT =
  /artist|illustration|rendering|concept art|animation|comparison|compared|side[- ]by[- ]side|collage|montage|diagram|infographic|poster|simulat|kepler|exoplanet|transit|annotated|labeled|labelled|chart|launch vehicle|rocket/i;
const THIRD_PARTY = /©|copyright (?!nasa)/i;

/** Crédito único: sem repetir NASA/centro/criador já citados. */
export function uniqueCredit(parts: Array<string | undefined>): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    for (const piece of part.split("/").map((s) => s.trim()).filter(Boolean)) {
      const key = piece.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(piece);
    }
  }
  return out.join(" / ");
}

/**
 * Rendição do endpoint /asset: ~large (1920px) ou ~orig, nunca
 * thumb/medium/small — os links da busca são só preview borrado.
 */
export function pickAssetRendition(hrefs: string[]): string | null {
  const images = hrefs
    .map((h) => h.replace(/^http:\/\//, "https://"))
    .filter((h) => /^https:\/\//.test(h) && /\.(jpe?g|png)(\?|$)/i.test(h));
  return (
    images.find((h) => /~large\./i.test(h)) ??
    images.find((h) => /~orig\./i.test(h)) ??
    null
  );
}

export interface AsteroidPhotoCandidate extends NasaImage {
  nasaId: string;
}

/** Candidato a foto de asteroide visitado; src final vem do /asset. */
export function pickNasaImage(
  payload: unknown,
  bodyNameEn: string
): AsteroidPhotoCandidate | null {
  const items = (payload as { collection?: { items?: NasaItem[] } })?.collection?.items;
  if (!Array.isArray(items)) return null;
  const nameRe = new RegExp(`\\b${bodyNameEn}\\b`, "i");
  for (const item of items) {
    const data = item.data?.[0];
    if (!data?.title || !data.nasa_id) continue;
    const text = `${data.title} ${data.description ?? ""}`;
    if (!nameRe.test(text)) continue;
    if (REJECT.test(text) || THIRD_PARTY.test(text)) continue;
    return {
      src: "",
      nasaId: data.nasa_id,
      title: data.title,
      credit: uniqueCredit(["NASA", data.center, data.secondary_creator]),
      sourceUrl: `https://images.nasa.gov/details/${encodeURIComponent(data.nasa_id)}`,
    };
  }
  return null;
}

export function nasaImageSearchUrl(bodyNameEn: string): string {
  return `https://images-api.nasa.gov/search?q=${encodeURIComponent(`${bodyNameEn} asteroid spacecraft`)}&media_type=image&page_size=24`;
}

export function nasaAssetUrl(nasaId: string): string {
  return `https://images-api.nasa.gov/asset/${encodeURIComponent(nasaId)}`;
}
