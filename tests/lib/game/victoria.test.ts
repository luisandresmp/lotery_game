import { describe, expect, it } from "vitest";

import { cartonGano } from "../../../lib/game/victoria";

function marcasVacias(): boolean[] {
  return Array.from({ length: 16 }, () => false);
}

describe("victoria", () => {
  it("no gana un cartón sin ningún patrón completo", () => {
    const marcas = marcasVacias();
    marcas[0] = true;
    marcas[1] = true;
    marcas[5] = true;
    expect(cartonGano(marcas)).toBe(false);
  });

  it("gana con una fila completa", () => {
    const marcas = marcasVacias();
    [4, 5, 6, 7].forEach((i) => (marcas[i] = true));
    expect(cartonGano(marcas)).toBe(true);
  });

  it("gana con una columna completa", () => {
    const marcas = marcasVacias();
    [1, 5, 9, 13].forEach((i) => (marcas[i] = true));
    expect(cartonGano(marcas)).toBe(true);
  });

  it("gana con la diagonal principal", () => {
    const marcas = marcasVacias();
    [0, 5, 10, 15].forEach((i) => (marcas[i] = true));
    expect(cartonGano(marcas)).toBe(true);
  });

  it("gana con la diagonal secundaria", () => {
    const marcas = marcasVacias();
    [3, 6, 9, 12].forEach((i) => (marcas[i] = true));
    expect(cartonGano(marcas)).toBe(true);
  });

  it("detecta un empate: dos cartones distintos ganan con el mismo set de marcas", () => {
    const marcasJugadorA = marcasVacias();
    const marcasJugadorB = marcasVacias();
    [8, 9, 10, 11].forEach((i) => {
      marcasJugadorA[i] = true;
      marcasJugadorB[i] = true;
    });
    expect(cartonGano(marcasJugadorA)).toBe(true);
    expect(cartonGano(marcasJugadorB)).toBe(true);
  });
});
