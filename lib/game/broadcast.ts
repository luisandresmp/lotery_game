type Escucha = (evento: string, datos: unknown) => void;

interface Conexion {
  escucha: Escucha;
  cerrar: () => void;
}

export const MAX_CONEXIONES = 100;

declare global {
  // eslint-disable-next-line no-var
  var __loteriaConexiones: Map<string, Conexion> | undefined;
}

const conexiones: Map<string, Conexion> = globalThis.__loteriaConexiones ?? new Map();
globalThis.__loteriaConexiones = conexiones;

export function totalConexiones(): number {
  return conexiones.size;
}

export function hayCupoDeConexion(playerId: string): boolean {
  return conexiones.has(playerId) || conexiones.size < MAX_CONEXIONES;
}

/** Una sola conexión por jugador: la nueva reemplaza (y cierra) a la anterior. */
export function registrarConexion(playerId: string, escucha: Escucha, cerrar: () => void): void {
  const previa = conexiones.get(playerId);
  conexiones.set(playerId, { escucha, cerrar });
  if (previa) {
    try {
      // Evita que dos pestañas con la misma cookie se expulsen en bucle vía auto-reconexión.
      previa.escucha("sesion_reemplazada", {});
      previa.cerrar();
    } catch {
      // ya estaba cerrada
    }
  }
}

/**
 * Solo libera si `escucha` sigue siendo la conexión vigente. Devuelve false si ya había sido
 * reemplazada (p. ej. recarga de pestaña): en ese caso el jugador NO se desconectó.
 */
export function liberarConexion(playerId: string, escucha: Escucha): boolean {
  if (conexiones.get(playerId)?.escucha !== escucha) return false;
  conexiones.delete(playerId);
  return true;
}

function enviarSeguro(playerId: string, conexion: Conexion, evento: string, datos: unknown): void {
  try {
    conexion.escucha(evento, datos);
  } catch {
    // Un stream roto no debe interrumpir el reparto al resto ni el temporizador del sorteo.
    if (conexiones.get(playerId) === conexion) conexiones.delete(playerId);
  }
}

export function emitirATodos(evento: string, datos: unknown): void {
  Array.from(conexiones.entries()).forEach(([playerId, conexion]) =>
    enviarSeguro(playerId, conexion, evento, datos)
  );
}

export function emitirAJugador(playerId: string, evento: string, datos: unknown): void {
  const conexion = conexiones.get(playerId);
  if (conexion) enviarSeguro(playerId, conexion, evento, datos);
}
