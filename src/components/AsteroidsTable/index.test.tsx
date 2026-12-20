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
