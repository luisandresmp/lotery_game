import { memo } from "react";

import { obtenerCarton } from "@/lib/game/cartones";
import { figuras } from "@/lib/game/figuras";
import type { CartonEnJuego } from "@/lib/game/types";

function figuraPorId(figuraId: string) {
  return figuras.find((figura) => figura.id === figuraId);
}

function Carton({
  cartonEnJuego,
  onMarcar,
  interactivo = true,
}: {
  cartonEnJuego: CartonEnJuego;
  onMarcar: (cartonId: number, celda: number) => void;
  interactivo?: boolean;
}) {
  const cartonBase = obtenerCarton(cartonEnJuego.cartonId);
  if (!cartonBase) return null;

  return (
    <section
      aria-label={`Cartón ${cartonEnJuego.cartonId}`}
      className="w-fit rounded-lg border-4 border-wood-dark bg-wood p-2 shadow-md"
    >
      <h3 className="text-center text-sm font-black uppercase tracking-wide text-parchment">
        Cartón {cartonEnJuego.cartonId}
      </h3>
      <div className="mt-1 grid grid-cols-4 gap-1">
        {cartonBase.celdas.map((figuraId, celda) => {
          const figura = figuraPorId(figuraId);
          const marcada = cartonEnJuego.marcas[celda];
          return (
            <button
              key={celda}
              type="button"
              aria-label={figura?.nombre ?? figuraId}
              aria-pressed={marcada}
              disabled={!interactivo || marcada}
              onClick={() => onMarcar(cartonEnJuego.cartonId, celda)}
              className={`flex h-14 w-14 items-center justify-center rounded-md border-2 text-2xl ${
                marcada
                  ? "border-acento bg-casa-yellow"
                  : interactivo
                    ? "border-wood-dark bg-parchment hover:bg-parchment-dark"
                    : "border-wood-dark/50 bg-parchment/60"
              }`}
            >
              <span aria-hidden="true">{figura?.icono}</span>
              {marcada && <span className="sr-only"> (marcada)</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default memo(Carton);
