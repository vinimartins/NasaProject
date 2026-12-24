import { useContext, useEffect, useMemo, useReducer, useState } from "react";
import { AsteroidContext } from "../../AsteroidContext";
import {
  Approach,
  LUNAR_DISTANCE_KM,
  RADAR_RINGS,
  ApproachSort,
  filterApproaches,
  distanceMeterPercent,
  formatDateTime,
  groupByDay,
  layoutRadar,
  nextApproaches,
  radarRadius,
  sizeComparison,
  toCsv,
  upcomingApproaches,
  velocityComparison,
} from "../../domain/asteroids";
import { fetchOrbitalDetail, OrbitalDetail } from "../../services/api";
import {
  PLANETS, Planet, SUN_DIAMETER_KM, bodyDrawRadius, diameterVsEarth, distanceMillionKm,
  orbitVisible, planetDrawRadius, planetLabelPositions, planetName, planetOrbitRadius, planetPosition, planetVisible, visiblePlanets, SCALE_CENTER, SCALE_X,
} from "../../domain/planets";
import { Radar3D } from "../Radar3D";
import { initialSelectionState, selectionReducer } from "../../domain/selectionState";
import { panelNeedsScroll } from "../Radar3D/camera";
import { MeteorAlert } from "../MeteorAlert";
import { BodyImage } from "../BodyImage";
import { usePrefs } from "../../preferences";
import { withFeaturedApproach } from "../FeaturedPassage";
import {
  Badge,
  Button,
  Card,
  Cards,
  CardTop,
  Chips,
  Container,
  Controls,
  DayChart,
  Detail,
  FavoriteButton,
  Footer,
  HeroGrid,
  NextPanel,
  ResultsHead,
  Message,
  NextFive,
  RadarWrap,
  Stats,
  SelectionSheet,
} from "./styles";

const FAVORITES_KEY = "near-earth-asteroids:favorites";
const SHOW_PLANETS_KEY = "near-earth-asteroids:show-planets";
const SHOW_ORBITS_KEY = "near-earth-asteroids:show-orbits";

/** Contagem isolada: o tick de 1s re-renderiza só este texto, não a página. */
function LiveCountdown({ target }: { target?: Approach }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const { t } = usePrefs();
  return <strong className="countdown">{countdown(target, now, t("now"))}</strong>;
}

function countdown(target: Approach | undefined, now: number, nowLabel: string): string {
  if (!target) return "—";
  const diff = target.approachAt.getTime() - now;
  if (diff <= 0) return nowLabel;
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return `${Math.floor(hours / 24)}d ${hours % 24}h ${minutes}m ${seconds}s`;
}

