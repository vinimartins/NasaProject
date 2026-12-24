import { fireEvent, render, screen } from "@testing-library/react";
import { AsteroidContext } from "../../AsteroidContext";
import { Approach } from "../../domain/asteroids";
import { AsteroidsTable } from "./index";
import { PreferencesProvider } from "../../preferences";

jest.mock("../../services/api", () => ({ fetchOrbitalDetail: () => new Promise(() => undefined) }));

const item = (id: string, lunar: number, hours: number): Approach => ({
  id,
  name: id,
  hazardous: false,
  diameterMinKm: 0.04,
  diameterMaxKm: 0.089,
  approachAt: new Date(Date.now() + hours * 3600000),
  distanceKm: lunar * 384400,
  velocityKmh: 31680,
  jplUrl: "https://example.com",
});

describe("AsteroidsTable UX", () => {
  it("callout da mais próxima seleciona e abre o bottom sheet", () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
    render(
      <AsteroidContext.Provider value={{ items: [item("2026 YV", 2.658, 20), item("2026 ZZ", 186.3, 2)], loading: false, error: "", reload: () => undefined }}>
        <AsteroidsTable />
      </AsteroidContext.Provider>
    );
    fireEvent.click(screen.getByRole("button", { name: /Mais próxima: 2026 YV/ }));
    expect(screen.getByRole("dialog", { name: /Selecionado: 2026 YV/ })).toBeTruthy();
    expect(screen.getByText(/Primeira passagem da semana/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).toBeNull();
  });
});

describe("Próximas 5 + Assistir à aproximação", () => {
  it("mostra só 5 e Assistir seleciona o objeto no radar/detalhe", () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
    const items = [60, 10, 30, 20, 40, 50, 70].map((h, i) => item(`2026 A${i}`, 20 + i, h));
    render(
      <AsteroidContext.Provider value={{ items, loading: false, error: "", reload: () => undefined }}>
        <AsteroidsTable />
      </AsteroidContext.Provider>
    );
    expect(screen.getByRole("heading", { name: /Próximas 5 aproximações/ })).toBeTruthy();
    const watchButtons = screen.getAllByRole("button", { name: /Assistir à aproximação: 2026/ });
    expect(watchButtons).toHaveLength(5);
    // Primeira da faixa é a passagem mais cedo (10h = 2026 A1).
    fireEvent.click(screen.getByRole("button", { name: /Assistir à aproximação: 2026 A1/ }));
    expect(screen.getByRole("dialog", { name: /Selecionado: 2026 A1/ })).toBeTruthy();
    expect(screen.getByText(/Distância de passagem não é risco de impacto/)).toBeTruthy();
  });
});

