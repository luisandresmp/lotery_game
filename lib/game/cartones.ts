import { figuras } from "./figuras";
import type { Carton } from "./types";

const CELDAS_POR_CARTON = 16;
const idsFigurasFijo = figuras.map((figura) => figura.id);

function rotar<T>(items: T[], pasos: number): T[] {
  const largo = items.length;
  const offset = ((pasos % largo) + largo) % largo;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

export const cartones: Carton[] = Array.from({ length: 10 }, (_, indice) => ({
  id: indice + 1,
  celdas: rotar(idsFigurasFijo, indice * 3).slice(0, CELDAS_POR_CARTON),
}));

export function obtenerCarton(cartonId: number): Carton | undefined {
  return cartones.find((carton) => carton.id === cartonId);
}
