import { describe, expect, it } from "vitest";

import { anuncioQuienGano, nombresGanadores } from "../../../lib/game/ganadores";

describe("ganadores", () => {
  it("no anuncia a nadie si la partida terminó sin ganadores", () => {
    expect(anuncioQuienGano([])).toBeNull();
  });

  it("anuncia a un único ganador", () => {
    expect(anuncioQuienGano([{ jugadorId: "a", cartonId: 1, nombre: "Ana" }])).toBe("Ganó Ana.");
  });

  it("no repite a un jugador que ganó con dos cartones", () => {
    const ganadores = [
      { jugadorId: "a", cartonId: 1, nombre: "Ana" },
      { jugadorId: "a", cartonId: 2, nombre: "Ana" },
    ];
    expect(nombresGanadores(ganadores)).toEqual(["Ana"]);
    expect(anuncioQuienGano(ganadores)).toBe("Ganó Ana.");
  });

  it("anuncia un empate entre dos y entre tres", () => {
    const a = { jugadorId: "a", cartonId: 1, nombre: "Ana" };
    const b = { jugadorId: "b", cartonId: 2, nombre: "Beto" };
    const c = { jugadorId: "c", cartonId: 3, nombre: "Caro" };
    expect(anuncioQuienGano([a, b])).toBe("Ganaron Ana y Beto.");
    expect(anuncioQuienGano([a, b, c])).toBe("Ganaron Ana, Beto y Caro.");
  });
});
