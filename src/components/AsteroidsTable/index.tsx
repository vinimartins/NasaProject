import { useContext, useEffect, useMemo, useState } from "react";
import { AsteroidContext } from "../../AsteroidContext";
import {
  Approach,
  LUNAR_DISTANCE_KM,
  RADAR_RINGS,
  dayKey,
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
  PLANETS, Planet, diameterVsEarth, distanceMillionKm,
  planetAngle, planetDrawRadius, planetOrbitRadius,
} from "../../domain/planets";
import { Radar3D, WatchRequest } from "../Radar3D";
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

/** Contagem isolada: o tick de 1s re-renderiza só este texto, não a página. */
function LiveCountdown({ target }: { target?: Approach }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <strong className="countdown">{countdown(target, now)}</strong>;
}

function countdown(target?: Approach, now = Date.now()): string {
  if (!target) return "—";
  const diff = target.approachAt.getTime() - now;
  if (diff <= 0) return "agora";
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return `${Math.floor(hours / 24)}d ${hours % 24}h ${minutes}m ${seconds}s`;
}

export function AsteroidsTable() {
  const { t } = usePrefs();
  const { items, loading, error, reload } = useContext(AsteroidContext);
  const [minimized, setMinimized] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [day, setDay] = useState("");
  const [hazardOnly, setHazardOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState("date");
  const [selected, setSelected] = useState<Approach | null>(null);
  const [watch, setWatch] = useState<WatchRequest | null>(null);
  const [hovered, setHovered] = useState<Approach | null>(null);
  const [view, setView] = useState<"asteroids" | "planets">("asteroids");
  const [planet, setPlanet] = useState<Planet | null>(null);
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
    setOrbital(null);
    if (!selected) return;
    let active = true;
    fetchOrbitalDetail(selected.id)
      .then((detail) => active && setOrbital(detail))
      .catch(() => active && setOrbital({}));
    return () => {
      active = false;
    };
  }, [selected]);

  const upcoming = useMemo(
    () => upcomingApproaches(withFeaturedApproach(items), now),
    [items, now]
  );
  const days = useMemo(() => groupByDay(upcoming), [upcoming]);

  const filtered = useMemo(() => {
    const result = upcoming.filter(
      (item) =>
        item.name.toLowerCase().includes(search.toLowerCase()) &&
        (!day || dayKey(item.approachAt) === day) &&
        (!hazardOnly || item.hazardous) &&
        (!favoritesOnly || favorites.includes(item.id))
    );
    return [...result].sort((a, b) =>
      sort === "distance"
        ? a.distanceKm - b.distanceKm
        : sort === "size"
        ? b.diameterMaxKm - a.diameterMaxKm
        : a.approachAt.getTime() - b.approachAt.getTime()
    );
  }, [upcoming, search, day, hazardOnly, favoritesOnly, favorites, sort]);

  const nextFive = useMemo(
    () => nextApproaches(withFeaturedApproach(items), now, 5),
    [items, now]
  );
  const next = upcoming[0];
  const closest = [...upcoming].sort((a, b) => a.distanceKm - b.distanceKm)[0];
  const closestFiltered = [...filtered].sort((a, b) => a.distanceKm - b.distanceKm)[0];
  const hasActiveFilters = Boolean(search || day || hazardOnly || favoritesOnly || sort !== "date");
  const lunarLabel = (item: Approach) =>
    `${(item.distanceKm / LUNAR_DISTANCE_KM).toFixed(1).replace(".", ",")}× Lua`;
  const radarPoints = useMemo(() => layoutRadar(filtered, now), [filtered, now]);
  const maxDayCount = Math.max(1, ...days.map(([, count]) => count));

  function clearFilters() {
    setSearch("");
    setDay("");
    setHazardOnly(false);
    setFavoritesOnly(false);
    setSort("date");
  }
  /** Assistir: garante o objeto visível no radar 3D e anima o tempo da passagem. */
  function watchApproach(item: Approach) {
    clearFilters();
    setView("asteroids");
    setRadar3d(true);
    setSelected(item);
    setWatch({ item, nonce: Date.now() });
    document.getElementById("radar")?.scrollIntoView?.({ behavior: "smooth", block: "start" });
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
        <h2>Buscando aproximações na NASA…</h2>
        <p>Consultando o NeoWs para montar o radar dos próximos 7 dias.</p>
      </Message>
    );
  if (error)
    return (
      <Message role="alert">
        <div className="orbit" aria-hidden="true" />
        <h2>Não foi possível carregar agora</h2>
        <p>{error}</p>
        <Button onClick={reload}>Tentar novamente</Button>
      </Message>
    );

  return (
    <Container>
      <HeroGrid>
        <RadarWrap id="radar" aria-label="Radar semanal de aproximações">
          <p className="panel-kicker">{view === "planets" ? "Sistema solar em escala" : "Radar da semana"}</p>
          <h2>{view === "planets" ? t("planetsTitle") : t("whoPasses")}</h2>
          <p className="panel-sub">
            {view === "planets"
              ? "Órbitas em escala logarítmica da distância real ao Sol (em escala linear os planetas internos sumiriam); cada órbita é rotulada em UA, o tamanho segue o diâmetro real e a posição é aproximada para hoje. Toque num planeta."
              : `Cada ponto é uma aproximação futura dos próximos 7 dias. Quanto mais perto do centro, menor a distância (escala logarítmica, anéis em distâncias lunares). ${radar3d ? "Arraste para girar, role para zoom e clique num ponto." : "Toque em um ponto para ver os detalhes."}`}
          </p>
          <div role="group" aria-label="O que visualizar" style={{ display: "flex", gap: ".5rem", margin: ".4rem 0", flexWrap: "wrap", justifyContent: "center" }}>
            <Button active={view === "asteroids"} onClick={() => setView("asteroids")}>{t("asteroids")}</Button>
            <Button active={view === "planets"} onClick={() => setView("planets")}>{t("planetsScale")}</Button>
          </div>
          {view === "asteroids" && (
          <div role="group" aria-label="Modo do radar" style={{ display: "flex", gap: ".5rem", margin: ".4rem 0" }}>
            <Button active={radar3d} onClick={() => setRadar3d(true)}>Radar 3D</Button>
            <Button active={!radar3d} onClick={() => setRadar3d(false)}>Radar 2D</Button>
          </div>
          )}
          {view === "asteroids" && closestFiltered && (
            <button type="button" className="closest-callout" onClick={() => setSelected(closestFiltered)}>
              {t("closest")}: <strong>{closestFiltered.name}</strong> · {lunarLabel(closestFiltered)}
            </button>
          )}
          {view === "asteroids" && !filtered.length && <p className="radar-empty" role="status">0 objetos no radar com os filtros atuais.</p>}
          <div className="radar-stage">
          {hovered && !radar3d && (
            <div className="radar-tooltip" role="status">
              <strong>{hovered.name}</strong> · {lunarLabel(hovered)} · {formatDateTime(hovered.approachAt)}
            </div>
          )}
          {view === "planets" ? (
            <svg viewBox="-24 -24 448 448" role="img" aria-label="Planetas do sistema solar em escala">
              <circle cx="200" cy="200" r="16" fill="#fbbf24" />
              <text x="200" y="232" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="800" stroke="#040612" strokeWidth="3" paintOrder="stroke">Sol</text>
              {PLANETS.map((pl) => {
                const orbitR = planetOrbitRadius(pl.au);
                const angle = planetAngle(pl, now);
                const x = 200 + Math.cos(angle) * orbitR;
                const y = 200 + Math.sin(angle) * orbitR;
                const r = planetDrawRadius(pl.diameterKm);
                const isSel = planet?.name === pl.name;
                return (
                  <g key={pl.name}>
                    <circle cx="200" cy="200" r={orbitR} fill="none" stroke={isSel ? "#6ee7ff" : "rgba(148,184,255,.3)"} strokeWidth={isSel ? 2 : 1} strokeDasharray="3 6" />
                    <text x="204" y={200 - orbitR + 12} fill="#c9d4f2" fontSize="10" fontWeight="700" stroke="#040612" strokeWidth="3" paintOrder="stroke">
                      {pl.name} · {pl.au.toFixed(pl.au < 10 ? 2 : 1).replace(".", ",")} UA
                    </text>
                    {pl.name === "Saturno" && <ellipse cx={x} cy={y} rx={r * 1.9} ry={r * 0.55} fill="none" stroke="#e6d3a3" strokeWidth="2" opacity="0.8" />}
                    <circle cx={x} cy={y} r={r} fill={pl.color} stroke="rgba(4,6,18,.85)" strokeWidth="1.5" />
                    <circle className="point-hit" cx={x} cy={y} r="26" fill="transparent" role="button" tabIndex={0}
                      aria-label={`${pl.name}, ${pl.au} UA do Sol, diâmetro ${pl.diameterKm.toLocaleString("pt-BR")} km`}
                      onClick={() => setPlanet(pl)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPlanet(pl); } }}>
                      <title>{`${pl.name} · ${pl.au} UA`}</title>
                    </circle>
                  </g>
                );
              })}
            </svg>
          ) : radar3d ? (
            <Radar3D points={radarPoints} selectedId={selected?.id} onSelect={setSelected} onFallback={() => setRadar3d(false)} watch={watch} />
          ) : (
          <svg viewBox="-24 -24 448 448" role="img" aria-label="Radar 2D de aproximações">
            {RADAR_RINGS.map((lunar) => {
              const radius = radarRadius(lunar);
              return (
                <g key={lunar}>
                  <circle cx="200" cy="200" r={radius} fill="none" stroke="rgba(148,184,255,.32)" strokeDasharray="3 6" />
                  <text x="205" y={200 - radius + 15} fill="#c9d4f2" fontSize="12" fontWeight="700" stroke="#040612" strokeWidth="3" paintOrder="stroke">
                    {lunar}× Lua
                  </text>
                </g>
              );
            })}
            {[5, 10].map((lunar) => (
              <g key={`inner-${lunar}`}>
                <circle cx="200" cy="200" r={radarRadius(lunar)} fill="none" stroke="rgba(148,184,255,.22)" strokeDasharray="2 5" />
                <text x="204" y={200 - radarRadius(lunar) + 12} fill="#aebfe8" fontSize="10" fontWeight="700" stroke="#040612" strokeWidth="3" paintOrder="stroke">{lunar}×</text>
              </g>
            ))}
            {Array.from({ length: 8 }, (_, i) => {
              const date = new Date(now + i * 86400000);
              const angle = (i / 7) * Math.PI * 2 - Math.PI / 2;
              const x = 200 + Math.cos(angle) * 198;
              const y = 200 + Math.sin(angle) * 198;
              const label = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" }).format(date);
              return <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fill="#c9d4f2" fontSize="11" fontWeight="700" stroke="#040612" strokeWidth="3" paintOrder="stroke">{label}</text>;
            })}
            <circle cx="200" cy="200" r="20" fill="rgba(56,189,248,.16)" />
            <circle cx="200" cy="200" r="12" fill="#38bdf8" />
            <text x="200" y="230" textAnchor="middle" fill="#bae6fd" fontSize="11" fontWeight="800" stroke="#040612" strokeWidth="3" paintOrder="stroke">Terra</text>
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
                    aria-label={`${item.name}, ${lunarLabel(item)}, ${formatDateTime(item.approachAt)}`}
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
          {view === "planets" && planet && (
            <div className="planet-detail" aria-live="polite">
              <strong>{planet.name}</strong>
              <span>Distância ao Sol: {planet.au.toFixed(3).replace(".", ",")} UA · {distanceMillionKm(planet).toFixed(1).replace(".", ",")} milhões de km</span>
              <span>Diâmetro: {planet.diameterKm.toLocaleString("pt-BR")} km · {diameterVsEarth(planet).toFixed(2).replace(".", ",")}× a Terra</span>
              <span>Órbita completa: {planet.periodDays.toLocaleString("pt-BR")} dias ({(planet.periodDays / 365.25).toFixed(2).replace(".", ",")} anos)</span>
            </div>
          )}
          {view === "planets" ? (
          <div className="legend">
            <span>1 UA = distância Terra–Sol (149,6 milhões de km)</span>
            <span>Posições aproximadas de hoje</span>
          </div>
          ) : (
          <div className="legend">
            <span><i style={{ background: "#6ee7ff" }} />Sem alerta</span>
            <span><i className="diamond" style={{ background: "#ff7a90" }} />Potencialmente perigoso (losango)</span>
            <span>Ângulo = dia da passagem</span>
          </div>
          )}
        </RadarWrap>

        <NextPanel>
          <p className="panel-kicker">{t("firstPassage")}</p>
          <h2 className="next-name">{next ? next.name : "Sem passagem futura no período"}</h2>
          <p className="next-when">
            {next
              ? `${formatDateTime(next.approachAt)} (São Paulo) · ${(next.distanceKm / LUNAR_DISTANCE_KM).toFixed(1).replace(".", ",")} distâncias lunares`
              : "Atualize para consultar um novo período na NASA."}
          </p>
          <LiveCountdown target={next} />
          <span className="countdown-label">{t("countdown")}</span>
          <Stats>
            <div><strong>{upcoming.length}</strong><span>{t("approaches")}</span></div>
            <div><strong>{upcoming.filter((item) => item.hazardous).length}</strong><span>{t("hazardousCount")}</span></div>
            <div>
              <strong>{closest ? `${(closest.distanceKm / LUNAR_DISTANCE_KM).toFixed(1).replace(".", ",")}×` : "—"}</strong>
              <span>distância lunar da mais próxima</span>
            </div>
          </Stats>
          {next && (
            <dl className="next-facts">
              <div><dt>Diâmetro estimado</dt><dd>{(next.diameterMinKm * 1000).toFixed(0)}–{(next.diameterMaxKm * 1000).toFixed(0)} m</dd></div>
              <div><dt>{t("velocity")}</dt><dd>{Math.round(next.velocityKmh).toLocaleString("pt-BR")} km/h</dd></div>
              {closest && <div><dt>Mais próxima da semana</dt><dd>{closest.name} · {(closest.distanceKm / LUNAR_DISTANCE_KM).toFixed(1).replace(".", ",")}× Lua</dd></div>}
            </dl>
          )}
          <div className="day-chart">
            <h3>{t("perDay")}</h3>
            <DayChart
              aria-label="Aproximações por dia"
              style={{ gridTemplateColumns: `repeat(${Math.max(days.length, 1)}, minmax(0, 1fr))` }}
            >
              {days.map(([key, count]) => (
                <button type="button" key={key} className={day === key ? "active" : ""} aria-pressed={day === key}
                  aria-label={`Filtrar dia ${key.slice(8)}/${key.slice(5, 7)}, ${count} aproximações`}
                  onClick={() => setDay(day === key ? "" : key)}>
                  <i style={{ height: `${14 + (count / maxDayCount) * 86}px` }} />
                  <strong>{count}</strong><br />{key.slice(8)}/{key.slice(5, 7)}
                </button>
              ))}
            </DayChart>
          </div>
        </NextPanel>
      </HeroGrid>

      {nextFive.length > 0 && (
        <NextFive aria-label={t("nextFive")}>
          <h2>{t("nextFive")}</h2>
          <p className="next-five-hint">{t("nextFiveHint")}</p>
          <div className="next-five-strip">
            {nextFive.map((item) => (
              <article
                key={item.id}
                className={`next-five-item${selected?.id === item.id ? " selected" : ""}`}
              >
                <strong>{item.name}</strong>
                <span className="when">{formatDateTime(item.approachAt)} · São Paulo</span>
                <span className="lunar">
                  {lunarLabel(item)} · {Math.round(item.distanceKm).toLocaleString("pt-BR")} km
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
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="date">{t("date")}</option>
            <option value="distance">{t("nearest")}</option>
            <option value="size">{t("biggest")}</option>
          </select>
        </label>
        <Button active={hazardOnly} onClick={() => setHazardOnly(!hazardOnly)}>{t("hazardOnly")}</Button>
        <Button active={favoritesOnly} onClick={() => setFavoritesOnly(!favoritesOnly)}>
          ★ {t("favorites")} ({favorites.length})
        </Button>
        {hasActiveFilters && <Button onClick={clearFilters}>{t("clearFilters")}</Button>}
        <div className="chips-row">
          <Chips aria-label="Filtrar por dia">
            <Button active={!day} onClick={() => setDay("")}>{t("allDays")}</Button>
            {days.map(([key, count]) => (
              <Button key={key} active={day === key} onClick={() => setDay(key)}>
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

      {selected && (
        <Detail id="detalhes" aria-live="polite">
          <CardTop>
            <div>
              <p className="panel-kicker">Detalhes da aproximação</p>
              <h2>{selected.name}</h2>
            </div>
            <Button onClick={() => setSelected(null)}>Fechar</Button>
          </CardTop>
          <dl className="detail-grid">
            <div><dt>Passagem</dt><dd>{formatDateTime(selected.approachAt)}<br />São Paulo</dd></div>
            <div><dt>Distância</dt><dd>{lunarLabel(selected)}<br /><small>{Math.round(selected.distanceKm).toLocaleString("pt-BR")} km</small></dd></div>
            <div><dt>Tamanho estimado</dt><dd>{(selected.diameterMinKm * 1000).toFixed(0)}–{(selected.diameterMaxKm * 1000).toFixed(0)} m<br /><small>{sizeComparison(selected.diameterMaxKm)}</small></dd></div>
            <div><dt>{t("velocity")}</dt><dd>{Math.round(selected.velocityKmh).toLocaleString("pt-BR")} km/h<br /><small>{velocityComparison(selected.velocityKmh)}</small></dd></div>
            {!orbital && <div><dt>Órbita</dt><dd>Carregando…</dd></div>}
            {orbital?.orbitClass && <div><dt>Classe orbital</dt><dd>{orbital.orbitClass}</dd></div>}
            {orbital?.periodDays && <div><dt>Período orbital</dt><dd>{Number(orbital.periodDays).toFixed(0)} dias</dd></div>}
            {(orbital?.perihelionAu || orbital?.aphelionAu) && <div><dt>Periélio · Afélio</dt><dd>{orbital.perihelionAu || "—"} · {orbital.aphelionAu || "—"} UA</dd></div>}
            {orbital?.observations != null && <div><dt>Observações</dt><dd>{orbital.observations}</dd></div>}
            {orbital && !orbital.orbitClass && !orbital.periodDays && <div><dt>Órbita</dt><dd>Ainda não catalogada</dd></div>}
          </dl>
          <p>{t("watchNote")}</p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.75rem" }}>
            <Button onClick={() => watchApproach(selected)} aria-label={`${t("watch")}: ${selected.name}`}>
              {t("watch")}
            </Button>
            <a href={selected.jplUrl} target="_blank" rel="noreferrer">Ver órbita completa no NASA/JPL ↗</a>
          </div>
        </Detail>
      )}

      <ResultsHead>
        <h2>{t("weekApproaches")}</h2>
        <div style={{ display: "flex", gap: 6 }}>
          <Button onClick={() => setMinimized(filtered.map((i) => i.id))}>{t("minimizeAll")}</Button>
          <Button onClick={() => setMinimized([])}>{t("expandAll")}</Button>
        </div>
        <p>{filtered.length} de {upcoming.length} exibidas · horários de São Paulo</p>
      </ResultsHead>
      {!filtered.length ? (
        <Message>
          <div className="orbit" aria-hidden="true" />
          <h2>Nenhum asteroide com esses filtros</h2>
          <p>Limpe a busca ou escolha outro dia para voltar ao radar completo.</p>
          <Button onClick={clearFilters}>{t("clearFilters")}</Button>
        </Message>
      ) : (
        <Cards>
          {filtered.map((item) => (
            <Card key={item.id} danger={item.hazardous} selected={selected?.id === item.id}>
              <CardTop>
                <Badge danger={item.hazardous}>{item.hazardous ? t("hazardous") : t("noAlert")}</Badge>
                <button type="button" aria-expanded={!minimized.includes(item.id)}
                  aria-label={`${minimized.includes(item.id) ? t("expand") : t("minimize")}: ${item.name}`}
                  onClick={() => setMinimized((cur) => cur.includes(item.id) ? cur.filter((id) => id !== item.id) : [...cur, item.id])}
                  style={{ border: "1px solid var(--border)", background: "transparent", color: "var(--text-body)", borderRadius: 999, width: 32, height: 32, cursor: "pointer", fontWeight: 800 }}>
                  {minimized.includes(item.id) ? "+" : "−"}
                </button>
                <FavoriteButton
                  aria-label={`${favorites.includes(item.id) ? "Desfavoritar" : "Favoritar"} ${item.name}`}
                  aria-pressed={favorites.includes(item.id)}
                  active={favorites.includes(item.id)}
                  onClick={() => toggleFavorite(item.id)}
                >
                  {favorites.includes(item.id) ? "★" : "☆"}
                </FavoriteButton>
              </CardTop>
              <h3>{item.name}</h3>
              {!minimized.includes(item.id) && (<>
              <p className="when">{formatDateTime(item.approachAt)} · São Paulo</p>
              <div className="distance">
                <strong>{(item.distanceKm / LUNAR_DISTANCE_KM).toFixed(1).replace(".", ",")}×</strong>
                <span>{t("lunarDistance")}</span>
              </div>
              <div className="meter" aria-hidden="true">
                <i style={{ left: `${distanceMeterPercent(item.distanceKm / LUNAR_DISTANCE_KM)}%` }} />
              </div>
              <div className="meter-scale" aria-hidden="true">
                <span>1× Lua · perto</span>
                <span>escala log</span>
                <span>200× · longe</span>
              </div>
              <dl className="metrics">
                <div>
                  <dt>{t("diameter")}</dt>
                  <dd>
                    {(item.diameterMinKm * 1000).toFixed(0)}–{(item.diameterMaxKm * 1000).toFixed(0)} m
                    <small>{sizeComparison(item.diameterMaxKm)}</small>
                  </dd>
                </div>
                <div>
                  <dt>{t("velocity")}</dt>
                  <dd>
                    {Math.round(item.velocityKmh).toLocaleString("pt-BR")} km/h
                    <small>{velocityComparison(item.velocityKmh)}</small>
                  </dd>
                </div>
              </dl>
              <Button className="card-action" onClick={() => setSelected(item)}>{t("details")}</Button>
              </>)}
            </Card>
          ))}
        </Cards>
      )}
      {selected && (
        <SelectionSheet role="dialog" aria-label={`Selecionado: ${selected.name}`}>
          <div>
            <strong>{selected.name}</strong>
            <span>{formatDateTime(selected.approachAt)} · {lunarLabel(selected)}{selected.hazardous ? " · potencialmente perigoso" : ""}</span>
          </div>
          <Button onClick={() => document.getElementById("detalhes")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Detalhes</Button>
          <Button aria-label="Fechar seleção" onClick={() => setSelected(null)}>✕</Button>
        </SelectionSheet>
      )}
      <Footer>
        Fonte: NASA NeoWs e NASA/JPL Small-Body Database. “Potencialmente
        perigoso” é a classificação orbital da NASA — não significa risco de
        impacto nesta passagem. Projeto de Vinícius Manara Martins.
      </Footer>
    </Container>
  );
}
