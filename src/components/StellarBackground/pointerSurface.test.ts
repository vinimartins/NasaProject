import { isOverCardOrControl } from "./pointerSurface";

describe("isOverCardOrControl", () => {
  it("detecta card/painel marcado e seus filhos", () => {
    document.body.innerHTML =
      '<article data-pointer-surface="card"><h3>Asteroide</h3></article><div id="fundo"></div>';
    expect(isOverCardOrControl(document.querySelector("h3"))).toBe(true);
    expect(isOverCardOrControl(document.querySelector("article"))).toBe(true);
  });

  it("detecta controles interativos", () => {
    document.body.innerHTML = "<button>Filtrar</button><input />";
    expect(isOverCardOrControl(document.querySelector("button"))).toBe(true);
    expect(isOverCardOrControl(document.querySelector("input"))).toBe(true);
  });

  it("fundo livre não bloqueia o efeito", () => {
    document.body.innerHTML = '<main><div id="fundo"></div></main>';
    expect(isOverCardOrControl(document.querySelector("#fundo"))).toBe(false);
    expect(isOverCardOrControl(null)).toBe(false);
  });
});