describe("barra de seleção sem sobrepor o radar", () => {
  it("fica em fluxo após o radar, não fixed no rodapé", () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
    render(
      <AsteroidContext.Provider value={{ items: [item("2026 YV", 2.658, 20)], loading: false, error: "", reload: () => undefined }}>
        <AsteroidsTable />
      </AsteroidContext.Provider>
    );
    fireEvent.click(screen.getByRole("button", { name: /Mais próxima: 2026 YV/ }));
    const sheet = screen.getByRole("dialog", { name: /Selecionado: 2026 YV/ });
    // styled-components injeta a classe; fixed era a causa da sobreposição
    // do slider/data/Show planets no meio da página.
    const css = Array.from(document.querySelectorAll("style"))
      .map((tag) => tag.textContent || "")
      .join("\n");
    const sheetClass = Array.from(sheet.classList).find((name) =>
      css.includes(`.${name}{`)
    );
    expect(sheetClass).toBeTruthy();
    const rule = css.match(new RegExp(`\\.${sheetClass}\\{([^}]*)\\}`))?.[1] || "";
    expect(rule).not.toContain("position:fixed");
    // Em fluxo logo após o HeroGrid: antes da faixa Próximas 5 no DOM.
    const nextFive = screen.getByRole("heading", { name: /Próxima/ });
    expect(
      sheet.compareDocumentPosition(nextFive) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});

describe("filtro mostrar/ocultar planetas (único, todas as vistas)", () => {
  it("oculta na escala mantendo Sol+Terra, persiste e volta ao mostrar", () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
    localStorage.clear();
    render(
      <AsteroidContext.Provider value={{ items: [item("2026 YV", 2.658, 20)], loading: false, error: "", reload: () => undefined }}>
        <AsteroidsTable />
      </AsteroidContext.Provider>
    );
    // Um único controle (antes só existia dentro do radar 3D).
    const toggles = screen.getAllByLabelText(/Mostrar planetas/);
    expect(toggles).toHaveLength(1);
    const toggle = toggles[0] as HTMLInputElement;
    expect(toggle.checked).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Planetas em escala" }));
    expect(screen.getByRole("button", { name: /Júpiter/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Terra/ })).toBeTruthy();

    fireEvent.click(toggle);
    expect(toggle.checked).toBe(false);
    expect(screen.queryByRole("button", { name: /Júpiter/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Netuno/ })).toBeNull();
    // Sol e Terra (referência) ficam; aviso explica o estado.
    expect(screen.getByRole("button", { name: /Terra/ })).toBeTruthy();
    expect(screen.getByText(/Planetas ocultos/)).toBeTruthy();
    expect(localStorage.getItem("near-earth-asteroids:show-planets")).toBe("0");

    // Trocar de vista não reinicia o filtro.
    fireEvent.click(screen.getByRole("button", { name: "Asteroides" }));
    expect((screen.getByLabelText(/Mostrar planetas/) as HTMLInputElement).checked).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Planetas em escala" }));
    expect(screen.queryByRole("button", { name: /Júpiter/ })).toBeNull();

    fireEvent.click(screen.getByLabelText(/Mostrar planetas/));
    expect(screen.getByRole("button", { name: /Júpiter/ })).toBeTruthy();
    expect(localStorage.getItem("near-earth-asteroids:show-planets")).toBe("1");
  });
});

describe("filtro mostrar/ocultar órbitas (independente dos planetas)", () => {
  it("oculta órbitas na escala mantendo planetas clicáveis; filtros independentes", () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
    localStorage.clear();
    const { container } = render(
      <AsteroidContext.Provider value={{ items: [item("2026 YV", 2.658, 20)], loading: false, error: "", reload: () => undefined }}>
        <AsteroidsTable />
      </AsteroidContext.Provider>
    );
    const orbitsToggle = screen.getByLabelText(/Mostrar órbitas/) as HTMLInputElement;
    const planetsToggle = screen.getByLabelText(/Mostrar planetas/) as HTMLInputElement;
    expect(orbitsToggle.checked).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Planetas em escala" }));
    expect(container.querySelectorAll("[data-orbit]")).toHaveLength(8);

    fireEvent.click(orbitsToggle);
    expect(orbitsToggle.checked).toBe(false);
    expect(planetsToggle.checked).toBe(true);
    expect(container.querySelectorAll("[data-orbit]")).toHaveLength(0);
    // Planetas continuam visíveis e clicáveis sem órbita.
    expect(screen.getByRole("button", { name: /Júpiter/ })).toBeTruthy();
    expect(screen.getByText(/Órbitas ocultas/)).toBeTruthy();
    expect(localStorage.getItem("near-earth-asteroids:show-orbits")).toBe("0");

    // Independência TOTAL: planetas ocultos + órbitas ligadas = 8 órbitas.
    fireEvent.click(planetsToggle);
    expect(orbitsToggle.checked).toBe(false);
    fireEvent.click(orbitsToggle);
    expect(planetsToggle.checked).toBe(false);
    expect(screen.queryByRole("button", { name: /Júpiter/ })).toBeNull();
    expect(container.querySelectorAll("[data-orbit]")).toHaveLength(8);
    expect(container.querySelector('[data-orbit="Júpiter"]')).toBeTruthy();
    // Texto verdadeiro: não afirma que só Sol/Terra restam com órbitas visíveis.
    expect(screen.getByText(/órbitas seguem o filtro próprio/)).toBeTruthy();

    fireEvent.click(planetsToggle);
    expect(container.querySelectorAll("[data-orbit]")).toHaveLength(8);
  });
});

