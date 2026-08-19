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
      <span id="modo-switch-label" className="text-sm font-medium text-slate-600">
        Modo {esAutomatico ? "automático" : "manual"}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={esAutomatico}
        aria-labelledby="modo-switch-label"
        onClick={() => onCambiar(esAutomatico ? "manual" : "automatico")}
        className={`relative h-7 w-12 rounded-full transition-colors ${
          esAutomatico ? "bg-green-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-transform ${
            esAutomatico ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}
