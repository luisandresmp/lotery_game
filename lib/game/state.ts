import { randomUUID } from "node:crypto";

import { emitirAJugador, emitirATodos } from "./broadcast";
import { obtenerCarton } from "./cartones";
import { crearBolsa, sacarFigura } from "./sorteo";
import type { CartonEnJuego, CartonOcupado, Ganador, Jugador, JugadorSala, Modo, Partida } from "./types";
import { cartonGano } from "./victoria";

const CREDITOS_INICIALES = 2;
const INTERVALO_SORTEO_MS = 4000;

function crearPartida(): Partida {
  return {
    id: randomUUID(),
    estado: "espera",
    jugadores: [],
    bolsa: { figurasRestantes: [], figurasCantadas: [] },
    intervaloSorteoMs: INTERVALO_SORTEO_MS,
    ganadores: [],
    premioTotal: 0,
    premioPorGanador: 0,
  };
}

interface EstadoGlobalJuego {
  partida: Partida;
  temporizadorId: ReturnType<typeof setInterval> | null;
  cuentaRegresivaActiva: boolean;
}

// Anclado a globalThis: en `next dev`, cada Route Handler puede recompilarse como una
// instancia de módulo separada (HMR/on-demand compilation), lo que rompería un singleton
// basado solo en una variable de módulo — `partida` dejaría de ser realmente compartida
// entre /join, /select-cards, /mark, etc. globalThis sí persiste entre esas instancias
// dentro del mismo proceso Node (ver research.md, Decisión 2/3).
declare global {
  // eslint-disable-next-line no-var
  var __loteriaEstadoGlobal: EstadoGlobalJuego | undefined;
}

const estadoGlobal: EstadoGlobalJuego = globalThis.__loteriaEstadoGlobal ?? {
  partida: crearPartida(),
  temporizadorId: null,
  cuentaRegresivaActiva: false,
};
globalThis.__loteriaEstadoGlobal = estadoGlobal;

const partida = estadoGlobal.partida;

export function obtenerPartida(): Partida {
  return partida;
}

export function obtenerJugador(playerId: string): Jugador | undefined {
  return partida.jugadores.find((jugador) => jugador.id === playerId);
}

export function unirseJugador(playerIdExistente: string | null): Jugador {
  const existente = playerIdExistente ? obtenerJugador(playerIdExistente) : undefined;
  if (existente) {
    return existente;
  }
  const jugador: Jugador = {
    id: playerIdExistente ?? randomUUID(),
    nombre: null,
    creditos: CREDITOS_INICIALES,
    modo: "manual",
    cartones: [],
    cartonesPrevisualizados: [],
    listo: false,
    conectado: false,
  };
  partida.jugadores.push(jugador);
  return jugador;
}

export function marcarConectado(playerId: string, conectado: boolean): void {
  const jugador = obtenerJugador(playerId);
  if (jugador) {
    jugador.conectado = conectado;
  }
}

const NOMBRE_MAX_LARGO = 20;

export function obtenerRosterSala(): JugadorSala[] {
  return partida.jugadores
    .filter((jugador): jugador is Jugador & { nombre: string } => Boolean(jugador.nombre))
    .map((jugador) => ({
      id: jugador.id,
      nombre: jugador.nombre,
      cantidadCartones: jugador.cartonesPrevisualizados.length + jugador.cartones.length,
      listo: jugador.listo,
    }));
}

/**
 * Los 10 cartones son un recurso exclusivo de la sala: ningún cartón puede estar
 * previsualizado ni comprometido por más de un jugador a la vez (pedido explícito del
 * producto). "Ocupado" es la unión de previsualizados + comprometidos de todos los jugadores.
 */
export function obtenerCartonesOcupados(): CartonOcupado[] {
  const ocupados: CartonOcupado[] = [];
  for (const jugador of partida.jugadores) {
    const nombre = jugador.nombre ?? "Alguien";
    const idsOcupados = [
      ...jugador.cartonesPrevisualizados,
      ...jugador.cartones.map((c) => c.cartonId),
    ];
    for (const cartonId of idsOcupados) {
      ocupados.push({ cartonId, jugadorId: jugador.id, nombre });
    }
  }
  return ocupados;
}

function emitirEstadoSala(): void {
  emitirATodos("sala_estado", {
    jugadores: obtenerRosterSala(),
    cartonesOcupados: obtenerCartonesOcupados(),
  });
}

/**
 * Registro "soft" del nombre del jugador: vive únicamente en memoria del servidor (mismo
 * singleton que el resto de la partida, ver Decisión 2 en research.md), no en una base de
 * datos — solo sirve para mostrar quién más está jugando en la sala (FR-020).
 */