describe("vistas: aria-pressed e toggles no radar 2D", () => {
  it("aria-pressed nas vistas/radar; toggles desabilitados só no 2D", () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
    localStorage.clear();
    render(
      <AsteroidContext.Provider value={{ items: [item("2026 YV", 2.658, 20)], loading: false, error: "", reload: () => undefined }}>
        <AsteroidsTable />
      </AsteroidContext.Provider>
    );
    expect(screen.getByRole("button", { name: "Asteroides" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Planetas em escala" }).getAttribute("aria-pressed")).toBe("false");
    // jsdom sem WebGL: Radar3D cai para 2D (onFallback) — aria-pressed reflete.
    expect(screen.getByRole("button", { name: "Radar 2D" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Radar 3D" }).getAttribute("aria-pressed")).toBe("false");
    expect((screen.getByLabelText(/Mostrar planetas/) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText(/Mostrar órbitas/) as HTMLInputElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Planetas em escala" }));
    expect(screen.getByRole("button", { name: "Planetas em escala" }).getAttribute("aria-pressed")).toBe("true");
    expect((screen.getByLabelText(/Mostrar planetas/) as HTMLInputElement).disabled).toBe(false);
    expect((screen.getByLabelText(/Mostrar órbitas/) as HTMLInputElement).disabled).toBe(false);
  });
});

describe("título das próximas e concordância de filtros", () => {
  it("filtro com 1 resultado: título singular e '1 filtro ativo'", () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
    render(
      <AsteroidContext.Provider value={{ items: [item("2026 AA", 20, 10), item("2026 BB", 30, 20), item("2026 CC", 40, 30)], loading: false, error: "", reload: () => undefined }}>
        <AsteroidsTable />
      </AsteroidContext.Provider>
    );
    fireEvent.change(screen.getByLabelText(/Buscar por nome/), { target: { value: "2026 BB" } });
    expect(screen.getByRole("heading", { name: "Próxima aproximação" })).toBeTruthy();
    expect(screen.getByText(/1 filtro ativo/)).toBeTruthy();
    expect(screen.queryByText(/1 filtros ativos/)).toBeNull();
  });

  it("filtro com 2 resultados: título conta 2, não 5", () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
    render(
      <AsteroidContext.Provider value={{ items: [item("2026 AA", 20, 10), item("2026 AB", 30, 20), item("2026 CC", 40, 30)], loading: false, error: "", reload: () => undefined }}>
        <AsteroidsTable />
      </AsteroidContext.Provider>
    );
    fireEvent.change(screen.getByLabelText(/Buscar por nome/), { target: { value: "2026 A" } });
    expect(screen.getByRole("heading", { name: "Próximas 2 aproximações" })).toBeTruthy();
  });
});

describe("revalidação PR #35: título/concordância PT/EN e Assistir", () => {
  const setupMatchMedia = () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
  };
  it("EN: filtro com 1 e depois 2 resultados conta no título e na concordância", () => {
    setupMatchMedia();
    localStorage.setItem("nasa:lang", "en");
    render(
      <PreferencesProvider>
        <AsteroidContext.Provider value={{ items: [item("2026 AA", 20, 10), item("2026 AB", 30, 20), item("2026 CC", 40, 30)], loading: false, error: "", reload: () => undefined }}>
          <AsteroidsTable />
        </AsteroidContext.Provider>
      </PreferencesProvider>
    );
    fireEvent.change(screen.getByLabelText(/Search by name/), { target: { value: "2026 AA" } });
    expect(screen.getByRole("heading", { name: "Next approach" })).toBeTruthy();
    expect(screen.getByText(/1 active filter(?!s)/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Search by name/), { target: { value: "2026 A" } });
    expect(screen.getByRole("heading", { name: "Next 2 approaches" })).toBeTruthy();
    expect(screen.getByText(/1 active filter(?!s)/)).toBeTruthy();
    localStorage.removeItem("nasa:lang");
  });
  it("Assistir NÃO limpa os filtros: título e concordância seguem o filtro", () => {
    setupMatchMedia();
    localStorage.removeItem("nasa:lang");
    render(
      <AsteroidContext.Provider value={{ items: [item("2026 AA", 20, 10), item("2026 AB", 30, 20), item("2026 CC", 40, 30)], loading: false, error: "", reload: () => undefined }}>
        <AsteroidsTable />
      </AsteroidContext.Provider>
    );
    const search = screen.getByLabelText(/Buscar por nome/) as HTMLInputElement;
    fireEvent.change(search, { target: { value: "2026 A" } });
    expect(screen.getByRole("heading", { name: "Próximas 2 aproximações" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Assistir à aproximação: 2026 AA/ }));
    // O defeito da revalidação: Assistir limpava o filtro e o título
    // voltava a "Próximas 5" / concordância sumia.
    expect(search.value).toBe("2026 A");
    expect(screen.getByRole("heading", { name: "Próximas 2 aproximações" })).toBeTruthy();
    expect(screen.getByText(/1 filtro ativo/)).toBeTruthy();
    expect(screen.getByRole("dialog", { name: /Selecionado: 2026 AA/ })).toBeTruthy();
  });
});

describe("revalidação v36: singular exibida + Assistir preserva lista", () => {
  it("PT 1/33 exibida (singular) e Assistir mantém busca/lista/painel", () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
    localStorage.removeItem("nasa:lang");
    const items = [item("2026 AA", 20, 10), item("2026 AB", 30, 20), item("2026 CC", 40, 30)];
    render(<AsteroidContext.Provider value={{ items, loading: false, error: "", reload: () => undefined }}><AsteroidsTable /></AsteroidContext.Provider>);
    const search = screen.getByLabelText(/Buscar por nome/) as HTMLInputElement;
    fireEvent.change(search, { target: { value: "2026 AA" } });
    expect(screen.getAllByText(/1 \/ 3 exibida(?!s)/).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/1 \/ 3 exibidas/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Assistir à aproximação: 2026 AA/ }));
    expect(search.value).toBe("2026 AA");
    expect(screen.getByRole("heading", { name: "Próxima aproximação" })).toBeTruthy();
    expect(screen.getAllByText(/1 \/ 3 exibida(?!s)/).length).toBeGreaterThanOrEqual(1);
  });
});
