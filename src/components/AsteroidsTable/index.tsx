import { useContext, useEffect, useMemo, useState } from "react";
import { AsteroidContext } from "../../AsteroidContext";
import {
  Approach,
  LUNAR_DISTANCE_KM,
  dayKey,
  formatDateTime,
  sizeComparison,
  toCsv,
  velocityComparison,
} from "../../domain/asteroids";
import { fetchOrbitalDetail, OrbitalDetail } from "../../services/api";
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
  HeroGrid,
  Message,
  Panel,
  RadarWrap,
  Stats,
} from "./styles";

const FAVORITES_KEY = "near-earth-asteroids:favorites";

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
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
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

  const days = useMemo(() => {
    const grouped = new Map<string, number>();
    items.forEach((item) => {
      const key = dayKey(item.approachAt);
      grouped.set(key, (grouped.get(key) || 0) + 1);
    });
    return Array.from(grouped.entries()).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const result = items.filter(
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
  }, [items, search, day, hazardOnly, favoritesOnly, favorites, sort]);

  const next = items.find((item) => item.approachAt.getTime() > now);
  const closest = [...items].sort((a, b) => a.distanceKm - b.distanceKm)[0];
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

  if (loading) return <Message><p>Buscando aproximações na NASA…</p></Message>;
  if (error)
    return (
      <Message>
        <p>{error}</p>
        <Button onClick={reload}>Tentar novamente</Button>
      </Message>
    );

  return (
    <Container>
      <HeroGrid>
        <RadarWrap aria-label="Radar semanal de aproximações">
          <h2>Radar da semana</h2>
          <p>Terra no centro · anel interno = distância da Lua · toque em um ponto</p>
          <svg viewBox="0 0 400 400" role="img">
            {[55, 105, 155, 190].map((radius) => (
              <circle key={radius} cx="200" cy="200" r={radius} fill="none" stroke="rgba(148,184,255,.25)" />
            ))}
            <circle cx="200" cy="200" r="18" fill="#38bdf8" />
            <text x="200" y="205" textAnchor="middle" fill="#04101f" fontWeight="700">Terra</text>
            {filtered.map((item, index) => {
              const lunar = item.distanceKm / LUNAR_DISTANCE_KM;
              const radius = Math.min(190, 28 + Math.sqrt(lunar) * 34);
              const angle = (index / Math.max(1, filtered.length)) * Math.PI * 2;
              return (
                <circle
                  className="point"
                  key={item.id}
                  cx={200 + Math.cos(angle) * radius}
                  cy={200 + Math.sin(angle) * radius}
                  r={item.hazardous ? 7 : 5}
                  fill={item.hazardous ? "#ff6b81" : "#6ee7ff"}
                  onClick={() => setSelected(item)}
                >
                  <title>{item.name}</title>
                </circle>
              );
            })}
          </svg>
        </RadarWrap>

        <Panel>
          <h2>Próxima passagem</h2>
          <p>{next ? `${next.name} · ${formatDateTime(next.approachAt)}` : "Sem passagem futura no período."}</p>
          <strong style={{ fontSize: "2rem" }}>{countdown(next, now)}</strong>
          <Stats>
            <div><strong>{items.length}</strong><span>aproximações</span></div>
            <div><strong>{items.filter((item) => item.hazardous).length}</strong><span>potencialmente perigosos</span></div>
            <div>
              <strong>{closest ? `${(closest.distanceKm / LUNAR_DISTANCE_KM).toFixed(1).replace(".", ",")}×` : "—"}</strong>
              <span>distância lunar da mais próxima</span>
            </div>
          </Stats>
          <DayChart aria-label="Aproximações por dia">
            {days.map(([key, count]) => (
              <div key={key}>
                <i style={{ height: `${12 + (count / maxDayCount) * 72}px` }} />
                {count}<br />{key.slice(8)}/{key.slice(5, 7)}
              </div>
            ))}
          </DayChart>
        </Panel>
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
        <Chips style={{ gridColumn: "1 / -1" }}>
          <Button active={!day} onClick={() => setDay("")}>Todos os dias</Button>
          {days.map(([key, count]) => (
            <Button key={key} active={day === key} onClick={() => setDay(key)}>
              {key.slice(8)}/{key.slice(5, 7)} · {count}
            </Button>
          ))}
          <Button onClick={exportCsv} disabled={!filtered.length}>Exportar CSV</Button>
          <Button onClick={reload}>Atualizar</Button>
        </Chips>
      </Controls>

      {selected && (
        <Detail>
          <CardTop>
            <h2>{selected.name}</h2>
            <Button onClick={() => setSelected(null)}>Fechar</Button>
          </CardTop>
          <p>
            {formatDateTime(selected.approachAt)} (São Paulo) · {(selected.distanceKm / LUNAR_DISTANCE_KM).toFixed(2).replace(".", ",")} distâncias lunares ·{" "}
            {sizeComparison(selected.diameterMaxKm)} · {velocityComparison(selected.velocityKmh)}.
          </p>
          <p>
            {orbital
              ? `Órbita ${orbital.orbitClass || "não informada"} · período ${orbital.periodDays ? `${Number(orbital.periodDays).toFixed(0)} dias` : "—"} · periélio ${orbital.perihelionAu || "—"} UA · afélio ${orbital.aphelionAu || "—"} UA · observações ${orbital.observations ?? "—"}.`
              : "Carregando detalhes orbitais da NASA/JPL…"}
          </p>
          <a href={selected.jplUrl} target="_blank" rel="noreferrer">Ver órbita no NASA/JPL ↗</a>
        </Detail>
      )}

      <p>{filtered.length} de {items.length} aproximações</p>
      {!filtered.length ? (
        <Message><p>Nenhum asteroide com esses filtros.</p><Button onClick={clearFilters}>Limpar filtros</Button></Message>
      ) : (
        <Cards>
          {filtered.map((item) => (
            <Card key={item.id} danger={item.hazardous}>
              <CardTop>
                <Badge danger={item.hazardous}>{item.hazardous ? "Potencialmente perigoso" : "Sem alerta"}</Badge>
                <Button
                  aria-label={`Favoritar ${item.name}`}
                  active={favorites.includes(item.id)}
                  onClick={() => toggleFavorite(item.id)}
                >
                  {favorites.includes(item.id) ? "★" : "☆"}
                </Button>
              </CardTop>
              <h3>{item.name}</h3>
              <p>{formatDateTime(item.approachAt)} · São Paulo</p>
              <p>{(item.distanceKm / LUNAR_DISTANCE_KM).toFixed(2).replace(".", ",")} distâncias lunares</p>
              <p>Ø {(item.diameterMinKm * 1000).toFixed(0)}–{(item.diameterMaxKm * 1000).toFixed(0)} m · {sizeComparison(item.diameterMaxKm)}</p>
              <p>{Math.round(item.velocityKmh).toLocaleString("pt-BR")} km/h · {velocityComparison(item.velocityKmh)}</p>
              <Button onClick={() => setSelected(item)} style={{ marginTop: "0.8rem" }}>Detalhes orbitais</Button>
            </Card>
          ))}
        </Cards>
      )}
    </Container>
  );
}
