import { describe, expect, it } from "vitest";

import { figuras } from "../../../lib/game/figuras";
import { crearBolsa, sacarFigura } from "../../../lib/game/sorteo";

describe("sorteo", () => {
  it("crea una bolsa con todas las figuras del catálogo, sin repetidas", () => {
    const bolsa = crearBolsa();
    expect(bolsa.figurasRestantes).toHaveLength(figuras.length);
    expect(new Set(bolsa.figurasRestantes).size).toBe(figuras.length);
    expect(bolsa.figurasCantadas).toHaveLength(0);
  });

  it("nunca repite una figura al ir sacando de la bolsa", () => {
    const bolsa = crearBolsa();
    const cantadas: string[] = [];
    let figuraId = sacarFigura(bolsa);
    while (figuraId !== null) {
      cantadas.push(figuraId);
      figuraId = sacarFigura(bolsa);
    }
    expect(new Set(cantadas).size).toBe(cantadas.length);
  });

  it("agota toda la bolsa y luego devuelve null", () => {
    const bolsa = crearBolsa();
    for (let i = 0; i < figuras.length; i++) {
      expect(sacarFigura(bolsa)).not.toBeNull();
    }
    expect(bolsa.figurasRestantes).toHaveLength(0);
    expect(bolsa.figurasCantadas).toHaveLength(figuras.length);
    expect(sacarFigura(bolsa)).toBeNull();
  });
});
