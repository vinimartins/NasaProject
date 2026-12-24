import { fireEvent, render, screen } from "@testing-library/react";
import { BodyImage } from "./index";

describe("BodyImage foto do planeta", () => {
  it("reserva moldura e mostra carregando até a foto chegar, sem caixa preta cortada", () => {
    const { container } = render(
      <BodyImage kind="planet" nameEn="Earth" displayName="Terra" color="#38bdf8" />
    );
    const frame = container.querySelector(".photo-frame");
    expect(frame).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/Buscando foto real/);
    const img = screen.getByRole("img", { name: /Foto real: Terra/ }) as HTMLImageElement;
    expect(img.className).not.toContain("loaded");
    fireEvent.load(img);
    expect(img.className).toContain("loaded");
    expect(screen.queryByRole("status")).toBeNull();
    // Crédito único continua junto da foto.
    expect(screen.getByText(/Crédito:/)).toBeTruthy();
  });
});
