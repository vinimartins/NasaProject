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

describe("revalidação PR #35: foto sem faixas pretas nem painel gigante", () => {
  it("moldura acompanha a foto (sem 4:3 fixo de 640px com contain)", () => {
    const { container } = render(
      <BodyImage kind="planet" nameEn="Jupiter" displayName="Júpiter" color="#d8b48f" />
    );
    const css = Array.from(document.querySelectorAll("style"))
      .map((tag) => tag.textContent || "")
      .join("\n");
    const figure = container.querySelector("figure")!;
    const cls = Array.from(figure.classList).find((n) => css.includes(`.${n}{`))!;
    const rules = css.split(`.${cls}`).slice(1).join(`.${cls}`);
    // Painel não pode voltar a ~880px de altura empurrando a página:
    // largura máxima da figura bem abaixo dos 640px da PR #35.
    expect(rules).not.toContain("max-width:640px");
    expect(rules).toMatch(/max-width:(3\d\d|4[0-4]\d)px/);
    // Sem moldura 4:3 fixa: foto quadrada/retrato com contain dentro
    // dela é exatamente o que gerava as faixas pretas laterais.
    expect(rules).not.toContain("aspect-ratio:4 / 3");
    expect(rules).not.toContain("aspect-ratio:4/3");
  });
});

describe("revalidação v36: foto sem letterbox", () => {
  it("cover 16/10 responsivo, sem contain nem caixa 640x480", () => {
    const { container } = render(<BodyImage kind="planet" nameEn="Earth" displayName="Terra" color="#38bdf8" />);
    const css = Array.from(document.querySelectorAll("style")).map((t) => t.textContent || "").join("\n");
    const figure = container.querySelector("figure")!;
    const cls = Array.from(figure.classList).find((n) => css.includes(`.${n}{`))!;
    const rules = css.split(`.${cls}`).slice(1).join(`.${cls}`);
    expect(rules).toContain("object-fit:cover");
    expect(rules).toContain("aspect-ratio:16 / 10");
    expect(rules).not.toContain("object-fit:contain");
    expect(rules).not.toContain("640px");
  });
});

describe("zoom/lightbox da foto (plano aprovado 2026-12-24)", () => {
  it("foto é botão de ampliar; clique abre diálogo com imagem inteira, legenda e crédito", () => {
    render(<BodyImage kind="planet" nameEn="Earth" displayName="Terra" color="#38bdf8" />);
    const button = screen.getByRole("button", { name: /Ampliar foto: Terra/ });
    fireEvent.click(button);
    const dialog = screen.getByRole("dialog", { name: /Terra/ });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(screen.getAllByText(/DSCOVR\/EPIC/).length).toBeGreaterThan(1);
    expect(screen.getByRole("button", { name: /Fechar foto/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Aproximar/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Afastar/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Ajustar/ })).toBeTruthy();
  });

  it("Esc fecha e o foco volta para a foto", () => {
    render(<BodyImage kind="planet" nameEn="Earth" displayName="Terra" color="#38bdf8" />);
    const button = screen.getByRole("button", { name: /Ampliar foto: Terra/ });
    fireEvent.click(button);
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it("botões e teclas + / - / 0 mudam a escala anunciada", () => {
    render(<BodyImage kind="planet" nameEn="Earth" displayName="Terra" color="#38bdf8" />);
    fireEvent.click(screen.getByRole("button", { name: /Ampliar foto: Terra/ }));
    expect(screen.getByText("100%")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Aproximar/ }));
    expect(screen.getByText("125%")).toBeTruthy();
    fireEvent.keyDown(document, { key: "+" });
    expect(screen.getByText("156%")).toBeTruthy();
    fireEvent.keyDown(document, { key: "0" });
    expect(screen.getByText("100%")).toBeTruthy();
  });

  it("ilustração de asteroide também amplia mantendo legenda honesta", () => {
    render(<BodyImage kind="asteroid" nameEn="2026 AB" displayName="2026 AB" />);
    fireEvent.click(screen.getByRole("button", { name: /Ampliar imagem: 2026 AB/ }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getAllByText(/nunca foi fotografado/).length).toBeGreaterThan(1);
  });
});
