import { figuras } from "./figuras";
import type { BolsaDeFichas } from "./types";

export function barajarFiguras(): string[] {
  const ids = figuras.map((figura) => figura.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

export function crearBolsa(): BolsaDeFichas {
  return { figurasRestantes: barajarFiguras(), figurasCantadas: [] };
}

export function sacarFigura(bolsa: BolsaDeFichas): string | null {
  if (bolsa.figurasRestantes.length === 0) {
    return null;
  }
  const [figuraId, ...resto] = bolsa.figurasRestantes;
  bolsa.figurasRestantes = resto;
  bolsa.figurasCantadas = [...bolsa.figurasCantadas, figuraId];
  return figuraId;
}
