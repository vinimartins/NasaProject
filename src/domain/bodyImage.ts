/**
 * Imagem realista ao clicar num corpo — fontes e honestidade:
 *
 * - Planetas e asteroides já visitados/fotografados por sonda:
 *   foto real da NASA Image and Video Library (images.nasa.gov),
 *   API pública sem chave. Mídia da NASA geralmente não tem
 *   copyright nos EUA, mas o crédito é dado e itens de terceiros
 *   (© de outra instituição) ou ilustrações de artista são
 *   descartados na seleção — nunca fingir foto onde não há.
 * - Asteroide comum da semana: ninguém fotografou; a forma real é
 *   desconhecida (como no Eyes on Asteroids, só visitados têm
 *   modelo de forma). Mostra rocha ilustrativa DECLARADA.
 */

/** Asteroides com imagem real de sonda (visitados/fotografados). */
export const IMAGED_ASTEROIDS = [
  "Bennu", "Ryugu", "Itokawa", "Eros", "Vesta", "Ceres", "Didymos",
  "Dimorphos", "Dinkinesh", "Lutetia", "Steins", "Gaspra", "Ida",
  "Mathilde", "Annefrank", "Braille", "Arrokoth",
] as const;

/** Nome "limpo" do asteroide dentro do nome NeoWs, se for conhecido. */
export function imagedAsteroidName(neoName: string): string | null {
  const found = IMAGED_ASTEROIDS.find((name) =>
    new RegExp(`\\b${name}\\b`, "i").test(neoName)
  );
  return found ?? null;
}

export interface NasaImage {
  src: string;
  title: string;
  credit: string;
  sourceUrl: string;
}

interface NasaItem {
  data?: Array<{
    title?: string;
    description?: string;
    center?: string;
    secondary_creator?: string;
    nasa_id?: string;
  }>;
  links?: Array<{ href?: string; render?: string }>;
}

const ARTIST = /artist|illustration|rendering|concept art|animation/i;
const THIRD_PARTY = /©|copyright (?!nasa)/i;

/**
 * Escolhe a primeira foto real do corpo: título/descrição citam o
 * corpo, sem ilustração de artista e sem © de terceiros. Crédito
 * sempre presente (NASA/centro/criador secundário).
 */
export function pickNasaImage(payload: unknown, bodyNameEn: string): NasaImage | null {
  const items = (payload as { collection?: { items?: NasaItem[] } })?.collection?.items;
  if (!Array.isArray(items)) return null;
  const nameRe = new RegExp(`\\b${bodyNameEn}\\b`, "i");
  for (const item of items) {
    const data = item.data?.[0];
    const href = item.links?.find(
      (l) => l.href && /^https:\/\//.test(l.href) && /\.(jpe?g|png)(\?|$)/i.test(l.href)
    )?.href;
    if (!data?.title || !href) continue;
    const text = `${data.title} ${data.description ?? ""}`;
    if (!nameRe.test(text)) continue;
    if (ARTIST.test(text) || THIRD_PARTY.test(text)) continue;
    const creditParts = ["NASA", data.center, data.secondary_creator].filter(Boolean);
    return {
      src: href,
      title: data.title,
      credit: creditParts.filter((v, i) => creditParts.indexOf(v) === i).join(" / "),
      sourceUrl: data.nasa_id
        ? `https://images.nasa.gov/details/${encodeURIComponent(data.nasa_id)}`
        : "https://images.nasa.gov",
    };
  }
  return null;
}

/** URL da busca (sem chave) na NASA Image and Video Library. */
export function nasaImageSearchUrl(bodyNameEn: string, kind: "planet" | "asteroid"): string {
  const q = kind === "planet" ? `${bodyNameEn} planet` : `${bodyNameEn} asteroid spacecraft`;
  return `https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=image&page_size=24`;
}
