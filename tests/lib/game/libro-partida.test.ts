import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { fijarAlmacen, obtenerAlmacen } from "@/lib/db";
import { AlmacenEnMemoria } from "@/lib/db/memoria";
import { esperarAnotaciones } from "@/lib/game/libro";
import {
  asignarNombre,
  cambiarModo,
  marcarConectado,
  marcarListo,
  obtenerPartida,
  reiniciarPartida,
  seleccionarCarton,
  unirseJugador,
} from "@/lib/game/state";

/** Una partida completa entre dos cuentas deja el libro igual que los saldos en memoria. */
describe("la partida anota sus créditos en el libro", () => {
  beforeAll(() => {
    vi.useFakeTimers();
    fijarAlmacen(new AlmacenEnMemoria());
    delete process.env.PAGOS_REALES;
  });
  afterAll(() => {
    vi.useRealTimers();
    fijarAlmacen(undefined);
  });

  it("descuenta cartones, paga el premio y recarga de prueba al reiniciar", async () => {
    const almacen = obtenerAlmacen();
    const cuentas = [];
    for (const usuario of ["ana", "beto"]) {
      const u = await almacen.crearUsuario({ usuario, hashClave: "h" });
      await almacen.anotarMovimiento({ usuarioId: u.id, monto: 2, motivo: "regalo_bienvenida", referencia: u.id });
      cuentas.push(u);
    }

    const jugadores = cuentas.map((u) => unirseJugador({ usuarioId: u.id, nombre: null, saldo: 2 })!);
    // La misma cuenta no crea un segundo jugador.
    expect(unirseJugador({ usuarioId: cuentas[0].id, nombre: null, saldo: 99 })).toBe(jugadores[0]);

    jugadores.forEach((j, i) => {
      asignarNombre(j.id, i === 0 ? "Ana" : "Beto");
      marcarConectado(j.id, true);
      cambiarModo(j.id, "automatico");
    });
    expect(seleccionarCarton(jugadores[0].id, 1, "seleccionar").ok).toBe(true);
    expect(seleccionarCarton(jugadores[1].id, 2, "seleccionar").ok).toBe(true);
    const partidaJugada = obtenerPartida().id;
    marcarListo(jugadores[0].id, true);
    marcarListo(jugadores[1].id, true);

    // Cuenta regresiva (3 s) y sorteo cada 4 s hasta que alguien gana o se acaba la bolsa.
    for (let i = 0; i < 200 && obtenerPartida().estado !== "finalizada"; i++) {
      vi.advanceTimersByTime(4000);
    }
    expect(obtenerPartida().estado).toBe("finalizada");
    await esperarAnotaciones();

    for (const [i, u] of cuentas.entries()) {
      const motivos = (await almacen.movimientos(u.id)).map((m) => `${m.motivo}:${m.referencia}`);
      expect(motivos).toContain(`carton:${partidaJugada}:${i + 1}`);
      expect(await almacen.saldo(u.id)).toBe(jugadores[i].creditos);
    }
    // El nombre elegido en la sala queda guardado en la cuenta.
    expect((await almacen.buscarUsuarioPorId(cuentas[0].id))?.nombre).toBe("Ana");

    expect(reiniciarPartida(jugadores[0].id).ok).toBe(true);
    expect(obtenerPartida().id).not.toBe(partidaJugada);
    await esperarAnotaciones();
    for (const [i, u] of cuentas.entries()) {
      expect(jugadores[i].creditos).toBeGreaterThanOrEqual(2);
      expect(await almacen.saldo(u.id)).toBe(jugadores[i].creditos);
    }
  });
});
