type Escucha = (evento: string, datos: unknown) => void;

declare global {
  // eslint-disable-next-line no-var
  var __loteriaConexiones: Map<string, Escucha> | undefined;
}

const conexiones: Map<string, Escucha> = globalThis.__loteriaConexiones ?? new Map();
globalThis.__loteriaConexiones = conexiones;

export function registrarConexion(playerId: string, escucha: Escucha): void {
  conexiones.set(playerId, escucha);
}

export function liberarConexion(playerId: string): void {
  conexiones.delete(playerId);
}

export function emitirATodos(evento: string, datos: unknown): void {
  Array.from(conexiones.values()).forEach((escucha) => escucha(evento, datos));
}

export function emitirAJugador(playerId: string, evento: string, datos: unknown): void {
  conexiones.get(playerId)?.(evento, datos);
}
