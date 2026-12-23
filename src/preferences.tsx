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
    closest: "Mais próxima", showPlanets: "Mostrar planetas",
    search: "Buscar por nome", sort: "Ordenar", date: "Data",
    nearest: "Mais próximo", biggest: "Maior tamanho",
    hazardOnly: "Só perigosos", favorites: "Favoritos",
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
    nextFive: "Próximas 5 aproximações",
    nextFiveHint: "Toque em Assistir para ver a passagem no radar 3D, de 12h antes a 12h depois do momento mais próximo.",
    watch: "▶ Assistir à aproximação",
    watchNote: "Distância de passagem não é risco de impacto — risco é avaliado pelo Sentry/CNEOS. Visualização da janela semanal do NeoWs, sem órbita precisa. Dados: NASA NeoWs/JPL.",
    planetsNote: "Planetas nos anéis de referência (distância real ao Sol em UA, escala logarítmica) para dar dimensão às aproximações.",
  },
  en: {
    liveData: "Live data · NASA NeoWs API",
    lede: "Who passes near Earth in the next 7 days — distance in moons, size, velocity and orbit, in São Paulo time.",
    interactiveRadar: "Interactive weekly radar",
    orbitalDetails: "NASA/JPL orbital details",
    demo: "View project demo",
    theme: "Theme", language: "Language",
    asteroids: "Asteroids", planetsScale: "Planets to scale",
    closest: "Closest", showPlanets: "Show planets",
    search: "Search by name", sort: "Sort", date: "Date",
    nearest: "Nearest", biggest: "Largest size",
    hazardOnly: "Hazardous only", favorites: "Favorites",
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
    nextFive: "Next 5 approaches",
    nextFiveHint: "Tap Watch to see the passage on the 3D radar, from 12h before to 12h after closest approach.",
    watch: "▶ Watch the approach",
    watchNote: "Passage distance is not impact risk — risk is assessed by Sentry/CNEOS. A view of the weekly NeoWs window, not a precise orbit. Data: NASA NeoWs/JPL.",
    planetsNote: "Planets on reference rings (real distance from the Sun in AU, log scale) to give the approaches dimension.",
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
