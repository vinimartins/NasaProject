import { fireEvent, render, screen } from "@testing-library/react";
import { AsteroidContext } from "../../AsteroidContext";
import { Approach } from "../../domain/asteroids";
import { AsteroidsTable } from "./index";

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
    const nextFive = screen.getByRole("heading", { name: /Próximas 5 aproximações/ });
    expect(
      sheet.compareDocumentPosition(nextFive) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});