export function asignarNombre(playerId: string, nombre: string): { ok: boolean } {
  const jugador = obtenerJugador(playerId);
  const nombreLimpio = nombre.trim().slice(0, NOMBRE_MAX_LARGO);
  if (!jugador || !nombreLimpio) {
    return { ok: false };
  }
  jugador.nombre = nombreLimpio;
  emitirEstadoSala();
  return { ok: true };
}

type ResultadoSeleccion =
  | { ok: true; jugador: Jugador }
  | { ok: false; error: "creditos_insuficientes" | "carton_invalido" | "carton_ocupado" };

function cartonOcupadoPorOtro(playerId: string, cartonId: number): boolean {
  return partida.jugadores.some(
    (otro) =>
      otro.id !== playerId &&
      (otro.cartonesPrevisualizados.includes(cartonId) ||
        otro.cartones.some((c) => c.cartonId === cartonId))
  );
}

/**
 * Previsualizar/quitar un cartón es gratis y libremente reversible mientras la partida está
 * en "espera" — no descuenta créditos ni compromete el cartón todavía. El descuento real
 * ocurre recién en `iniciarSorteo`, cuando se convierte la previsualización en cartones en
 * juego (ver FR-004/FR-017 en spec.md).
 *
 * Los cartones son exclusivos de la sala (pedido explícito del producto): no hay turnos ni
 * cola — es "primero en tomarlo, se lo lleva" en tiempo real. Como el servidor procesa un
 * pedido a la vez, dos jugadores no pueden quedarse con el mismo cartón aunque hagan clic al
 * mismo tiempo: el segundo pedido en llegar recibe `carton_ocupado`.
 */
export function seleccionarCarton(
  playerId: string,
  cartonId: number,
  accion: "seleccionar" | "deseleccionar"
): ResultadoSeleccion {
  const jugador = obtenerJugador(playerId);
  const cartonBase = obtenerCarton(cartonId);
  if (!jugador || !cartonBase) {
    return { ok: false, error: "carton_invalido" };
  }

  if (accion === "deseleccionar") {
    jugador.cartonesPrevisualizados = jugador.cartonesPrevisualizados.filter(
      (id) => id !== cartonId
    );
    jugador.listo = false;
    emitirEstadoSala();
    return { ok: true, jugador };
  }

  const yaPrevisualizado = jugador.cartonesPrevisualizados.includes(cartonId);
  if (yaPrevisualizado) {
    return { ok: true, jugador };
  }
  if (jugador.cartonesPrevisualizados.length >= jugador.creditos) {
    return { ok: false, error: "creditos_insuficientes" };
  }
  if (cartonOcupadoPorOtro(playerId, cartonId)) {
    return { ok: false, error: "carton_ocupado" };
  }

  jugador.cartonesPrevisualizados.push(cartonId);
  jugador.listo = false;
  emitirEstadoSala();
  return { ok: true, jugador };
}

function jugadoresParticipantes(): Jugador[] {
  return partida.jugadores.filter((j) => j.cartonesPrevisualizados.length > 0);
}

type ResultadoListo =
  | { ok: true; listo: boolean; listos: number; totalParticipantes: number }
  | { ok: false; error: "sin_cartones_seleccionados" | "partida_no_en_espera" };

/**
 * Ya no arranca el sorteo cualquier jugador con solo darle a un botón — ahora es "todos
 * listos": cada jugador que previsualizó al menos un cartón marca que está listo, y el sorteo
 * arranca solo (automáticamente, sin un último clic extra de nadie) en cuanto TODOS los
 * participantes de esa ronda están listos. Un jugador que cambia su previsualización (agrega o
 * quita un cartón) queda "no listo" de nuevo — ver seleccionarCarton — para no arrancar con una
 * elección vieja que ya no refleja lo que tiene elegido.
 */
export function marcarListo(playerId: string, listo: boolean): ResultadoListo {
  if (partida.estado !== "espera" || estadoGlobal.cuentaRegresivaActiva) {
    return { ok: false, error: "partida_no_en_espera" };
  }
  const jugador = obtenerJugador(playerId);
  if (!jugador || jugador.cartonesPrevisualizados.length === 0) {
    return { ok: false, error: "sin_cartones_seleccionados" };
  }

  jugador.listo = listo;
  emitirEstadoSala();

  const participantes = jugadoresParticipantes();
  const listos = participantes.filter((j) => j.listo).length;

  if (listo && participantes.length > 0 && participantes.every((j) => j.listo)) {
    comenzarSorteoAhora();
  }

  return { ok: true, listo: jugador.listo, listos, totalParticipantes: participantes.length };
}

