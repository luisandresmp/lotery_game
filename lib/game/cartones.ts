import { figuras } from "./figuras";
import type { Carton } from "./types";

const CELDAS_POR_CARTON = 16;
const idsFigurasFijo = figuras.map((figura) => figura.id);

/**
 * PRNG determinista (mulberry32) sembrado por el índice del cartón. Antes los 10 cartones eran
 * simples rotaciones de la misma secuencia (offset de 3), lo que dejaba ~13 de 16 figuras
 * repetidas entre cartones vecinos — muy correlacionados entre sí, lo que hacía sentir que
 * "siempre ganan los mismos cartones". Un mezclado independiente por cartón resuelve eso, sin
 * dejar de ser 100% determinista (mismos 10 cartones siempre, entre reinicios del servidor).
 */
function crearGeneradorSembrado(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado |= 0;
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function barajarConSemilla<T>(items: T[], semilla: number): T[] {
  const copia = [...items];
  const aleatorio = crearGeneradorSembrado(semilla);
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export const cartones: Carton[] = Array.from({ length: 10 }, (_, indice) => ({
  id: indice + 1,
  celdas: barajarConSemilla(idsFigurasFijo, indice + 1).slice(0, CELDAS_POR_CARTON),
}));

export function obtenerCarton(cartonId: number): Carton | undefined {
  return cartones.find((carton) => carton.id === cartonId);
}