export function AsteroidsTable() {
  const { t, lang } = usePrefs();
  const { items, loading, error, reload } = useContext(AsteroidContext);
  const [minimized, setMinimized] = useState<string[]>([]);
  // Estado ÚNICO filtros/seleção/watch (domain/selectionState):
  // Assistir/selecionar nunca tocam filtros; só limpar explícito zera.
  const [selection, dispatchSelection] = useReducer(selectionReducer, initialSelectionState);
  const { search, day, hazardOnly, favoritesOnly, sort, maxLunar } = selection.filters;
  const setSearch = (v: string) => dispatchSelection({ type: "filter", patch: { search: v } });
  const setDay = (v: string) => dispatchSelection({ type: "filter", patch: { day: v } });
  const setHazardOnly = (v: boolean) => dispatchSelection({ type: "filter", patch: { hazardOnly: v } });
  const setFavoritesOnly = (v: boolean) => dispatchSelection({ type: "filter", patch: { favoritesOnly: v } });
  const setSort = (v: ApproachSort) => dispatchSelection({ type: "filter", patch: { sort: v } });
  const setMaxLunar = (v: number) => dispatchSelection({ type: "filter", patch: { maxLunar: v } });
  const setSelected = (item: Approach | null) => dispatchSelection({ type: "select", itemId: item?.id ?? null });
  const [hovered, setHovered] = useState<Approach | null>(null);
  const [view, setView] = useState<"asteroids" | "planets">("asteroids");
  // Filtro único mostrar/ocultar planetas: mesmo estado na escala,
  // no radar 3D e no 2D (antes só existia dentro do 3D). Persistido.
  const [showPlanets, setShowPlanets] = useState<boolean>(() => {
    try { return localStorage.getItem(SHOW_PLANETS_KEY) !== "0"; } catch { return true; }
  });
  // Órbitas: filtro independente do de planetas, também persistido.
  const [showOrbits, setShowOrbits] = useState<boolean>(() => {
    try { return localStorage.getItem(SHOW_ORBITS_KEY) !== "0"; } catch { return true; }
  });
  const [planet, setPlanet] = useState<Planet | null>(null);
  const [meteorSim, setMeteorSim] = useState(false);
  const [orbital, setOrbital] = useState<OrbitalDetail | null>(null);
  const [now, setNow] = useState(Date.now());
  const [radar3d, setRadar3d] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites)); } catch {}
  }, [favorites]);
  useEffect(() => {
    try { localStorage.setItem(SHOW_PLANETS_KEY, showPlanets ? "1" : "0"); } catch {}
    // Detalhe de planeta ocultado pelo filtro fecha junto (Terra fica).
    if (planet && !planetVisible(planet, showPlanets)) setPlanet(null);
  }, [showPlanets, planet]);
  useEffect(() => {
    try { localStorage.setItem(SHOW_ORBITS_KEY, showOrbits ? "1" : "0"); } catch {}
  }, [showOrbits]);
  useEffect(() => {
    setOrbital(null);
    if (!selection.selectedId) return;
    let active = true;
    fetchOrbitalDetail(selection.selectedId)
      .then((detail) => active && setOrbital(detail))
      .catch(() => active && setOrbital({}));
    return () => {
      active = false;
    };
  }, [selection.selectedId]);

  const upcoming = useMemo(
    () => upcomingApproaches(withFeaturedApproach(items), now),
    [items, now]
  );
  const days = useMemo(() => groupByDay(upcoming), [upcoming]);
  const selected = upcoming.find((i) => i.id === selection.selectedId) ?? null;
  const watchItem = upcoming.find((i) => i.id === selection.watchItemId) ?? null;
  const watch = watchItem ? { item: watchItem, nonce: selection.watchNonce } : null;

  const filtered = useMemo(
    () => filterApproaches(upcoming, { search, day, hazardOnly, favoritesOnly, favoriteIds: favorites, maxLunar, sort }),
    [upcoming, search, day, hazardOnly, favoritesOnly, favorites, maxLunar, sort]
  );

  const nextFive = useMemo(
    () => nextApproaches(withFeaturedApproach(items), now, 5),
    [items, now]
  );
  // Com filtro ativo, detalhe/selecao/proximas seguem o filtro:
  // filtro com 0 resultados nao mostra detalhe de fora dele.
  const filtersActive = Boolean(search || day || hazardOnly || favoritesOnly || maxLunar > 0);
  const selectedVisible = selected && (!filtersActive || filtered.some((i) => i.id === selected.id)) ? selected : null;
  const visibleNextFive = filtersActive ? filtered.slice(0, 5) : nextFive;
  const nextTitle = visibleNextFive.length === 1 ? t("nextOne") : t("nextFive").replace("{n}", String(visibleNextFive.length));
  const favoritesThisWeek = favorites.filter((id) => upcoming.some((i) => i.id === id)).length;
  const next = upcoming[0];
  const closest = [...upcoming].sort((a, b) => a.distanceKm - b.distanceKm)[0];
  const closestFiltered = [...filtered].sort((a, b) => a.distanceKm - b.distanceKm)[0];
  // Ordenação não é filtro: não entra na contagem (busca+distância+
  // "Mais rápido" dizia "3 filtros ativos"). Limpar aparece também
  // só com ordenação alterada.
  const activeFilterCount = [search, day, hazardOnly, favoritesOnly, maxLunar > 0].filter(Boolean).length;
  const hasActiveFilters = activeFilterCount > 0 || sort !== "date";
  const fmt = (n: number, digits = 1) =>
    n.toLocaleString(lang === "en" ? "en-US" : "pt-BR", {
      minimumFractionDigits: digits, maximumFractionDigits: digits,
    });
  const fmtInt = (n: number) => Math.round(n).toLocaleString(lang === "en" ? "en-US" : "pt-BR");
  const auLabel = (value?: string) => {
    const n = Number(value);
    return value && Number.isFinite(n) ? fmt(n, 3) : "—";
  };
  const lunarLabel = (item: Approach) =>
    `${fmt(item.distanceKm / LUNAR_DISTANCE_KM)}× ${t("moon")}`;
  const radarPoints = useMemo(() => layoutRadar(filtered, now), [filtered, now]);
  const maxDayCount = Math.max(1, ...days.map(([, count]) => count));
  const planetLabels = useMemo(() => planetLabelPositions(now), [now]);
  // Janela do relógio simulado: início fixo da semana (sem filtro),
  // senão filtrar pausado mudava a data exibida sem o slider andar.
  const windowStartMs = upcoming.length ? upcoming[0].approachAt.getTime() : now;

  function clearFilters() {
    dispatchSelection({ type: "clearFilters" });
  }
  /** Assistir: anima o tempo da passagem SEM limpar os filtros —
   * o item assistido já está no conjunto filtrado (faixa/detalhe
   * seguem o filtro), e limpar fazia título/concordância voltarem
   * ao estado sem filtro (defeito da revalidação da PR #35). */
  function watchApproach(item: Approach) {
    setView("asteroids");
    setRadar3d(true);
    dispatchSelection({ type: "watch", itemId: item.id, nonce: Date.now() });
    document.getElementById("radar")?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }
  function selectAndShow(item: Approach) {
    setSelected(item);
    window.setTimeout(() => {
      document.getElementById("detalhes")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }
  function selectPlanet(pl: Planet) {
    setPlanet(pl);
    // Sem salto: só rola se o painel nasceu fora da tela (mobile).
    window.setTimeout(() => {
      const panel = document.getElementById("planeta-detalhe");
      if (panel && panelNeedsScroll(panel.getBoundingClientRect(), window.innerHeight)) {
        panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }, 60);
  }
  function toggleFavorite(id: string) {
    setFavorites((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }
  function exportCsv() {
    const url = URL.createObjectURL(new Blob([toCsv(filtered)], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "asteroides-proximos.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (loading)
    return (
      <Message role="status">
        <div className="orbit" aria-hidden="true" />
        <h2>{t("loadingTitle")}</h2>
        <p>{t("loadingSub")}</p>
      </Message>
    );
  if (error)
    return (
      <Message role="alert">
        <div className="orbit" aria-hidden="true" />
        <h2>{t("errorTitle")}</h2>
        <p>{error}</p>
        <Button onClick={reload}>{t("retry")}</Button>
      </Message>
    );

  return (
    <Container>
      {meteorSim && <MeteorAlert onClose={() => setMeteorSim(false)} />}
      <HeroGrid $full={view === "planets"}>
        <RadarWrap id="radar" aria-label={t("radarAria")}>
          <p className="panel-kicker">{view === "planets" ? t("solarScale") : t("radarWeek")}</p>
          <h2>{view === "planets" ? t("planetsTitle") : t("whoPasses")}</h2>
          <p className="panel-sub">
            {view === "planets"
              ? t("planetsSub")
              : `${t("radarSub")} ${radar3d ? t("radarHint3d") : t("radarHint2d")}`}
          </p>
          <div role="group" aria-label={t("viewGroup")} style={{ display: "flex", gap: ".5rem", margin: ".4rem 0", flexWrap: "wrap", justifyContent: "center" }}>
            <Button active={view === "asteroids"} aria-pressed={view === "asteroids"} onClick={() => { setView("asteroids"); setPlanet(null); }}>{t("asteroids")}</Button>
            <Button active={view === "planets"} aria-pressed={view === "planets"} onClick={() => { setView("planets"); setPlanet(null); }}>{t("planetsScale")}</Button>
            <label className="planets-toggle" aria-disabled={view === "asteroids" && !radar3d}>
              <input
                type="checkbox"
                disabled={view === "asteroids" && !radar3d}
                checked={showPlanets}
                aria-describedby={showPlanets ? undefined : "planets-hidden-hint"}
                onChange={(e) => setShowPlanets(e.target.checked)}
              />
              {t("showPlanets")}
            </label>
            <label className="planets-toggle" aria-disabled={view === "asteroids" && !radar3d}>
              <input
                type="checkbox"
                disabled={view === "asteroids" && !radar3d}
                checked={showOrbits}
                aria-describedby={showOrbits ? undefined : "orbits-hidden-hint"}
                onChange={(e) => setShowOrbits(e.target.checked)}
              />
              {t("showOrbits")}
            </label>
            <Button onClick={() => setMeteorSim(true)}>{t("simulateMeteor")}</Button>
          </div>
          {!showPlanets && !(view === "asteroids" && !radar3d) && (
            <p id="planets-hidden-hint" className="planets-hidden-hint" role="status">{t("planetsHiddenHint")}</p>
          )}
          {!showOrbits && !(view === "asteroids" && !radar3d) && (
            <p id="orbits-hidden-hint" className="planets-hidden-hint" role="status">{t("orbitsHiddenHint")}</p>
          )}
          {view === "asteroids" && (
          <div role="group" aria-label={t("radarMode")} style={{ display: "flex", gap: ".5rem", margin: ".4rem 0" }}>
            <Button active={radar3d} aria-pressed={radar3d} onClick={() => setRadar3d(true)}>Radar 3D</Button>
            <Button active={!radar3d} aria-pressed={!radar3d} onClick={() => setRadar3d(false)}>Radar 2D</Button>
          </div>
          )}
          {view === "asteroids" && closestFiltered && (
            <button type="button" className="closest-callout" onClick={() => selectAndShow(closestFiltered)}>
              {t("closest")}: <strong>{closestFiltered.name}</strong> · {lunarLabel(closestFiltered)}
            </button>
          )}
          {view === "asteroids" && !filtered.length && <p className="radar-empty" role="status">{t("radarEmpty")}</p>}
          <div className="radar-stage">
          {hovered && !radar3d && (
            <div className="radar-tooltip" role="status">
              <strong>{hovered.name}</strong> · {lunarLabel(hovered)} · {formatDateTime(hovered.approachAt, lang)}
            </div>
          )}
          {view === "planets" ? (
            <svg className="planets-svg" viewBox="0 0 800 400" role="img" aria-label={t("planetsAria")}>
              <circle cx={SCALE_CENTER.x} cy={SCALE_CENTER.y} r={bodyDrawRadius(SUN_DIAMETER_KM)} fill="#fbbf24" />
              <text className="svg-label" x={SCALE_CENTER.x} y={SCALE_CENTER.y + bodyDrawRadius(SUN_DIAMETER_KM) + 15} textAnchor="middle" fontSize="12">{t("sun")}</text>
              {orbitVisible(showOrbits) && PLANETS.map((pl) => (
                <ellipse key={`orbit-${pl.name}`} className="svg-orbit" data-orbit={pl.name} cx={SCALE_CENTER.x} cy={SCALE_CENTER.y} rx={planetOrbitRadius(pl.au) * SCALE_X} ry={planetOrbitRadius(pl.au)} strokeWidth={planet?.name === pl.name ? 2.5 : 1.4} style={planet?.name === pl.name ? { stroke: "var(--accent)" } : undefined} />
              ))}
              {visiblePlanets(showPlanets).map((pl) => {
                const { x, y } = planetPosition(pl, now);
                const r = planetDrawRadius(pl.diameterKm);
                const label = planetLabels.get(pl.name)!;
                return (
                  <g key={pl.name}>
                    {/* Rótulo ancorado no planeta + linha-guia: nunca
                        aparece junto a outro planeta. */}
                    <line x1={x} y1={y} x2={label.x} y2={label.y} stroke="var(--accent)" strokeWidth="1.2" opacity="0.65" />
                    <text className="svg-label" textAnchor="middle" x={label.x} y={label.y - 2}>
                      <tspan x={label.x} fontSize="11.5">{planetName(pl, lang)}</tspan>
                      <tspan x={label.x} dy="13" fontSize="9.5">{fmt(pl.au, pl.au < 10 ? 2 : 1)} {t("auUnit")}</tspan>
                    </text>
                    {pl.name === "Saturno" && <ellipse cx={x} cy={y} rx={r * 1.9} ry={r * 0.55} fill="none" stroke="#c9a86a" strokeWidth="2" opacity="0.9" />}
                    <circle cx={x} cy={y} r={r} fill={pl.color} stroke="var(--svg-label-stroke)" strokeWidth="1.5" />
                    <circle className="point-hit" cx={x} cy={y} r="26" fill="transparent" role="button" tabIndex={0}
                      aria-label={`${planetName(pl, lang)}, ${fmt(pl.au, 3)} ${t("auFromSun")}, ${t("diameterKm")} ${fmtInt(pl.diameterKm)} km`}
                      onClick={() => selectPlanet(pl)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectPlanet(pl); } }}>
                      <title>{`${planetName(pl, lang)} · ${fmt(pl.au, 2)} ${t("auUnit")}`}</title>
                    </circle>
                  </g>
                );
              })}
            </svg>
          ) : null}
          {/* 3D fica montado (oculto) ao trocar para escala/2D: o
              tempo simulado não reinicia ao voltar. */}
          <div hidden={view !== "asteroids" || !radar3d} style={{ width: "100%", minWidth: 0 }}>
            <Radar3D windowStartMs={windowStartMs} points={radarPoints} selectedId={selected?.id} showPlanets={showPlanets} showOrbits={showOrbits} onSelect={setSelected} onSelectPlanet={selectPlanet} onFallback={() => setRadar3d(false)} watch={watch} />
          </div>
          {view === "asteroids" && !radar3d && (
          <svg viewBox="-24 -24 448 448" role="img" aria-label={t("radarAria")}>
            {/* 2D é gráfico centrado na Terra (distância de passagem):
                sem planetas orbitando a Terra — isso seria errado. */}
            {RADAR_RINGS.map((lunar) => {
              const radius = radarRadius(lunar);
              return (
                <g key={lunar}>
                  <circle className="svg-orbit" cx="200" cy="200" r={radius} />
                  <text className="svg-label" x="206" y={200 - radius + 16} fontSize="12.5">
                    {lunar}× {t("moon")}
                  </text>
                </g>
              );
            })}
            {[5, 10].map((lunar) => (
              <g key={`inner-${lunar}`}>
                <circle className="svg-orbit" cx="200" cy="200" r={radarRadius(lunar)} opacity="0.7" />
                <text className="svg-label" x="205" y={200 - radarRadius(lunar) + 13} fontSize="11">{lunar}×</text>
              </g>
            ))}
            {Array.from({ length: 8 }, (_, i) => {
              const date = new Date(now + i * 86400000);
              const angle = (i / 7) * Math.PI * 2 - Math.PI / 2;
              const x = 200 + Math.cos(angle) * 198;
              const y = 200 + Math.sin(angle) * 198;
              const label = new Intl.DateTimeFormat(lang === "en" ? "en-US" : "pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" }).format(date);
              return <text className="svg-label" key={i} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="11.5">{label}</text>;
            })}
            <circle cx="200" cy="200" r="20" fill="rgba(56,189,248,.16)" />
            <circle cx="200" cy="200" r="12" fill="#38bdf8" />
            <text className="svg-label" x="200" y="232" textAnchor="middle" fontSize="12.5">{t("earth")}</text>
            {[...radarPoints].sort((a, b) => b.item.distanceKm - a.item.distanceKm).map(({ item, x: cx, y: cy }) => {
              const isSelected = selected?.id === item.id;
              const isClosest = closestFiltered?.id === item.id;
              return (
                <g key={item.id}>
                  {isClosest && <line x1="200" y1="200" x2={cx} y2={cy} stroke="#6ee7ff" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.8" />}
                  {isSelected && <circle cx={cx} cy={cy} r="15" fill="none" stroke="#6ee7ff" strokeWidth="2" />}
                  {item.hazardous ? (
                    <polygon points={`${cx},${cy - 8} ${cx + 8},${cy} ${cx},${cy + 8} ${cx - 8},${cy}`} fill="#ff7a90" stroke="rgba(4,6,18,.85)" strokeWidth="1.5" />
                  ) : (
                    <circle cx={cx} cy={cy} r="5.5" fill="#6ee7ff" stroke="rgba(4,6,18,.85)" strokeWidth="1.5" />
                  )}
                  <circle
                    className="point-hit"
                    cx={cx} cy={cy} r="26" fill="transparent"
                    role="button" tabIndex={0}
                    aria-label={`${item.name}, ${lunarLabel(item)}, ${formatDateTime(item.approachAt, lang)}`}
                    onClick={() => setSelected(item)}
                    onMouseEnter={() => setHovered(item)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(item)}
                    onBlur={() => setHovered(null)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(item); } }}
                  >
                    <title>{`${item.name} · ${lunarLabel(item)}`}</title>
                  </circle>
                </g>
              );
            })}
          </svg>
          )}
          </div>
          {planet && (
            <div className="planet-detail" id="planeta-detalhe" aria-live="polite">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
                <strong>{planetName(planet, lang)}</strong>
                <Button aria-label={t("close")} onClick={() => setPlanet(null)}>✕</Button>
              </div>
              <span>{t("distanceSun")}: {fmt(planet.au, 3)} {t("auUnit")} · {fmt(distanceMillionKm(planet))} {t("millionKm")}</span>
              <span>{t("diameterLabel")}: {fmtInt(planet.diameterKm)} km · {fmt(diameterVsEarth(planet), 2)}{t("timesEarth")}</span>
              <span>{t("fullOrbit")}: {fmtInt(planet.periodDays)} {t("days")} ({fmt(planet.periodDays / 365.25, 2)} {t("years")})</span>
              <BodyImage kind="planet" nameEn={planet.nameEn} displayName={planetName(planet, lang)} color={planet.color} />
            </div>
          )}
          {view === "planets" ? (
          <div className="legend">
            <span>{t("auLegend")}</span>
            <span>{t("positionsToday")}</span>
          </div>
          ) : (
          <div className="legend">
            <span><i style={{ background: "#38bdf8" }} />{t("legendSafe")}</span>
            <span><i className="diamond" style={{ background: "#f43f5e" }} />{t("legendHazard")}</span>
            {!radar3d && <span>{t("angleDay")}</span>}
          </div>
          )}
        </RadarWrap>

        <NextPanel>
          <p className="panel-kicker">{t("firstPassage")}</p>
          <h2 className="next-name">{next ? next.name : t("noPassage")}</h2>
          <p className="next-when">
            {next
              ? `${formatDateTime(next.approachAt, lang)} (${t("saoPaulo")}) · ${fmt(next.distanceKm / LUNAR_DISTANCE_KM)} ${t("lunarDistances")}`
              : t("updateHint")}
          </p>
          <LiveCountdown target={next} />
          <span className="countdown-label">{t("countdown")}</span>
          <Stats>
            <div><strong>{upcoming.length}</strong><span>{t("approaches")}</span></div>
            <div><strong>{upcoming.filter((item) => item.hazardous).length}</strong><span>{t("hazardousCount")}</span></div>
            <div>
              <strong>{closest ? `${fmt(closest.distanceKm / LUNAR_DISTANCE_KM)}×` : "—"}</strong>
              <span>{t("closestLunar")}</span>
            </div>
          </Stats>
          {next && (
            <dl className="next-facts">
              <div><dt>{t("estimatedDiameterCap")}</dt><dd>{fmtInt(next.diameterMinKm * 1000)}–{fmtInt(next.diameterMaxKm * 1000)} m</dd></div>
              <div><dt>{t("velocity")}</dt><dd>{fmtInt(next.velocityKmh)} km/h</dd></div>
              {closest && <div><dt>{t("closestWeek")}</dt><dd>{closest.name} · {lunarLabel(closest)}</dd></div>}
            </dl>
          )}
          <div className="day-chart">
            <h3>{t("perDay")}</h3>
            <DayChart
              aria-label={t("perDay")}
              style={{ gridTemplateColumns: `repeat(${Math.max(days.length, 1)}, minmax(0, 1fr))` }}
            >
              {days.map(([key, count]) => (
                <button type="button" key={key} className={day === key ? "active" : ""} aria-pressed={day === key}
                  aria-label={`${t("filterDay")} ${key.slice(8)}/${key.slice(5, 7)}, ${count} ${t("approachesWord")}`}
                  onClick={() => setDay(day === key ? "" : key)}>
                  <i style={{ height: `${14 + (count / maxDayCount) * 86}px` }} />
                  <strong>{count}</strong><br />{key.slice(8)}/{key.slice(5, 7)}
                </button>
              ))}
            </DayChart>
          </div>
        </NextPanel>
      </HeroGrid>

      {selectedVisible && (
        <SelectionSheet role="dialog" aria-label={`${t("selected")}: ${selectedVisible.name}`}>
          <div>
            <strong>{selectedVisible.name}</strong>
            <span>{formatDateTime(selectedVisible.approachAt, lang)} · {lunarLabel(selectedVisible)}{selectedVisible.hazardous ? ` · ${t("hazardShort")}` : ""}</span>
          </div>
          <Button onClick={() => document.getElementById("detalhes")?.scrollIntoView({ behavior: "smooth", block: "start" })}>{t("details")}</Button>
          <Button aria-label={t("closeSelection")} onClick={() => setSelected(null)}>✕</Button>
        </SelectionSheet>
      )}

      {visibleNextFive.length > 0 && (
        <NextFive aria-label={nextTitle}>
          <h2>{nextTitle}</h2>
          <p className="next-five-hint">{t("nextFiveHint")}</p>
          <div className="next-five-strip">
            {visibleNextFive.map((item) => (
              <article
                key={item.id}
                className={`next-five-item${selected?.id === item.id ? " selected" : ""}`}
              >
                <strong>{item.name}</strong>
                <span className="when">{formatDateTime(item.approachAt, lang)} · {t("saoPaulo")}</span>
                <span className="lunar">
                  {lunarLabel(item)} · {fmtInt(item.distanceKm)} km
                </span>
                <Button
                  onClick={() => watchApproach(item)}
                  aria-label={`${t("watch")}: ${item.name}`}
                >
                  {t("watch")}
                </Button>
              </article>
            ))}
          </div>
        </NextFive>
      )}

      <Controls>
        <label>
          {t("search")}
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ex.: 2026" />
        </label>
        <label>
          {t("sort")}
          <select value={sort} onChange={(event) => setSort(event.target.value as ApproachSort)}>
            <option value="date">{t("date")}</option>
            <option value="distance">{t("nearest")}</option>
            <option value="size">{t("biggest")}</option>
            <option value="velocity">{t("fastest")}</option>
          </select>
        </label>
        <label>
          {t("maxDistance")}
          <select value={maxLunar} onChange={(event) => setMaxLunar(Number(event.target.value))}>
            <option value={0}>{t("allDistances")}</option>
            {[5, 20, 50, 100].map((n) => (
              <option key={n} value={n}>{t("withinMoon").replace("{n}", String(n))}</option>
            ))}
          </select>
        </label>
        <Button active={hazardOnly} aria-pressed={hazardOnly} onClick={() => setHazardOnly(!hazardOnly)}>{t("hazardOnly")}</Button>
        <Button active={favoritesOnly} aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly(!favoritesOnly)}>
          ★ {t("favorites")} ({favoritesThisWeek})
        </Button>
        {hasActiveFilters && <Button onClick={clearFilters}>{t("clearFilters")}</Button>}
        <p className="filter-summary" role="status">
          {filtered.length} / {upcoming.length} {t(filtered.length === 1 ? "shownOfOne" : "shownOf")}
          {activeFilterCount > 0 ? ` · ${activeFilterCount} ${t(activeFilterCount === 1 ? "activeFilter" : "activeFilters")}` : ""}
        </p>
        <div className="chips-row">
          <Chips aria-label={t("filterByDay")}>
            <Button active={!day} aria-pressed={!day} onClick={() => setDay("")}>{t("allDays")}</Button>
            {days.map(([key, count]) => (
              <Button key={key} active={day === key} aria-pressed={day === key} onClick={() => setDay(key)}>
                {key.slice(8)}/{key.slice(5, 7)} · {count}
              </Button>
            ))}
          </Chips>
          <div className="chips-actions">
            <Button onClick={exportCsv} disabled={!filtered.length}>{t("exportCsv")}</Button>
            <Button onClick={reload}>{t("refresh")}</Button>
          </div>
        </div>
      </Controls>

      {selectedVisible && (
        <Detail id="detalhes" aria-live="polite">
          <CardTop>
            <div>
              <p className="panel-kicker">{t("detailKicker")}</p>
              <h2>{selectedVisible.name}</h2>
            </div>
            <Button onClick={() => setSelected(null)}>{t("close")}</Button>
          </CardTop>
          <dl className="detail-grid">
            <div><dt>{t("passage")}</dt><dd>{formatDateTime(selectedVisible.approachAt, lang)}<br />{t("saoPaulo")}</dd></div>
            <div><dt>{t("distance")}</dt><dd>{lunarLabel(selectedVisible)}<br /><small>{fmtInt(selectedVisible.distanceKm)} km</small></dd></div>
            <div><dt>{t("estimatedSize")}</dt><dd>{fmtInt(selectedVisible.diameterMinKm * 1000)}–{fmtInt(selectedVisible.diameterMaxKm * 1000)} m<br /><small>{sizeComparison(selectedVisible.diameterMaxKm, lang)}</small></dd></div>
            <div><dt>{t("velocity")}</dt><dd>{fmtInt(selectedVisible.velocityKmh)} km/h<br /><small>{velocityComparison(selectedVisible.velocityKmh, lang)}</small></dd></div>
            {!orbital && <div><dt>{t("orbit")}</dt><dd>{t("loading")}</dd></div>}
            {orbital?.orbitClass && <div><dt>{t("orbitClass")}</dt><dd>{orbital.orbitClass}</dd></div>}
            {orbital?.periodDays && <div><dt>{t("orbitalPeriod")}</dt><dd>{fmtInt(Number(orbital.periodDays))} {t("days")}</dd></div>}
            {(orbital?.perihelionAu || orbital?.aphelionAu) && <div><dt>{t("perihelionAphelion")}</dt><dd>{auLabel(orbital.perihelionAu)} · {auLabel(orbital.aphelionAu)} {t("auUnit")}</dd></div>}
            {orbital?.observations != null && <div><dt>{t("observations")}</dt><dd>{orbital.observations}</dd></div>}
            {orbital && !orbital.orbitClass && !orbital.periodDays && <div><dt>{t("orbit")}</dt><dd>{t("notCatalogued")}</dd></div>}
          </dl>
          <BodyImage kind="asteroid" nameEn={selectedVisible.name} displayName={selectedVisible.name} />
          <p>{t("watchNote")}</p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.75rem" }}>
            <Button onClick={() => watchApproach(selectedVisible)} aria-label={`${t("watch")}: ${selectedVisible.name}`}>
              {t("watch")}
            </Button>
            <a href={selectedVisible.jplUrl} target="_blank" rel="noreferrer">{t("fullOrbitJpl")}</a>
          </div>
        </Detail>
      )}

      <ResultsHead>
        <h2>{t("weekApproaches")}</h2>
        <div style={{ display: "flex", gap: 6 }}>
          <Button onClick={() => setMinimized(filtered.map((i) => i.id))}>{t("minimizeAll")}</Button>
          <Button onClick={() => setMinimized([])}>{t("expandAll")}</Button>
        </div>
        <p>{filtered.length} / {upcoming.length} {t(filtered.length === 1 ? "shownOfOne" : "shownOf")}</p>
      </ResultsHead>
      {!filtered.length ? (
        <Message>
          <div className="orbit" aria-hidden="true" />
          <h2>{t("emptyTitle")}</h2>
          <p>{t("emptySub")}</p>
          <Button onClick={clearFilters}>{t("clearFilters")}</Button>
        </Message>
      ) : (
        <Cards>
          {filtered.map((item) => (
            <Card key={item.id} danger={item.hazardous} selected={selected?.id === item.id} minimized={minimized.includes(item.id)}>
              <CardTop>
                <Badge danger={item.hazardous}>{item.hazardous ? t("hazardous") : t("noAlert")}</Badge>
                <button type="button" aria-expanded={!minimized.includes(item.id)}
                  aria-label={`${minimized.includes(item.id) ? t("expand") : t("minimize")}: ${item.name}`}
                  onClick={() => setMinimized((cur) => cur.includes(item.id) ? cur.filter((id) => id !== item.id) : [...cur, item.id])}
                  style={{ border: "1px solid var(--border)", background: "transparent", color: "var(--text-body)", borderRadius: 999, width: 44, height: 44, cursor: "pointer", fontWeight: 800 }}>
                  {minimized.includes(item.id) ? "+" : "−"}
                </button>
                <FavoriteButton
                  aria-label={`${favorites.includes(item.id) ? t("unfavorite") : t("favorite")} ${item.name}`}
                  aria-pressed={favorites.includes(item.id)}
                  active={favorites.includes(item.id)}
                  onClick={() => toggleFavorite(item.id)}
                >
                  {favorites.includes(item.id) ? "★" : "☆"}
                </FavoriteButton>
              </CardTop>
              <h3>{item.name}</h3>
              {!minimized.includes(item.id) && (<>
              <p className="when">{formatDateTime(item.approachAt, lang)} · {t("saoPaulo")}</p>
              <div className="distance">
                <strong>{fmt(item.distanceKm / LUNAR_DISTANCE_KM)}×</strong>
                <span>{t("lunarDistance")}</span>
              </div>
              <div className="meter" aria-hidden="true">
                <i style={{ left: `${distanceMeterPercent(item.distanceKm / LUNAR_DISTANCE_KM)}%` }} />
              </div>
              <div className="meter-scale" aria-hidden="true">
                <span>1× {t("moon")} · {t("near")}</span>
                <span>{t("logScale")}</span>
                <span>200× · {t("far")}</span>
              </div>
              <dl className="metrics">
                <div>
                  <dt>{t("diameter")}</dt>
                  <dd>
                    {fmtInt(item.diameterMinKm * 1000)}–{fmtInt(item.diameterMaxKm * 1000)} m
                    <small>{sizeComparison(item.diameterMaxKm, lang)}</small>
                  </dd>
                </div>
                <div>
                  <dt>{t("velocity")}</dt>
                  <dd>
                    {fmtInt(item.velocityKmh)} km/h
                    <small>{velocityComparison(item.velocityKmh, lang)}</small>
                  </dd>
                </div>
              </dl>
              <Button className="card-action" onClick={() => selectAndShow(item)}>{t("details")}</Button>
              </>)}
            </Card>
          ))}
        </Cards>
      )}
      <Footer>{t("footer")}</Footer>
    </Container>
  );
}
