"use client";

import { useState } from "react";

import MensajeCreditos from "@/components/onboarding/MensajeCreditos";
import PantallaBienvenida from "@/components/onboarding/PantallaBienvenida";
import PantallaReglas from "@/components/onboarding/PantallaReglas";
import SimulacionJuego from "@/components/onboarding/SimulacionJuego";

type Paso = "bienvenida" | "reglas" | "simulacion" | "creditos";

export default function Onboarding({
  playerId,
  onRegistrarNombre,
  onCompletado,
}: {
  playerId: string | null;
  onRegistrarNombre: (nombre: string) => Promise<void>;
  onCompletado: () => void;
}) {
  const [paso, setPaso] = useState<Paso>("bienvenida");
  const [enviandoNombre, setEnviandoNombre] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl border-4 border-wood-dark bg-parchment p-6 shadow-xl">
        {paso === "bienvenida" && (
          <PantallaBienvenida
            cargando={enviandoNombre || !playerId}
            onContinuar={async (nombre) => {
              setEnviandoNombre(true);
              await onRegistrarNombre(nombre);
              setEnviandoNombre(false);
              setPaso("reglas");
            }}
          />
        )}
        {paso === "reglas" && <PantallaReglas onSiguiente={() => setPaso("simulacion")} />}
        {paso === "simulacion" && (
          <SimulacionJuego onEntendido={() => setPaso("creditos")} />
        )}
        {paso === "creditos" && <MensajeCreditos onContinuar={onCompletado} />}
      </div>
    </div>
  );
}
