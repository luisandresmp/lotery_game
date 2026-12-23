/**
 * Configuración que depende del entorno.
 *
 * `PAGOS_REALES` queda apagado (por defecto) hasta tener licencia y cuenta de comercio: mientras
 * esté apagado, el juego sigue regalando créditos de prueba sin valor (2 de bienvenida y el piso
 * de 2 al empezar cada partida), igual que antes de tener cuentas. Con `PAGOS_REALES=true` esos
 * regalos se desactivan; la carga y el retiro con Binance Pay todavía no existen.
 */
export const CREDITOS_INICIALES = 2;

export function pagosRealesActivos(): boolean {
  return process.env.PAGOS_REALES === "true";
}

export function regalosDePruebaActivos(): boolean {
  return !pagosRealesActivos();
}