function comenzarSorteoAhora(): void {
  for (const jugador of partida.jugadores) {
    for (const cartonId of jugador.cartonesPrevisualizados) {
      const cartonBase = obtenerCarton(cartonId);
      if (!cartonBase) continue;
      jugador.creditos -= 1;
      const nuevoCarton: CartonEnJuego = {
        cartonId,
        marcas: Array.from({ length: cartonBase.celdas.length }, () => false),
      };
      jugador.cartones.push(nuevoCarton);
    }
    jugador.cartonesPrevisualizados = [];
    jugador.listo = false;
    emitirAJugador(jugador.id, "cartones_confirmados", {
      creditos: jugador.creditos,
      cartonesSeleccionados: jugador.cartones.map((c) => c.cartonId),
    });
  }
  emitirEstadoSala();

  estadoGlobal.cuentaRegresivaActiva = true;
  emitirCuentaRegresiva(3);
}

function emitirCuentaRegresiva(segundosRestantes: number): void {
  emitirATodos("cuenta_regresiva", { segundos: segundosRestantes });
  setTimeout(() => {
    if (segundosRestantes > 1) {
      emitirCuentaRegresiva(segundosRestantes - 1);
    } else {
      estadoGlobal.cuentaRegresivaActiva = false;
      iniciarPartida();
    }
  }, 1000);
}

type ResultadoModo = { ok: true } | { ok: false; error: "partida_no_en_espera" };

/**
 * El modo (manual/automático) solo se puede elegir antes de que arranque el sorteo — una vez
 * en curso, cambiar de modo a mitad de partida sería confuso para el resto de la sala, que no
 * vería reflejado ese cambio de forma predecible. Se valida acá, no solo ocultando el control
 * en la UI, para que la regla se cumpla incluso si alguien llama la ruta directo (FR-009).
 */
export function cambiarModo(playerId: string, modo: Modo): ResultadoModo {
  if (partida.estado !== "espera") {
    return { ok: false, error: "partida_no_en_espera" };
  }
  const jugador = obtenerJugador(playerId);
  if (jugador) {
    jugador.modo = modo;
  }
  return { ok: true };
}

type ResultadoMarca =
  | { ok: true; celda: number }
  | { ok: false; error: "figura_no_cantada" | "carton_invalido" | "partida_no_en_curso" };

export function marcarManual(playerId: string, cartonId: number, celda: number): ResultadoMarca {
  if (partida.estado !== "en_curso") {
    return { ok: false, error: "partida_no_en_curso" };
  }
  const jugador = obtenerJugador(playerId);
  const cartonEnJuego = jugador?.cartones.find((c) => c.cartonId === cartonId);
  const cartonBase = obtenerCarton(cartonId);
  if (!jugador || !cartonEnJuego || !cartonBase) {
    return { ok: false, error: "carton_invalido" };
  }

  const figuraId = cartonBase.celdas[celda];
  if (!figuraId || !partida.bolsa.figurasCantadas.includes(figuraId)) {
    return { ok: false, error: "figura_no_cantada" };
  }

  cartonEnJuego.marcas[celda] = true;
  emitirAJugador(playerId, "marca_actualizada", { cartonId, celda, marcada: true });

  if (cartonGano(cartonEnJuego.marcas)) {
    finalizarPartida([{ jugadorId: playerId, cartonId }]);
  }

  return { ok: true, celda };
}

type ResultadoReinicio = { ok: true } | { ok: false; error: "partida_no_finalizada" };

export function reiniciarPartida(): ResultadoReinicio {
  if (partida.estado !== "finalizada") {
    return { ok: false, error: "partida_no_finalizada" };
  }
  partida.estado = "espera";
  partida.bolsa = { figurasRestantes: [], figurasCantadas: [] };
  partida.ganadores = [];
  partida.premioTotal = 0;
  partida.premioPorGanador = 0;
  for (const jugador of partida.jugadores) {
    // Versión de prueba: el saldo nunca baja de 2 créditos al empezar una partida nueva (para
    // siempre poder seguir jugando, ver FR-015), pero los créditos ganados en la partida
    // anterior (FR-026) NO se pierden si el jugador quedó con más de 2 — antes se pisaban
    // siempre a 2, lo que habría vaciado cualquier premio apenas terminada la partida.
    jugador.creditos = Math.max(jugador.creditos, CREDITOS_INICIALES);
    jugador.cartones = [];
    jugador.cartonesPrevisualizados = [];
    jugador.listo = false;
    emitirAJugador(jugador.id, "creditos_actualizados", { creditos: jugador.creditos });
  }
  emitirATodos("partida_estado", { estado: "espera" });
  emitirEstadoSala();
  return { ok: true };
}

