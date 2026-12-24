import type { ApproachSort } from "./asteroids";

/**
 * Estado único de filtros + seleção + watch (domínio puro, hexagonal:
 * a UI só despacha ações). Causa raiz dos defeitos recorrentes era
 * estado espalhado em useStates: Assistir/selecionar mexia em peças
 * separadas e painel/lista divergiam do filtro. Aqui, por construção:
 * - "watch" e "select" NUNCA tocam filtros;
 * - só "clearFilters" (ação explícita do usuário) zera filtros;
 * - painel, faixa e lista leem o mesmo estado.
 */
export interface SelectionFilters {
  search: string;
  day: string;
  hazardOnly: boolean;
  favoritesOnly: boolean;
  sort: ApproachSort;
  maxLunar: number;
}
export interface SelectionState {
  filters: SelectionFilters;
  selectedId: string | null;
  watchItemId: string | null;
  watchNonce: number;
}
export const initialSelectionState: SelectionState = {
  filters: { search: "", day: "", hazardOnly: false, favoritesOnly: false, sort: "date", maxLunar: 0 },
  selectedId: null,
  watchItemId: null,
  watchNonce: 0,
};
export type SelectionAction =
  | { type: "filter"; patch: Partial<SelectionFilters> }
  | { type: "clearFilters" }
  | { type: "select"; itemId: string | null }
  | { type: "watch"; itemId: string; nonce: number };

export function selectionReducer(state: SelectionState, action: SelectionAction): SelectionState {
  switch (action.type) {
    case "filter":
      return { ...state, filters: { ...state.filters, ...action.patch } };
    case "clearFilters":
      return { ...state, filters: { ...initialSelectionState.filters } };
    case "select":
      return { ...state, selectedId: action.itemId };
    case "watch":
      return { ...state, selectedId: action.itemId, watchItemId: action.itemId, watchNonce: action.nonce };
  }
}
