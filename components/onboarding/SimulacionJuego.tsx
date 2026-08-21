"use client";

import Image from "next/image";
import { useState } from "react";

import Carton from "@/components/loteria/Carton";
import MesaSuperior from "@/components/loteria/MesaSuperior";
import { fraseAbueloAleatoria } from "@/lib/game/frasesAbuelo";
import type { CartonEnJuego } from "@/lib/game/types";

const CARTON_ID_EJEMPLO = 1;
const SIN_MARCAS = Array.from({ length: 16 }, () => false);

function marcarCeldas(indices: number[]): boolean[] {
  return SIN_MARCAS.map((_, celda) => indices.includes(celda));
}

const CARTON_PARCIAL: CartonEnJuego = {
  cartonId: CARTON_ID_EJEMPLO,
  marcas: marcarCeldas([0, 4]),
};

const CARTON_GANADOR: CartonEnJuego = {
  cartonId: CARTON_ID_EJEMPLO,
  marcas: marcarCeldas([0, 1, 2, 3]),
};

const SIN_ONMARCAR = () => {};

const TOTAL_PASOS = 4;

export default function SimulacionJuego({ onEntendido }: { onEntendido: () => void }) {
  const [paso, setPaso] = useState(0);
  const [fraseEjemplo] = useState(fraseAbueloAleatoria);

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <h2 className="text-xl font-black text-ink">Simulación rápida</h2>

      {paso === 0 && (
        <div className="flex flex-col items-center gap-3">
          <p className="text-ink/90">
            En la mesa superior van saliendo fichas, una por una, para todos los jugadores.
          </p>
          <MesaSuperior figurasCantadas={["chivo", "pez"]} />
        </div>
      )}

      {paso === 1 && (
        <div className="flex flex-col items-center gap-3">
          <p className="text-ink/90">
            Si esa ficha está en tu cartón, la marcás. Fijate cómo &ldquo;El Chivo&rdquo; y
            &ldquo;El Pez&rdquo; ya aparecen marcados en amarillo, porque ya salieron en la mesa.
          </p>
          <Carton cartonEnJuego={CARTON_PARCIAL} onMarcar={SIN_ONMARCAR} interactivo={false} />
        </div>
      )}

      {paso === 2 && (
        <div className="flex flex-col items-center gap-3">
          <p className="font-bold text-ink">
            🏆 ¡Así se gana! Completaste una fila entera con fichas ya cantadas.
          </p>
          <Carton cartonEnJuego={CARTON_GANADOR} onMarcar={SIN_ONMARCAR} interactivo={false} />
        </div>
      )}

      {paso === 3 && (
        <div className="flex flex-col items-center gap-3">
          <p className="text-ink/90">Y así se ve cuando no te tocó ganar esta vez:</p>
          <Image
            src="/abuelo_pierde.png"
            alt=""
            aria-hidden="true"
            width={271}
            height={299}
            className="h-36 w-auto"
          />
          <p className="max-w-xs italic text-ink/80">&ldquo;{fraseEjemplo}&rdquo;</p>
        </div>
      )}

      <div className="flex items-center gap-2" aria-hidden="true">
        {Array.from({ length: TOTAL_PASOS }, (_, i) => (
          <span
            key={i}
            className={`h-2 w-2 rounded-full ${i === paso ? "bg-acento" : "bg-wood-dark/30"}`}
          />
        ))}
      </div>

      <div className="flex gap-3">
        {paso > 0 && (
          <button
            type="button"
            onClick={() => setPaso((p) => p - 1)}
            className="rounded-lg border-2 border-wood-dark bg-parchment-dark px-5 py-2 font-bold uppercase text-ink hover:brightness-95"
          >
            Atrás
          </button>
        )}
        {paso < TOTAL_PASOS - 1 ? (
          <button
            type="button"
            onClick={() => setPaso((p) => p + 1)}
            className="rounded-lg border-2 border-wood-dark bg-acento px-5 py-2 font-bold uppercase text-parchment shadow-md hover:brightness-110"
          >
            Siguiente
          </button>
        ) : (
          <button
            type="button"
            onClick={onEntendido}
            className="rounded-lg border-2 border-wood-dark bg-casa-green px-5 py-2 font-bold uppercase text-parchment shadow-md hover:brightness-110"
          >
            ¡Entendido!
          </button>
        )}
      </div>
    </div>
  );
}
