import type { Modo } from "@/lib/game/types";

export default function ModoSwitch({
  modo,
  onCambiar,
}: {
  modo: Modo;
  onCambiar: (modo: Modo) => void;
}) {
  const esAutomatico = modo === "automatico";

  return (
    <div className="flex items-center gap-2">
      <span id="modo-switch-label" className="text-sm font-bold text-wood-dark">
        Modo {esAutomatico ? "automático" : "manual"}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={esAutomatico}
        aria-labelledby="modo-switch-label"
        onClick={() => onCambiar(esAutomatico ? "manual" : "automatico")}
        className={`relative h-7 w-12 rounded-full border-2 border-wood-dark transition-colors ${
          esAutomatico ? "bg-casa-green" : "bg-parchment-dark"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full border border-wood-dark bg-parchment transition-transform ${
            esAutomatico ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}
