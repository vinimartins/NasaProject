import { useEffect, useMemo, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { ImageLightbox } from "./ImageLightbox";
import {
  curatedPlanetImage,
  imagedAsteroidName,
  nasaAssetUrl,
  nasaImageSearchUrl,
  pickAssetRendition,
  pickNasaImage,
  type NasaImage,
} from "../../domain/bodyImage";
import { usePrefs } from "../../preferences";

/**
 * Imagem realista do corpo clicado, lazy: planeta usa ID curado da
 * missão recente (busca por missão mais nova quando existe, fallback
 * no ID verificado), maior resolução razoável via srcset, crédito
 * único e nota honesta de limite. Asteroide comum: rocha ilustrativa
 * declarada, forma gerada do nome (cada um com silhueta própria).
 */
const cache = new Map<string, Promise<NasaImage | null>>();

async function fetchJson(url: string): Promise<unknown> {
  const r = await fetch(url);
  return r.ok ? r.json() : null;
}

/** Só asteroide visitado busca; planeta é URL direta verificada. */
function fetchAsteroidImage(nameEn: string): Promise<NasaImage | null> {
  const key = `asteroid:${nameEn}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = (async () => {
      const candidate = pickNasaImage(await fetchJson(nasaImageSearchUrl(nameEn)), nameEn);
      if (!candidate) return null;
      const assets = (await fetchJson(nasaAssetUrl(candidate.nasaId))) as
        | { collection?: { items?: Array<{ href?: string }> } }
        | null;
      const hrefs = (assets?.collection?.items ?? []).map((i) => i.href ?? "");
      const src = pickAssetRendition(hrefs);
      return src ? { ...candidate, src } : null;
    })().catch(() => null);
    cache.set(key, pending);
  }
  return pending;
}

const presentIn = keyframes`
  from { opacity: 0; transform: scale(.96); }
  to { opacity: 1; transform: scale(1); }
`;

const Figure = styled.figure`
  animation: ${presentIn} 280ms ease;
  @media (prefers-reduced-motion: reduce) { animation: none; }
  margin: 0.8rem auto 0;
  width: 100%;
  max-width: 440px;
  /* Sem letterbox: moldura responsiva 16/10 e foto cover preenche
     tudo (contain em caixa fixa gerava faixas pretas; painel 960
     com caixa 640x480 empurrava a página — revalidação v36). */
  .photo-frame {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 10;
    margin: 0 auto;
    border-radius: 14px;
    overflow: hidden;
    background: radial-gradient(circle at 50% 42%, #16244d 0%, #02040c 72%);
  }
  .photo-frame img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    opacity: 0;
    transition: opacity 0.35s ease;
  }
  .photo-frame img.loaded { opacity: 1; }
  .photo-loading {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: #dbeafe;
    font-size: 0.9rem;
  }
  svg {
    display: block;
    width: 100%;
    margin: 0 auto;
    aspect-ratio: 16 / 10;
    border-radius: 14px;
    background: #02040c;
  }
  figcaption {
    margin-top: 0.45rem;
    font-size: 0.82rem;
    line-height: 1.45;
    opacity: 0.92;
  }
  figcaption a { color: inherit; font-weight: 700; }
  .enlarge {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    cursor: zoom-in;
    border-radius: 14px;
    min-height: 44px;
  }
  .enlarge:focus-visible { outline: 3px solid #7dd3fc; outline-offset: 3px; }
  .enlarge-badge {
    position: absolute;
    right: 0.55rem;
    bottom: 0.55rem;
    padding: 0.28rem 0.6rem;
    border-radius: 999px;
    background: rgba(2, 6, 23, 0.72);
    color: #f8fafc;
    font-size: 0.78rem;
    font-weight: 700;
    pointer-events: none;
  }
`;

/** Hash estável do nome: silhueta e crateras próprias por asteroide. */
function seedFrom(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return h >>> 0;
}

function IllustrativeRock({ label }: { label: string }) {
  const { path, craters, specks } = useMemo(() => {
    let s = seedFrom(label);
    const rnd = () => {
      s = Math.imul(s ^ (s >>> 15), 2246822519);
      return ((s >>> 9) % 1000) / 1000;
    };
    const pts: string[] = [];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const r = 78 + rnd() * 42;
      pts.push(`${i === 0 ? "M" : "L"}${(320 + Math.cos(a) * r * 1.55).toFixed(1)},${(200 + Math.sin(a) * r).toFixed(1)}`);
    }
    const craters = Array.from({ length: 46 }, () => ({
      x: 170 + rnd() * 300, y: 110 + rnd() * 180, r: 3 + rnd() * 17, o: 0.25 + rnd() * 0.5,
    }));
    const specks = Array.from({ length: 220 }, () => ({
      x: 150 + rnd() * 340, y: 90 + rnd() * 220, r: 0.6 + rnd() * 1.8, o: 0.15 + rnd() * 0.55,
    }));
    return { path: `${pts.join(" ")} Z`, craters, specks };
  }, [label]);
  return (
    <svg viewBox="0 0 640 400" role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="bi-space" cx="68%" cy="38%" r="95%">
          <stop offset="0%" stopColor="#101a38" /><stop offset="100%" stopColor="#01030a" />
        </radialGradient>
        <radialGradient id="bi-rock" cx="30%" cy="24%" r="92%">
          <stop offset="0%" stopColor="#c9b69c" /><stop offset="38%" stopColor="#7d6750" />
          <stop offset="74%" stopColor="#403127" /><stop offset="100%" stopColor="#120b07" />
        </radialGradient>
        <filter id="bi-rough"><feTurbulence type="fractalNoise" baseFrequency=".045 .07" numOctaves="5" seed="17" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="16" /></filter>
        <filter id="bi-grain"><feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="4" seed="9" /><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .95 .95 .95 0 -.52" /><feComposite operator="in" in2="SourceGraphic" /></filter>
        <clipPath id="bi-clip"><path d={path} /></clipPath>
      </defs>
      <rect width="640" height="400" fill="url(#bi-space)" />
      {Array.from({ length: 130 }, (_, i) => (
        <circle key={i} cx={(i * 173 + 31) % 640} cy={(i * 97 + 17) % 400} r={0.5 + (i % 3) * 0.45} fill="#dbeafe" opacity={0.25 + (i % 5) * 0.13} />
      ))}
      <g filter="url(#bi-rough)">
        <path d={path} fill="url(#bi-rock)" />
        <g clipPath="url(#bi-clip)">
          <path d="M140,400 L360,60 L470,400 Z" fill="#fff" opacity=".10" />
          <path d="M420,70 L640,400 L430,400 L360,190 Z" fill="#000" opacity=".42" />
          {craters.map((c, i) => (
            <g key={i} opacity={c.o}>
              <circle cx={c.x} cy={c.y} r={c.r} fill="#1d130c" />
              <path d={`M${c.x - c.r},${c.y} A${c.r},${c.r} 0 0 1 ${c.x + c.r},${c.y}`} fill="none" stroke="#d8c3a5" strokeWidth={Math.max(1, c.r / 7)} opacity=".55" />
            </g>
          ))}
          {specks.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={c.r} fill={i % 2 ? "#e8dcc8" : "#17100b"} opacity={c.o} />)}
          <rect x="120" y="60" width="400" height="280" fill="#000" filter="url(#bi-grain)" opacity=".55" />
        </g>
      </g>
      <path d={path} fill="none" stroke="#f5e6cf" strokeWidth="1.6" opacity=".28" filter="url(#bi-rough)" />
    </svg>
  );
}

function IllustrativePlanet({ label, color }: { label: string; color: string }) {
  return (
    <svg viewBox="0 0 640 400" role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="bi-planet" cx="34%" cy="28%" r="85%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".8" />
          <stop offset="30%" stopColor={color} />
          <stop offset="100%" stopColor="#020617" />
        </radialGradient>
      </defs>
      <rect width="640" height="400" fill="#02040c" />
      <circle cx="320" cy="200" r="150" fill="url(#bi-planet)" />
    </svg>
  );
}

export function BodyImage({
  kind,
  nameEn,
  displayName,
  color = "#9a8a7a",
}: {
  kind: "planet" | "asteroid";
  nameEn: string;
  displayName: string;
  color?: string;
}) {
  const { t, lang } = usePrefs();
  const imagedName = kind === "asteroid" ? imagedAsteroidName(nameEn) : null;
  const planetImage = kind === "planet" ? curatedPlanetImage(nameEn) : null;
  const [fetched, setFetched] = useState<NasaImage | null>(null);
  const [settled, setSettled] = useState(kind === "planet");
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const enlargeRef = useRef<HTMLButtonElement>(null);
  const closeLightbox = () => {
    setOpen(false);
    enlargeRef.current?.focus();
  };
  const image = failed ? null : planetImage ?? fetched;

  useEffect(() => {
    let alive = true;
    setFetched(null);
    setFailed(false);
    setLoaded(false);
    setOpen(false);
    setNatural(null);
    if (kind === "planet") {
      setSettled(true);
      return;
    }
    setSettled(false);
    if (!imagedName) {
      setSettled(true);
      return;
    }
    fetchAsteroidImage(imagedName).then((img) => {
      if (!alive) return;
      setFetched(img);
      setSettled(true);
    });
    return () => { alive = false; };
  }, [imagedName, kind, nameEn]);

  if (image) {
    const note = lang === "en" ? image.noteEn : image.notePt;
    const caption = (
      <>
        {t("bodyPhoto")}{image.mission ? ` · ${image.mission}` : ""} — {image.title}
        <br />
        {t("photoCredit")}: {image.credit} ·{" "}
        <a href={image.sourceUrl} target="_blank" rel="noreferrer">{t("photoSource")}</a>
        {note ? <><br />{note}</> : null}
      </>
    );
    const alt = `${t("bodyPhoto")}: ${displayName} — ${image.title}`;
    return (
      <Figure>
        <button
          type="button"
          className="enlarge"
          ref={enlargeRef}
          aria-label={`${t("enlargePhoto")}: ${displayName}`}
          onClick={() => setOpen(true)}
        >
          <span className="photo-frame" style={{ display: "block" }}>
            {!loaded && <span className="photo-loading" role="status">{t("loadingPhoto")}</span>}
            <img
              className={loaded ? "loaded" : undefined}
              src={image.src}
              alt={alt}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={(event) => {
                setLoaded(true);
                setNatural({
                  width: event.currentTarget.naturalWidth,
                  height: event.currentTarget.naturalHeight,
                });
              }}
              onError={() => setFailed(true)}
            />
            <span className="enlarge-badge" aria-hidden="true">⛶ {t("enlarge")}</span>
          </span>
        </button>
        <figcaption>{caption}</figcaption>
        {open && (
          <ImageLightbox
            label={`${t("enlargePhoto")}: ${displayName}`}
            naturalSize={
              image.width && image.height
                ? { width: image.width, height: image.height }
                : natural
            }
            caption={caption}
            onClose={closeLightbox}
          >
            <img src={image.src} alt={alt} referrerPolicy="no-referrer" draggable={false} />
          </ImageLightbox>
        )}
      </Figure>
    );
  }
  const illustration = kind === "asteroid"
    ? <IllustrativeRock label={displayName} />
    : <IllustrativePlanet label={displayName} color={color} />;
  const illustrationCaption = !settled
    ? t("loadingPhoto")
    : kind === "asteroid" && !imagedName
      ? t("illustrativeRock")
      : t("photoUnavailable");
  return (
    <Figure aria-live="polite">
      <button
        type="button"
        className="enlarge"
        ref={enlargeRef}
        aria-label={`${t("enlargeImage")}: ${displayName}`}
        onClick={() => setOpen(true)}
      >
        <span className="photo-frame" style={{ display: "block" }}>
          {illustration}
          <span className="enlarge-badge" aria-hidden="true">⛶ {t("enlarge")}</span>
        </span>
      </button>
      <figcaption>{illustrationCaption}</figcaption>
      {open && (
        <ImageLightbox
          label={`${t("enlargeImage")}: ${displayName}`}
          naturalSize={{ width: 640, height: 400 }}
          caption={illustrationCaption}
          onClose={closeLightbox}
        >
          {illustration}
        </ImageLightbox>
      )}
    </Figure>
  );
}