function iniciarPartida(): void {
  partida.estado = "en_curso";
  partida.bolsa = crearBolsa();
  partida.ganadores = [];
  emitirATodos("partida_estado", { estado: "en_curso" });
  estadoGlobal.temporizadorId = setInterval(tickSorteo, partida.intervaloSorteoMs);
}

function detenerTemporizador(): void {
  if (estadoGlobal.temporizadorId !== null) {
    clearInterval(estadoGlobal.temporizadorId);
    estadoGlobal.temporizadorId = null;
  }
}

/**
 * El pozo de una partida es la cantidad total de cartones en juego entre todos los jugadores
 * (1 cartón = 1 crédito ya gastado al comenzar el sorteo, ver iniciarSorteo). El o los
 * ganadores se reparten ese pozo en partes iguales (división entera); si no divide exacto, la
 * diferencia queda sin repartir — no hay una cuenta "banca" real en esta versión, ese resto
 * simplemente no se asigna a nadie (pedido explícito del producto: "la casa se queda con la
 * diferencia"). Si nadie gana (bolsa agotada), no hay premio que repartir.
 */
function finalizarPartida(ganadores: Ganador[]): void {
  partida.estado = "finalizada";
  partida.ganadores = ganadores;
  detenerTemporizador();

  let premioTotal = 0;
  let premioPorGanador = 0;
  if (ganadores.length > 0) {
    premioTotal = partida.jugadores.reduce((total, j) => total + j.cartones.length, 0);
    const jugadoresGanadoresUnicos = Array.from(new Set(ganadores.map((g) => g.jugadorId)));
    premioPorGanador = Math.floor(premioTotal / jugadoresGanadoresUnicos.length);
    if (premioPorGanador > 0) {
      for (const jugadorId of jugadoresGanadoresUnicos) {
        const jugador = obtenerJugador(jugadorId);
        if (jugador) {
          jugador.creditos += premioPorGanador;
          emitirAJugador(jugadorId, "creditos_actualizados", { creditos: jugador.creditos });
        }
      }
    }
  }
  partida.premioTotal = premioTotal;
  partida.premioPorGanador = premioPorGanador;

  emitirATodos("partida_finalizada", { ganadores, premioTotal, premioPorGanador });
}

function tickSorteo(): void {
  if (partida.estado !== "en_curso") {
    detenerTemporizador();
    return;
  }

  const figuraId = sacarFigura(partida.bolsa);
  if (figuraId === null) {
    finalizarPartida([]);
    return;
  }

  emitirATodos("ficha_cantada", {
    figuraId,
    totalCantadas: partida.bolsa.figurasCantadas.length,
  });

  for (const jugador of partida.jugadores) {
    if (jugador.modo !== "automatico") {
      continue;
    }
    for (const cartonEnJuego of jugador.cartones) {
      const cartonBase = obtenerCarton(cartonEnJuego.cartonId);
      const indice = cartonBase?.celdas.indexOf(figuraId) ?? -1;
      if (indice !== -1 && !cartonEnJuego.marcas[indice]) {
        cartonEnJuego.marcas[indice] = true;
        emitirAJugador(jugador.id, "marca_actualizada", {
          cartonId: cartonEnJuego.cartonId,
          celda: indice,
          marcada: true,
        });
      }
    }
  }

  const ganadoresEsteTick: Ganador[] = [];
  for (const jugador of partida.jugadores) {
    for (const cartonEnJuego of jugador.cartones) {
      if (cartonGano(cartonEnJuego.marcas)) {
        ganadoresEsteTick.push({ jugadorId: jugador.id, cartonId: cartonEnJuego.cartonId });
      }
    }
  }
  if (ganadoresEsteTick.length > 0) {
    finalizarPartida(ganadoresEsteTick);
  }
}

export function estadoInicialParaJugador(playerId: string) {
  const jugador = unirseJugador(playerId);
  return {
    creditos: jugador.creditos,
    cartones: jugador.cartones,
    cartonesPrevisualizados: jugador.cartonesPrevisualizados,
    figurasCantadas: partida.bolsa.figurasCantadas,
    partidaEstado: partida.estado,
    modo: jugador.modo,
    ganadores: partida.estado === "finalizada" ? partida.ganadores : [],
    premioTotal: partida.estado === "finalizada" ? partida.premioTotal : 0,
    premioPorGanador: partida.estado === "finalizada" ? partida.premioPorGanador : 0,
    salaJugadores: obtenerRosterSala(),
    cartonesOcupados: obtenerCartonesOcupados(),
  };
}
