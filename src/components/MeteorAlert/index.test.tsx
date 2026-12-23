import { fireEvent, render, screen } from "@testing-library/react";
import { PreferencesProvider } from "../../preferences";
import { MeteorAlert } from "./index";

describe("MeteorAlert (simulação fictícia)", () => {
  it("mostra ALERTA + SIMULAÇÃO FICTÍCIA e fecha no botão e no Esc", () => {
    window.matchMedia = window.matchMedia || ((q: string) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false, onchange: null } as any));
    localStorage.setItem("nasa:lang", "pt");
    const onClose = jest.fn();
    render(
      <PreferencesProvider>
        <MeteorAlert onClose={onClose} />
      </PreferencesProvider>
    );
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(screen.getAllByText(/SIMULAÇÃO FICTÍCIA/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Nenhum risco real/)).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: /Fechar simulação/ }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
