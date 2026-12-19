// Superfícies onde o pointer effect NÃO atua: cards, painéis e controles.
// Sobre elas o efeito pausa/atena para não pesar (sem glow, sem estrelas
// acendendo e sem parallax acompanhando o mouse por cima do conteúdo).
export const POINTER_SURFACE_SELECTOR =
  "[data-pointer-surface], article, button, a, input, select, textarea, label, [role='button']";

export function isOverCardOrControl(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== "function") return false;
  return Boolean((target as Element).closest(POINTER_SURFACE_SELECTOR));
}
