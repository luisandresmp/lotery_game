import type { Ganador } from "./types";

/** Nombres de los jugadores ganadores, sin repetir (un jugador puede ganar con varios cartones). */
export function nombresGanadores(ganadores: Ganador[]): string[] {
  const vistos = new Set<string>();
  const nombres: string[] = [];
  for (const ganador of ganadores) {
    if (vistos.has(ganador.jugadorId)) {
      continue;
    }
    vistos.add(ganador.jugadorId);
    nombres.push(ganador.nombre);
  }
  return nombres;
}

/**
 * Frase que ven los jugadores que no ganaron: "Ganó Ana.", "Ganaron Ana y Beto." o
 * "Ganaron Ana, Beto y Caro.". Devuelve null si la partida terminó sin ganadores.
 */
export function anuncioQuienGano(ganadores: Ganador[]): string | null {
  const nombres = nombresGanadores(ganadores);
  if (nombres.length === 0) {
    return null;
  }
  if (nombres.length === 1) {
    return `Ganó ${nombres[0]}.`;
  }
  const ultimos = nombres[nombres.length - 1];
  return `Ganaron ${nombres.slice(0, -1).join(", ")} y ${ultimos}.`;
}
