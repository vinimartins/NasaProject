import { initialSelectionState, selectionReducer } from "./selectionState";

describe("estado único filtros/seleção/watch", () => {
  it("Assistir nunca altera filtros (painel e lista seguem o filtro)", () => {
    const filtered = selectionReducer(initialSelectionState, { type: "filter", patch: { search: "2026 YV", hazardOnly: true } });
    const watching = selectionReducer(filtered, { type: "watch", itemId: "2026 YV", nonce: 1 });
    expect(watching.filters).toEqual(filtered.filters);
    expect(watching.selectedId).toBe("2026 YV");
    expect(watching.watchNonce).toBe(1);
  });
  it("só limpar explícito zera filtros, e mantém seleção", () => {
    const s = selectionReducer(
      selectionReducer(initialSelectionState, { type: "filter", patch: { search: "x", day: "2026-12-25" } }),
      { type: "select", itemId: "a" }
    );
    const cleared = selectionReducer(s, { type: "clearFilters" });
    expect(cleared.filters.search).toBe("");
    expect(cleared.filters.day).toBe("");
    expect(cleared.selectedId).toBe("a");
  });
});
