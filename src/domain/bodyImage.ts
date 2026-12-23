/**
 * Imagem realista ao clicar num corpo — curadoria e honestidade:
 * planetas têm ID curado e verificado na NASA Image Library, da missão
 * recente de maior resolução (MESSENGER, Magellan, Apollo/DSCOVR,
 * Hubble, Juno, Cassini, JWST, Voyager). Onde a biblioteca não guarda
 * a missão mais nova (DSCOVR/EPIC, Akatsuki, JWST), a busca é por
 * missão com termos obrigatórios e o ID curado é o fallback — nunca o
 * primeiro resultado genérico (ilustração do Kepler p/ Terra, ruído
 * p/ Netuno). Ilustração, comparação/colagem/diagrama, exoplaneta e
 * © de terceiros são rejeitados. Maior resolução razoável via srcset,
 * sem thumbnail borrado. Asteroide comum: rocha ilustrativa DECLARADA.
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
  missionQuery?: string;
  requiredTerms?: string[];
  notePt?: string;
  noteEn?: string;
}

/** IDs conferidos nas páginas oficiais NASA Photojournal/Science. */
export const CURATED_PLANET_IMAGES: Record<string, CuratedPlanetImage> = {
  Mercury: { nasaId: "PIA16850", mission: "MESSENGER" },
  Venus: {
    nasaId: "PIA00159",
    mission: "Magellan",
    missionQuery: "Venus Akatsuki ultraviolet",
    requiredTerms: ["akatsuki"],
    notePt: "Mosaico de radar da Magellan (nuvens escondem a superfície); Akatsuki é da JAXA e pode não estar na biblioteca da NASA.",
    noteEn: "Magellan radar mosaic (clouds hide the surface); Akatsuki is JAXA's and may not be in NASA's library.",
  },
  Earth: {
    nasaId: "AS17-148-22727",
    mission: "DSCOVR/EPIC",
    missionQuery: "DSCOVR EPIC Earth full disk",
    requiredTerms: ["dscovr", "epic"],
  },
  Mars: {
    nasaId: "PIA01253",
    mission: "Hubble",
    missionQuery: "Mars Hubble full disk",
    requiredTerms: ["hubble"],
  },
  Jupiter: { nasaId: "PIA23801", mission: "Juno" },
  Saturn: { nasaId: "PIA11141", mission: "Cassini" },
  Uranus: {
    nasaId: "PIA01280",
    mission: "JWST/NIRCam",
    missionQuery: "Uranus Webb NIRCam rings",
    requiredTerms: ["webb"],
    notePt: "Imagem no infravermelho (JWST/Hubble): cores representativas, não o que o olho veria.",
    noteEn: "Infrared image (JWST/Hubble): representative colors, not what the eye would see.",
  },
  Neptune: {
    nasaId: "PIA01492",
    mission: "Voyager 2",
    notePt: "Melhor disco inteiro disponível: Voyager 2, 1989 — única sonda que visitou Netuno; resolução limitada pela época.",
    noteEn: "Best full disk available: Voyager 2, 1989 — the only spacecraft to visit Neptune; resolution limited by its era.",
  },
};

export interface NasaImage {
  src: string;
  srcSet?: string;
  title: string;
  credit: string;
  sourceUrl: string;
  mission?: string;
  notePt?: string;
  noteEn?: string;
}

interface NasaItem {
  data?: Array<{
    title?: string;
    description?: string;
    center?: string;
    secondary_creator?: string;
    nasa_id?: string;
  }>;
  links?: Array<{ href?: string; render?: string; width?: number; height?: number }>;
}

const REJECT =
  /artist|illustration|rendering|concept art|animation|comparison|compared|side[- ]by[- ]side|collage|montage|diagram|infographic|poster|simulat|kepler|exoplanet|transit|annotated|labeled|labelled|chart/i;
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

/** Maior resolução razoável: srcset completo; src = maior até 1920px. */
export function pickRenditions(
  links: NonNullable<NasaItem["links"]>
): { src: string; srcSet?: string } | null {
  const images = links
    .filter((l) => l.href && /^https:\/\//.test(l.href) && /\.(jpe?g|png)(\?|$)/i.test(l.href))
    .map((l) => ({ href: l.href as string, width: l.width ?? 0 }));
  if (!images.length) return null;
  const sized = images.filter((i) => i.width > 0).sort((a, b) => a.width - b.width);
  if (!sized.length) {
    const best =
      images.find((i) => /~orig\./i.test(i.href)) ??
      images.find((i) => /~large\./i.test(i.href)) ??
      images.find((i) => /~medium\./i.test(i.href)) ??
      images[0];
    return { src: best.href };
  }
  const reasonable = [...sized].reverse().find((i) => i.width <= 1920) ?? sized[sized.length - 1];
  return {
    src: reasonable.href,
    srcSet: sized.map((i) => `${i.href} ${i.width}w`).join(", "),
  };
}

function toImage(item: NasaItem): NasaImage | null {
  const data = item.data?.[0];
  if (!data?.title || !item.links) return null;
  const renditions = pickRenditions(item.links);
  if (!renditions) return null;
  return {
    ...renditions,
    title: data.title,
    credit: uniqueCredit(["NASA", data.center, data.secondary_creator]),
    sourceUrl: data.nasa_id
      ? `https://images.nasa.gov/details/${encodeURIComponent(data.nasa_id)}`
      : "https://images.nasa.gov",
  };
}

export function pickNasaImage(
  payload: unknown,
  bodyNameEn: string,
  requiredTerms: string[] = []
): NasaImage | null {
  const items = (payload as { collection?: { items?: NasaItem[] } })?.collection?.items;
  if (!Array.isArray(items)) return null;
  const nameRe = new RegExp(`\\b${bodyNameEn}\\b`, "i");
  let best: { image: NasaImage; width: number } | null = null;
  for (const item of items) {
    const data = item.data?.[0];
    if (!data?.title) continue;
    const text = `${data.title} ${data.description ?? ""}`;
    if (!nameRe.test(text)) continue;
    if (REJECT.test(text) || THIRD_PARTY.test(text)) continue;
    if (requiredTerms.some((term) => !text.toLowerCase().includes(term))) continue;
    const image = toImage(item);
    if (!image) continue;
    const width = Math.max(0, ...(item.links ?? []).map((l) => l.width ?? 0));
    if (!best || width > best.width) best = { image, width };
  }
  return best?.image ?? null;
}

export function pickCuratedImage(payload: unknown, nasaId: string): NasaImage | null {
  const items = (payload as { collection?: { items?: NasaItem[] } })?.collection?.items;
  if (!Array.isArray(items)) return null;
  const item = items.find(
    (i) => i.data?.[0]?.nasa_id?.toLowerCase() === nasaId.toLowerCase()
  );
  return item ? toImage(item) : null;
}

export function nasaImageSearchUrl(bodyNameEn: string, kind: "planet" | "asteroid"): string {
  const curated = kind === "planet" ? CURATED_PLANET_IMAGES[bodyNameEn] : undefined;
  const q = curated?.missionQuery
    ? curated.missionQuery
    : kind === "planet"
      ? `${bodyNameEn} planet`
      : `${bodyNameEn} asteroid spacecraft`;
  return `https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=image&page_size=24`;
}

export function nasaImageByIdUrl(nasaId: string): string {
  return `https://images-api.nasa.gov/search?nasa_id=${encodeURIComponent(nasaId)}&media_type=image`;
}
