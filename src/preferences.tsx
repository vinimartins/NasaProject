import { createContext, ReactNode, useContext, useEffect, useState } from "react";

export type Lang = "pt" | "en";
export type Theme = "dark" | "light";

const STRINGS = {
  pt: {
    liveData: "Dados ao vivo · NASA NeoWs API",
    lede: "Quem passa perto da Terra nos próximos 7 dias — distância em luas, tamanho, velocidade e órbita, em horário de São Paulo.",
    interactiveRadar: "Radar semanal interativo",
    orbitalDetails: "Detalhes orbitais NASA/JPL",
    demo: "Ver demonstração do projeto",
    theme: "Tema", language: "Idioma",
    asteroids: "Asteroides", planetsScale: "Planetas em escala",
    closest: "Mais próxima", showPlanets: "Mostrar planetas", planetsHiddenHint: "Planetas ocultos (exceto Sol e Terra, referência das aproximações); as órbitas seguem o filtro próprio.", showOrbits: "Mostrar órbitas", orbitsHiddenHint: "Órbitas ocultas; os planetas seguem o filtro próprio.",
    search: "Buscar por nome", sort: "Ordenar", date: "Data",
    nearest: "Mais próximo", biggest: "Maior tamanho",
    hazardOnly: "Só perigosos", favorites: "Favoritos", maxDistance: "Distância máxima", allDistances: "Todas", withinMoon: "até {n}× Lua", fastest: "Mais rápido", activeFilters: "filtros ativos", activeFilter: "filtro ativo", loadingScene: "Carregando cena 3D…", simulateMeteor: "☄ Simular meteoro perigoso", meteorAlert: "ALERTA", meteorSimulation: "SIMULAÇÃO FICTÍCIA", meteorText: "Meteoro perigoso em direção à Terra — efeito visual de simulação. Nenhum risco real, nenhum dado da NASA envolvido.", meteorImpact: "Impacto simulado", closeSimulation: "Fechar simulação", bodyPhoto: "Foto real", photoCredit: "Crédito", photoSource: "Fonte da imagem ↗", loadingPhoto: "Buscando foto real na NASA…", illustrativeRock: "Rocha ilustrativa — este asteroide nunca foi fotografado de perto; a forma real é desconhecida.", photoUnavailable: "Foto real indisponível agora; mostrando representação ilustrativa.", clickBodyHint: "Clique num planeta ou asteroide para ver imagem realista.", enlargePhoto: "Ampliar foto", enlargeImage: "Ampliar imagem", enlarge: "Ampliar", fitPhoto: "Ajustar", closePhoto: "Fechar foto",
    clearFilters: "Limpar filtros", allDays: "Todos os dias",
    exportCsv: "Exportar CSV", refresh: "Atualizar",
    weekApproaches: "Aproximações da semana",
    minimizeAll: "Minimizar todos", expandAll: "Expandir todos",
    minimize: "Minimizar card", expand: "Expandir card",
    diameter: "Diâmetro", velocity: "Velocidade",
    lunarDistance: "a distância da Lua",
    hazardous: "● Potencialmente perigoso", noAlert: "● Sem alerta",
    details: "Detalhes orbitais", close: "Fechar",
    whoPasses: "Quem passa perto da Terra",
    planetsTitle: "Planetas, órbitas e distâncias reais",
    firstPassage: "Primeira passagem da semana",
    countdown: "contagem regressiva ao vivo",
    approaches: "aproximações", hazardousCount: "potencialmente perigosos",
    perDay: "Aproximações por dia",
    featuredKicker: "Destaque da semana",
    featuredTitle: "Asteroide 2026 YV passa perto da Terra",
    featuredWhen: "Segunda, 21/12 às 07:01 (São Paulo) · 2,658 distâncias lunares",
    estimatedDiameter: "diâmetro estimado", relativeVelocity: "velocidade relativa",
    featuredSource: "Dados de aproximação da NASA/JPL CNEOS. Passagem segura, sem risco de impacto.",
    pause: "⏸ Pausar", play: "▶ Play da semana",
    now: "agora", loadingTitle: "Buscando aproximações na NASA…",
    loadingSub: "Consultando o NeoWs para montar o radar dos próximos 7 dias.",
    errorTitle: "Não foi possível carregar agora", retry: "Tentar novamente",
    radarAria: "Radar semanal de aproximações", solarScale: "Sistema solar em escala",
    radarWeek: "Radar da semana",
    planetsSub: "Distâncias e tamanhos em escala logarítmica dos valores reais (em escala linear os internos sumiriam e o Sol engoliria tudo): Sol maior que Júpiter, Júpiter maior que a Terra. Projeção inclinada (órbitas elípticas) para ocupar a largura; cada órbita é rotulada em UA e a posição é aproximada para hoje. Toque num planeta.",
    radarSub: "3D heliocêntrico: Sol no centro e planetas (incl. a Terra) orbitando o Sol. Asteroides aparecem junto à Terra na passagem. 2D é o gráfico centrado na Terra da distância de passagem.",
    radarHint3d: "Arraste para girar, Ctrl + roda para zoom (a roda sozinha rola a página) e clique num ponto.", resetView: "Reenquadrar", resetTime: "Reiniciar tempo", speed: "Velocidade", zoomIn: "Aproximar", zoomOut: "Afastar", auUnit: "UA", replayMeteor: "↻ Repetir simulação",
    radarHint2d: "Toque em um ponto para ver os detalhes. Vista centrada na Terra: anéis são distância de passagem, não órbitas.",
    viewGroup: "O que visualizar", radarMode: "Modo do radar",
    radarEmpty: "0 objetos no radar com os filtros atuais.",
    planetsAria: "Planetas do sistema solar em escala", sun: "Sol", earth: "Terra", moon: "Lua",
    auFromSun: "UA do Sol", diameterKm: "diâmetro",
    distanceSun: "Distância ao Sol", millionKm: "milhões de km",
    diameterLabel: "Diâmetro", timesEarth: "× a Terra",
    fullOrbit: "Órbita completa", days: "dias", years: "anos",
    auLegend: "1 UA = distância Terra–Sol (149,6 milhões de km)",
    positionsToday: "Posições aproximadas de hoje",
    legendSafe: "Sem alerta", legendHazard: "Potencialmente perigoso (losango)",
    angleDay: "Ângulo = dia da passagem · centrado na Terra, sem órbitas",
    legend3d: "Sol no centro · distâncias e tamanhos em escala log",
    noPassage: "Sem passagem futura no período",
    updateHint: "Atualize para consultar um novo período na NASA.",
    lunarDistances: "distâncias lunares", closestLunar: "distância lunar da mais próxima",
    estimatedDiameterCap: "Diâmetro estimado", closestWeek: "Mais próxima da semana",
    filterDay: "Filtrar dia", approachesWord: "aproximações", filterByDay: "Filtrar por dia",
    detailKicker: "Detalhes da aproximação", passage: "Passagem", distance: "Distância",
    estimatedSize: "Tamanho estimado", orbit: "Órbita", loading: "Carregando…",
    orbitClass: "Classe orbital", orbitalPeriod: "Período orbital",
    perihelionAphelion: "Periélio · Afélio", observations: "Observações",
    notCatalogued: "Ainda não catalogada", fullOrbitJpl: "Ver órbita completa no NASA/JPL ↗",
    shownOf: "exibidas · horários de São Paulo", shownOfOne: "exibida · horários de São Paulo",
    emptyTitle: "Nenhum asteroide com esses filtros",
    emptySub: "Limpe a busca ou escolha outro dia para voltar ao radar completo.",
    saoPaulo: "São Paulo", near: "perto", far: "longe", logScale: "escala log",
    favorite: "Favoritar", unfavorite: "Desfavoritar",
    selected: "Selecionado", closeSelection: "Fechar seleção", hazardShort: "potencialmente perigoso",
    footer: "Fonte: NASA NeoWs e NASA/JPL Small-Body Database. “Potencialmente perigoso” é a classificação orbital da NASA — não significa risco de impacto nesta passagem. Projeto de Vinícius Manara Martins.",
    radar3dAria: "Radar 3D: arraste para girar, clique num asteroide",
    pauseWeek: "Pausar tempo da semana", playWeek: "Reproduzir tempo da semana",
    simTime: "Tempo simulado da semana", no3d: "Seu navegador não abriu o 3D aqui.",
    use2d: "Usar radar 2D", projectSummary: "Resumo do projeto",
    featuredAria: "Destaque: passagem do asteroide 2026 YV",
    nextFive: "Próximas {n} aproximações", nextOne: "Próxima aproximação",
    nextFiveHint: "Toque em Assistir para ver a passagem no radar 3D, de 12h antes a 12h depois do momento mais próximo.",
    watch: "▶ Assistir à aproximação",
    watchNote: "Distância de passagem não é risco de impacto — risco é avaliado pelo Sentry/CNEOS. Visualização da janela semanal do NeoWs, sem órbita precisa. Dados: NASA NeoWs/JPL.",
    planetsNote: "Heliocêntrico esquemático: distâncias e tamanhos em escala log dos valores reais (Sol > Júpiter > Terra; asteroide exagerado, mas sempre menor que Mercúrio). Asteroides junto à Terra na passagem — o feed NeoWs não traz elementos orbitais, então a trajetória é esquemática, não efeméride.",
  },
  en: {
    liveData: "Live data · NASA NeoWs API",
    lede: "Who passes near Earth in the next 7 days — distance in moons, size, velocity and orbit, in São Paulo time.",
    interactiveRadar: "Interactive weekly radar",
    orbitalDetails: "NASA/JPL orbital details",
    demo: "View project demo",
    theme: "Theme", language: "Language",
    asteroids: "Asteroids", planetsScale: "Planets to scale",
    closest: "Closest", showPlanets: "Show planets", planetsHiddenHint: "Planets hidden (except the Sun and Earth, the approaches reference); orbits follow their own filter.", showOrbits: "Show orbits", orbitsHiddenHint: "Orbits hidden; planets follow their own filter.",
    search: "Search by name", sort: "Sort", date: "Date",
    nearest: "Nearest", biggest: "Largest size",
    hazardOnly: "Hazardous only", favorites: "Favorites", maxDistance: "Maximum distance", allDistances: "All", withinMoon: "within {n}× Moon", fastest: "Fastest", activeFilters: "active filters", activeFilter: "active filter", loadingScene: "Loading 3D scene…", simulateMeteor: "☄ Simulate dangerous meteor", meteorAlert: "ALERT", meteorSimulation: "FICTIONAL SIMULATION", meteorText: "Dangerous meteor heading toward Earth — a visual simulation effect. No real risk, no NASA data involved.", meteorImpact: "Simulated impact", closeSimulation: "Close simulation", bodyPhoto: "Real photo", photoCredit: "Credit", photoSource: "Image source ↗", loadingPhoto: "Fetching a real photo from NASA…", illustrativeRock: "Illustrative rock — this asteroid has never been photographed up close; its real shape is unknown.", photoUnavailable: "Real photo unavailable right now; showing an illustrative rendering.", clickBodyHint: "Click a planet or asteroid to see a realistic image.", enlargePhoto: "Enlarge photo", enlargeImage: "Enlarge image", enlarge: "Enlarge", fitPhoto: "Fit", closePhoto: "Close photo",
    clearFilters: "Clear filters", allDays: "All days",
    exportCsv: "Export CSV", refresh: "Refresh",
    weekApproaches: "This week's approaches",
    minimizeAll: "Minimize all", expandAll: "Expand all",
    minimize: "Minimize card", expand: "Expand card",
    diameter: "Diameter", velocity: "Velocity",
    lunarDistance: "the Moon's distance",
    hazardous: "● Potentially hazardous", noAlert: "● No alert",
    details: "Orbital details", close: "Close",
    whoPasses: "Who passes near Earth",
    planetsTitle: "Planets, orbits and real distances",
    firstPassage: "First passage of the week",
    countdown: "live countdown",
    approaches: "approaches", hazardousCount: "potentially hazardous",
    perDay: "Approaches per day",
    featuredKicker: "Highlight of the week",
    featuredTitle: "Asteroid 2026 YV passes near Earth",
    featuredWhen: "Monday, Dec 21 at 07:01 (São Paulo) · 2.658 lunar distances",
    estimatedDiameter: "estimated diameter", relativeVelocity: "relative velocity",
    featuredSource: "Close-approach data from NASA/JPL CNEOS. Safe passage, no impact risk.",
    pause: "⏸ Pause", play: "▶ Play the week",
    now: "now", loadingTitle: "Fetching approaches from NASA…",
    loadingSub: "Querying NeoWs to build the radar for the next 7 days.",
    errorTitle: "Could not load right now", retry: "Try again",
    radarAria: "Weekly approaches radar", solarScale: "Solar system to scale",
    radarWeek: "Radar of the week",
    planetsSub: "Distances and sizes on a log scale of the real values (on a linear scale the inner planets would vanish and the Sun would swallow everything): Sun larger than Jupiter, Jupiter larger than Earth. Tilted projection (elliptical orbits) to fill the width; each orbit is labeled in AU and position is approximate for today. Tap a planet.",
    radarSub: "Heliocentric 3D: Sun at the center, planets (incl. Earth) orbiting the Sun. Asteroids appear next to Earth at their passage. 2D is the Earth-centered passage-distance chart.",
    radarHint3d: "Drag to rotate, Ctrl + scroll to zoom (plain scroll scrolls the page) and click a point.", resetView: "Reset view", resetTime: "Reset time", speed: "Speed", zoomIn: "Zoom in", zoomOut: "Zoom out", auUnit: "AU", replayMeteor: "↻ Replay simulation",
    radarHint2d: "Tap a point to see details. Earth-centered view: rings are passage distance, not orbits.",
    viewGroup: "What to view", radarMode: "Radar mode",
    radarEmpty: "0 objects on the radar with the current filters.",
    planetsAria: "Solar system planets to scale", sun: "Sun", earth: "Earth", moon: "Moon",
    auFromSun: "AU from the Sun", diameterKm: "diameter",
    distanceSun: "Distance from the Sun", millionKm: "million km",
    diameterLabel: "Diameter", timesEarth: "× Earth",
    fullOrbit: "Full orbit", days: "days", years: "years",
    auLegend: "1 AU = Earth–Sun distance (149.6 million km)",
    positionsToday: "Approximate positions for today",
    legendSafe: "No alert", legendHazard: "Potentially hazardous (diamond)",
    angleDay: "Angle = day of passage · Earth-centered, no orbits",
    legend3d: "Sun at the center · distances and sizes on a log scale",
    noPassage: "No future passage in the period",
    updateHint: "Refresh to query a new period from NASA.",
    lunarDistances: "lunar distances", closestLunar: "lunar distance of the closest",
    estimatedDiameterCap: "Estimated diameter", closestWeek: "Closest of the week",
    filterDay: "Filter day", approachesWord: "approaches", filterByDay: "Filter by day",
    detailKicker: "Approach details", passage: "Passage", distance: "Distance",
    estimatedSize: "Estimated size", orbit: "Orbit", loading: "Loading…",
    orbitClass: "Orbit class", orbitalPeriod: "Orbital period",
    perihelionAphelion: "Perihelion · Aphelion", observations: "Observations",
    notCatalogued: "Not catalogued yet", fullOrbitJpl: "View full orbit at NASA/JPL ↗",
    shownOf: "shown · São Paulo times", shownOfOne: "shown · São Paulo times",
    emptyTitle: "No asteroid matches these filters",
    emptySub: "Clear the search or pick another day to return to the full radar.",
    saoPaulo: "São Paulo", near: "near", far: "far", logScale: "log scale",
    favorite: "Favorite", unfavorite: "Unfavorite",
    selected: "Selected", closeSelection: "Close selection", hazardShort: "potentially hazardous",
    footer: "Source: NASA NeoWs and NASA/JPL Small-Body Database. “Potentially hazardous” is NASA's orbital classification — it does not mean impact risk on this passage. Project by Vinícius Manara Martins.",
    radar3dAria: "3D radar: drag to rotate, click an asteroid",
    pauseWeek: "Pause week time", playWeek: "Play week time",
    simTime: "Simulated week time", no3d: "Your browser could not open 3D here.",
    use2d: "Use 2D radar", projectSummary: "Project summary",
    featuredAria: "Highlight: asteroid 2026 YV passage",
    nextFive: "Next {n} approaches", nextOne: "Next approach",
    nextFiveHint: "Tap Watch to see the passage on the 3D radar, from 12h before to 12h after closest approach.",
    watch: "▶ Watch the approach",
    watchNote: "Passage distance is not impact risk — risk is assessed by Sentry/CNEOS. A view of the weekly NeoWs window, not a precise orbit. Data: NASA NeoWs/JPL.",
    planetsNote: "Schematic heliocentric view: distances and sizes on a log scale of the real values (Sun > Jupiter > Earth; asteroids exaggerated but always smaller than Mercury). Asteroids sit next to Earth at passage — the NeoWs feed has no orbital elements, so trajectories are schematic, not ephemeris.",
  },
} as const;

export type StringKey = keyof typeof STRINGS.pt;

interface Prefs {
  lang: Lang; theme: Theme;
  setLang: (l: Lang) => void; setTheme: (t: Theme) => void;
  t: (k: StringKey) => string;
}

const Ctx = createContext<Prefs>({
  lang: "pt", theme: "dark",
  setLang: () => {}, setTheme: () => {},
  t: (k) => STRINGS.pt[k],
});

export function usePrefs() { return useContext(Ctx); }

function stored<T extends string>(key: string, allowed: T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  } catch { return fallback; }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() =>
    stored("nasa:lang", ["pt", "en"], navigator.language?.startsWith("en") ? "en" : "pt"));
  const [theme, setTheme] = useState<Theme>(() =>
    stored("nasa:theme", ["dark", "light"],
      window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    try {
      localStorage.setItem("nasa:lang", lang);
      localStorage.setItem("nasa:theme", theme);
    } catch {}
  }, [lang, theme]);

  return (
    <Ctx.Provider value={{ lang, theme, setLang, setTheme, t: (k) => STRINGS[lang][k] }}>
      {children}
    </Ctx.Provider>
  );
}
