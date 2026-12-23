import { useEffect, useState } from "react";
import styled from "styled-components";
import { imagedAsteroidName, nasaImageSearchUrl, pickNasaImage, type NasaImage } from "../../domain/bodyImage";
import { usePrefs } from "../../preferences";

/**
 * Imagem realista do corpo clicado, lazy (só busca ao abrir o painel):
 * planeta e asteroide já fotografado ganham foto real da NASA Image
 * Library (sem chave), com crédito e link da fonte; asteroide comum
 * ganha rocha ilustrativa declarada — forma real desconhecida.
 * Falha de rede cai para representação ilustrativa, nunca quebra.
 */
const cache = new Map<string, Promise<NasaImage | null>>();

function fetchNasaImage(nameEn: string, kind: "planet" | "asteroid"): Promise<NasaImage | null> {
  const key = `${kind}:${nameEn}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = fetch(nasaImageSearchUrl(nameEn, kind))
      .then((r) => (r.ok ? r.json() : null))
      .then((payload) => pickNasaImage(payload, nameEn))
      .catch(() => null);
    cache.set(key, pending);
  }
  return pending;
}

const Figure = styled.figure`
  margin: 0.7rem 0 0;
  max-width: 420px;
  img, svg {
    display: block;
    width: 100%;
    max-height: 300px;
    object-fit: cover;
    border-radius: 14px;
    background: #050816;
  }
  figcaption {
    margin-top: 0.45rem;
    font-size: 0.82rem;
    line-height: 1.45;
    opacity: 0.92;
  }
  figcaption a { color: inherit; font-weight: 700; }
`;

/** Rocha ilustrativa realista (irregular, crateras, sombra) em SVG. */
function IllustrativeRock({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 420 260" role="img" aria-label={label}>
      <defs>
        <radialGradient id="bi-space" cx="70%" cy="40%" r="90%">
          <stop offset="0%" stopColor="#16224a" /><stop offset="100%" stopColor="#030612" />
        </radialGradient>
        <radialGradient id="bi-rock" cx="32%" cy="26%" r="88%">
          <stop offset="0%" stopColor="#c2ae94" /><stop offset="42%" stopColor="#77624e" />
          <stop offset="76%" stopColor="#403127" /><stop offset="100%" stopColor="#170f0a" />
        </radialGradient>
        <filter id="bi-tex">
          <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="4" seed="11" />
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .9 .9 .9 0 -.5" />
          <feComposite operator="in" in2="SourceGraphic" />
        </filter>
        <clipPath id="bi-clip">
          <path d="M96,138 L128,72 L196,44 L272,58 L330,104 L342,166 L292,216 L204,228 L128,202 Z" />
        </clipPath>
      </defs>
      <rect width="420" height="260" fill="url(#bi-space)" />
      {Array.from({ length: 60 }, (_, i) => (
        <circle key={i} cx={(i * 173 + 31) % 420} cy={(i * 97 + 17) % 260} r={0.7 + (i % 3) * 0.5} fill="#dbeafe" opacity={0.35 + (i % 5) * 0.12} />
      ))}
      <path d="M96,138 L128,72 L196,44 L272,58 L330,104 L342,166 L292,216 L204,228 L128,202 Z"
        fill="url(#bi-rock)" stroke="#0b0603" strokeWidth="3" />
      <g clipPath="url(#bi-clip)">
        <path d="M96,138 L196,44 L226,132 L160,208 L128,202 Z" fill="#fff" opacity=".12" />
        <path d="M272,58 L342,166 L292,216 L226,132 Z" fill="#000" opacity=".3" />
        <rect x="80" y="30" width="280" height="210" fill="#000" filter="url(#bi-tex)" opacity=".5" />
        <g fill="#261a12" stroke="#a98a68" strokeWidth="2.5">
          <ellipse cx="176" cy="104" rx="30" ry="20" transform="rotate(-16 176 104)" />
          <ellipse cx="262" cy="152" rx="36" ry="24" transform="rotate(12 262 152)" />
          <ellipse cx="196" cy="184" rx="20" ry="13" />
          <ellipse cx="292" cy="92" rx="15" ry="10" />
          <ellipse cx="138" cy="162" rx="13" ry="9" />
        </g>
      </g>
    </svg>
  );
}

/** Esfera ilustrativa do planeta (fallback sem foto). */
function IllustrativePlanet({ label, color }: { label: string; color: string }) {
  return (
    <svg viewBox="0 0 420 260" role="img" aria-label={label}>
      <defs>
        <radialGradient id="bi-planet" cx="34%" cy="28%" r="85%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".85" />
          <stop offset="28%" stopColor={color} />
          <stop offset="100%" stopColor="#020617" />
        </radialGradient>
        <clipPath id="bi-pclip"><circle cx="210" cy="130" r="96" /></clipPath>
      </defs>
      <rect width="420" height="260" fill="#050816" />
      <circle cx="210" cy="130" r="96" fill="url(#bi-planet)" />
      <g clipPath="url(#bi-pclip)" opacity=".28" fill="#000">
        <ellipse cx="210" cy="92" rx="110" ry="13" />
        <ellipse cx="210" cy="138" rx="112" ry="16" />
        <ellipse cx="210" cy="182" rx="104" ry="12" />
      </g>
      <circle cx="210" cy="130" r="96" fill="none" stroke={color} strokeWidth="2" opacity=".7" />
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
  /** Nome em inglês p/ busca (planeta) ou nome NeoWs (asteroide). */
  nameEn: string;
  displayName: string;
  color?: string;
}) {
  const { t } = usePrefs();
  const imagedName = kind === "planet" ? nameEn : imagedAsteroidName(nameEn);
  const [image, setImage] = useState<NasaImage | null>(null);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    let alive = true;
    setImage(null);
    setSettled(false);
    if (!imagedName) {
      setSettled(true);
      return;
    }
    fetchNasaImage(imagedName, kind).then((img) => {
      if (!alive) return;
      setImage(img);
      setSettled(true);
    });
    return () => { alive = false; };
  }, [imagedName, kind]);

  if (image) {
    return (
      <Figure>
        <img src={image.src} alt={`${t("bodyPhoto")}: ${displayName} — ${image.title}`}
          loading="lazy" decoding="async" referrerPolicy="no-referrer" />
        <figcaption>
          {t("bodyPhoto")} · {image.title}
          <br />
          {t("photoCredit")}: {image.credit} ·{" "}
          <a href={image.sourceUrl} target="_blank" rel="noreferrer">{t("photoSource")}</a>
        </figcaption>
      </Figure>
    );
  }
  return (
    <Figure aria-live="polite">
      {kind === "asteroid"
        ? <IllustrativeRock label={displayName} />
        : <IllustrativePlanet label={displayName} color={color} />}
      <figcaption>
        {!settled
          ? t("loadingPhoto")
          : kind === "asteroid" && !imagedName
            ? t("illustrativeRock")
            : t("photoUnavailable")}
      </figcaption>
    </Figure>
  );
}
