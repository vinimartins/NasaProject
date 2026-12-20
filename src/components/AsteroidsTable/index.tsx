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
  radarRadius,
  sizeComparison,
  toCsv,
  upcomingApproaches,
  velocityComparison,
} from "../../domain/asteroids";
import { fetchOrbitalDetail, OrbitalDetail } from "../../services/api";
import { Radar3D } from "../Radar3D";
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
  RadarWrap,
  Stats,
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
  const { items, loading, error, reload } = useContext(AsteroidContext);
  const [search, setSearch] = useState("");
  const [day, setDay] = useState("");
  const [hazardOnly, setHazardOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState("date");
  const [selected, setSelected] = useState<Approach | null>(null);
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

  const next = upcoming[0];
  const closest = [...upcoming].sort((a, b) => a.distanceKm - b.distanceKm)[0];
  const radarPoints = useMemo(() => layoutRadar(filtered, now), [filtered, now]);
  const maxDayCount = Math.max(1, ...days.map(([, count]) => count));

  function clearFilters() {
    setSearch("");
    setDay("");
    setHazardOnly(false);
    setFavoritesOnly(false);
    setSort("date");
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
        <RadarWrap aria-label="Radar semanal de aproximações">
          <p className="panel-kicker">Radar da semana</p>
          <h2>Quem passa perto da Terra</h2>
          <p className="panel-sub">
            Cada ponto é uma aproximação futura dos próximos 7 dias. Quanto
            mais perto do centro, menor a distância (escala logarítmica, anéis
            em distâncias lunares). {radar3d ? "Arraste para girar, role para zoom e clique num ponto." : "Toque em um ponto para ver os detalhes."}
          </p>
          <div role="group" aria-label="Modo do radar" style={{ display: "flex", gap: ".5rem", margin: ".4rem 0" }}>
            <Button active={radar3d} onClick={() => setRadar3d(true)}>Radar 3D</Button>
            <Button active={!radar3d} onClick={() => setRadar3d(false)}>Radar 2D</Button>
          </div>
          {radar3d ? (
            <Radar3D points={radarPoints} selectedId={selected?.id} onSelect={setSelected} onFallback={() => setRadar3d(false)} />
          ) : (
          <svg viewBox="0 0 400 400" role="img">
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
            <circle cx="200" cy="200" r="30" fill="rgba(56,189,248,.16)" />
            <circle cx="200" cy="200" r="19" fill="#38bdf8" />
            <text x="200" y="205" textAnchor="middle" fill="#04101f" fontSize="12" fontWeight="800">Terra</text>
            {radarPoints.map(({ item, x: cx, y: cy }) => {
              const lunar = item.distanceKm / LUNAR_DISTANCE_KM;
              const isSelected = selected?.id === item.id;
              return (
                <g key={item.id}>
                  {isSelected && (
                    <circle cx={cx} cy={cy} r="15" fill="none" stroke="#6ee7ff" strokeWidth="2" />
                  )}
                  <circle
                    className="point"
                    cx={cx}
                    cy={cy}
                    r={item.hazardous ? 7.5 : 5.5}
                    fill={item.hazardous ? "#ff7a90" : "#6ee7ff"}
                    stroke="rgba(4,6,18,.85)"
                    strokeWidth="1.5"
                    onClick={() => setSelected(item)}
                  >
                    <title>{`${item.name} · ${lunar.toFixed(1).replace(".", ",")} distâncias lunares`}</title>
                  </circle>
                </g>
              );
            })}
          </svg>
          )}
          <div className="legend">
            <span><i style={{ background: "#6ee7ff" }} />Sem alerta</span>
            <span><i style={{ background: "#ff7a90" }} />Potencialmente perigoso</span>
            <span>Ângulo = dia da passagem</span>
          </div>
        </RadarWrap>

        <NextPanel>
          <p className="panel-kicker">Próxima passagem</p>
          <h2 className="next-name">{next ? next.name : "Sem passagem futura no período"}</h2>
          <p className="next-when">
            {next
              ? `${formatDateTime(next.approachAt)} (São Paulo) · ${(next.distanceKm / LUNAR_DISTANCE_KM).toFixed(1).replace(".", ",")} distâncias lunares`
              : "Atualize para consultar um novo período na NASA."}
          </p>
          <LiveCountdown target={next} />
          <span className="countdown-label">contagem regressiva ao vivo</span>
          <Stats>
            <div><strong>{upcoming.length}</strong><span>aproximações</span></div>
            <div><strong>{upcoming.filter((item) => item.hazardous).length}</strong><span>potencialmente perigosos</span></div>
            <div>
              <strong>{closest ? `${(closest.distanceKm / LUNAR_DISTANCE_KM).toFixed(1).replace(".", ",")}×` : "—"}</strong>
              <span>distância lunar da mais próxima</span>
            </div>
          </Stats>
          {next && (
            <dl className="next-facts">
              <div><dt>Diâmetro estimado</dt><dd>{(next.diameterMinKm * 1000).toFixed(0)}–{(next.diameterMaxKm * 1000).toFixed(0)} m</dd></div>
              <div><dt>Velocidade</dt><dd>{Math.round(next.velocityKmh).toLocaleString("pt-BR")} km/h</dd></div>
              {closest && <div><dt>Mais próxima da semana</dt><dd>{closest.name} · {(closest.distanceKm / LUNAR_DISTANCE_KM).toFixed(1).replace(".", ",")}× Lua</dd></div>}
            </dl>
          )}
          <div className="day-chart">
            <h3>Aproximações por dia</h3>
            <DayChart
              aria-label="Aproximações por dia"
              style={{ gridTemplateColumns: `repeat(${Math.max(days.length, 1)}, minmax(0, 1fr))` }}
            >
              {days.map(([key, count]) => (
                <div key={key}>
                  <i style={{ height: `${14 + (count / maxDayCount) * 86}px` }} />
                  <strong>{count}</strong><br />{key.slice(8)}/{key.slice(5, 7)}
                </div>
              ))}
            </DayChart>
          </div>
        </NextPanel>
      </HeroGrid>

      <Controls>
        <label>
          Buscar por nome
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ex.: 2026" />
        </label>
        <label>
          Ordenar
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="date">Data</option>
            <option value="distance">Mais próximo</option>
            <option value="size">Maior tamanho</option>
          </select>
        </label>
        <Button active={hazardOnly} onClick={() => setHazardOnly(!hazardOnly)}>Só perigosos</Button>
        <Button active={favoritesOnly} onClick={() => setFavoritesOnly(!favoritesOnly)}>
          ★ Favoritos ({favorites.length})
        </Button>
        <Button onClick={clearFilters}>Limpar filtros</Button>
        <div className="chips-row">
          <Chips aria-label="Filtrar por dia">
            <Button active={!day} onClick={() => setDay("")}>Todos os dias</Button>
            {days.map(([key, count]) => (
              <Button key={key} active={day === key} onClick={() => setDay(key)}>
                {key.slice(8)}/{key.slice(5, 7)} · {count}
              </Button>
            ))}
          </Chips>
          <div className="chips-actions">
            <Button onClick={exportCsv} disabled={!filtered.length}>Exportar CSV</Button>
            <Button onClick={reload}>Atualizar</Button>
          </div>
        </div>
      </Controls>

      {selected && (
        <Detail aria-live="polite">
          <CardTop>
            <div>
              <p className="panel-kicker">Detalhes da aproximação</p>
              <h2>{selected.name}</h2>
            </div>
            <Button onClick={() => setSelected(null)}>Fechar</Button>
          </CardTop>
          <dl className="detail-grid">
            <div><dt>Passagem</dt><dd>{formatDateTime(selected.approachAt)}<br />São Paulo</dd></div>
            <div><dt>Distância</dt><dd>{(selected.distanceKm / LUNAR_DISTANCE_KM).toFixed(2).replace(".", ",")}× a Lua</dd></div>
            <div><dt>Tamanho estimado</dt><dd>{sizeComparison(selected.diameterMaxKm)}</dd></div>
            <div><dt>Velocidade</dt><dd>{velocityComparison(selected.velocityKmh)}</dd></div>
            <div><dt>Classe orbital</dt><dd>{orbital ? orbital.orbitClass || "Não informada" : "Carregando…"}</dd></div>
            <div><dt>Período orbital</dt><dd>{orbital?.periodDays ? `${Number(orbital.periodDays).toFixed(0)} dias` : "—"}</dd></div>
            <div><dt>Periélio · Afélio</dt><dd>{orbital ? `${orbital.perihelionAu || "—"} · ${orbital.aphelionAu || "—"} UA` : "Carregando…"}</dd></div>
            <div><dt>Observações</dt><dd>{orbital?.observations ?? "—"}</dd></div>
          </dl>
          <a href={selected.jplUrl} target="_blank" rel="noreferrer">Ver órbita completa no NASA/JPL ↗</a>
        </Detail>
      )}

      <ResultsHead>
        <h2>Aproximações da semana</h2>
        <p>{filtered.length} de {upcoming.length} exibidas · horários de São Paulo</p>
      </ResultsHead>
      {!filtered.length ? (
        <Message>
          <div className="orbit" aria-hidden="true" />
          <h2>Nenhum asteroide com esses filtros</h2>
          <p>Limpe a busca ou escolha outro dia para voltar ao radar completo.</p>
          <Button onClick={clearFilters}>Limpar filtros</Button>
        </Message>
      ) : (
        <Cards>
          {filtered.map((item) => (
            <Card key={item.id} danger={item.hazardous} selected={selected?.id === item.id}>
              <CardTop>
                <Badge danger={item.hazardous}>{item.hazardous ? "● Potencialmente perigoso" : "● Sem alerta"}</Badge>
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
              <p className="when">{formatDateTime(item.approachAt)} · São Paulo</p>
              <div className="distance">
                <strong>{(item.distanceKm / LUNAR_DISTANCE_KM).toFixed(1).replace(".", ",")}×</strong>
                <span>a distância da Lua</span>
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
                  <dt>Diâmetro</dt>
                  <dd>
                    {(item.diameterMinKm * 1000).toFixed(0)}–{(item.diameterMaxKm * 1000).toFixed(0)} m
                    <small>{sizeComparison(item.diameterMaxKm)}</small>
                  </dd>
                </div>
                <div>
                  <dt>Velocidade</dt>
                  <dd>
                    {Math.round(item.velocityKmh).toLocaleString("pt-BR")} km/h
                    <small>{velocityComparison(item.velocityKmh)}</small>
                  </dd>
                </div>
              </dl>
              <Button className="card-action" onClick={() => setSelected(item)}>Detalhes orbitais</Button>
            </Card>
          ))}
        </Cards>
      )}
      <Footer>
        Fonte: NASA NeoWs e NASA/JPL Small-Body Database. “Potencialmente
        perigoso” é a classificação orbital da NASA — não significa risco de
        impacto nesta passagem. Projeto de Vinícius Manara Martins.
      </Footer>
    </Container>
  );
}
