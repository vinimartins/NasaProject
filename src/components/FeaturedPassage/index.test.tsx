import { render, screen } from "@testing-library/react";
import {
  FEATURED_PASSAGE,
  FeaturedPassage,
  featuredApproach,
  featuredCountdown,
  isFeaturedActive,
  withFeaturedApproach,
} from "./index";

describe("FeaturedPassage 2026 YV", () => {
  it("marca 21/12 07:01 São Paulo a 2,658 distâncias lunares", () => {
    expect(new Date(FEATURED_PASSAGE.approachAtMs).toISOString()).toBe(
      "2026-12-21T10:01:00.000Z"
    );
    expect(FEATURED_PASSAGE.lunarDistances).toBe(2.658);
    jest.spyOn(Date, "now").mockReturnValue(FEATURED_PASSAGE.approachAtMs - 86400000);
    render(<FeaturedPassage />);
    expect(screen.getByText(/Asteroide 2026 YV/)).toBeTruthy();
    expect(screen.getByText(/21\/12 às 07:01 \(São Paulo\)/)).toBeTruthy();
    expect(screen.getAllByText(/2,658/).length).toBeGreaterThan(0);
    expect(screen.getByText(/contagem regressiva ao vivo/)).toBeTruthy();
  });

  it("entra nos dados sem duplicar e é a mais próxima", () => {
    const merged = withFeaturedApproach([ 
      { ...featuredApproach(), id: "api", name: "(2026 YV)" },
      { ...featuredApproach(), id: "outro", name: "2026 ZZ", distanceKm: 22.3 * 384400 },
    ], FEATURED_PASSAGE.approachAtMs - 86400000);
    expect(merged.filter((i) => i.name.includes("2026 YV"))).toHaveLength(1);
    const closest = [...merged].sort((a, b) => a.distanceKm - b.distanceKm)[0];
    expect(closest.name).toBe("2026 YV");
    expect(closest.distanceKm / 384400).toBeCloseTo(2.658);
  });

  it("contagem regressiva decrementa até a passagem", () => {
    const before = FEATURED_PASSAGE.approachAtMs - (26 * 3600 + 61) * 1000;
    expect(featuredCountdown(before)).toBe("1d 02h 01m 01s");
    expect(featuredCountdown(FEATURED_PASSAGE.approachAtMs)).toBe(
      "passagem agora"
    );
  });

  it("destaque expira após a passagem e fora da janela de 7 dias", () => {
    expect(isFeaturedActive(FEATURED_PASSAGE.approachAtMs - 1000)).toBe(true);
    expect(isFeaturedActive(FEATURED_PASSAGE.approachAtMs + 1000)).toBe(false);
    expect(isFeaturedActive(FEATURED_PASSAGE.approachAtMs - 8 * 86400000)).toBe(false);
    expect(withFeaturedApproach([], FEATURED_PASSAGE.approachAtMs + 1000)).toEqual([]);
  });
});
