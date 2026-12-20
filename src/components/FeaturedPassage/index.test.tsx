import { render, screen } from "@testing-library/react";
import { FEATURED_PASSAGE, FeaturedPassage, featuredCountdown } from "./index";

describe("FeaturedPassage 2026 YV", () => {
  it("marca 21/12 07:01 São Paulo a 2,658 distâncias lunares", () => {
    expect(new Date(FEATURED_PASSAGE.approachAtMs).toISOString()).toBe(
      "2026-12-21T10:01:00.000Z"
    );
    expect(FEATURED_PASSAGE.lunarDistances).toBe(2.658);
    render(<FeaturedPassage />);
    expect(screen.getByText(/Asteroide 2026 YV/)).toBeTruthy();
    expect(screen.getByText(/21\/12 às 07:01 \(São Paulo\)/)).toBeTruthy();
    expect(screen.getAllByText(/2,658/).length).toBeGreaterThan(0);
    expect(screen.getByText(/contagem regressiva ao vivo/)).toBeTruthy();
  });

  it("contagem regressiva decrementa até a passagem", () => {
    const before = FEATURED_PASSAGE.approachAtMs - (26 * 3600 + 61) * 1000;
    expect(featuredCountdown(before)).toBe("1d 02h 01m 01s");
    expect(featuredCountdown(FEATURED_PASSAGE.approachAtMs)).toBe(
      "passagem agora"
    );
  });
});
