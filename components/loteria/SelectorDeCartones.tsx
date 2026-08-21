import type { CartonOcupado } from "@/lib/game/types";

const IDS_CARTONES = Array.from({ length: 10 }, (_, i) => i + 1);

export default function SelectorDeCartones({
  creditos,
  cartonesSeleccionados,
  cartonesOcupados,
  onSeleccionar,
}: {
  creditos: number;
  cartonesSeleccionados: number[];
  cartonesOcupados: CartonOcupado[];
  onSeleccionar: (cartonId: number) => void;
}) {
  return (
    <section aria-label="Selección de cartones" className="w-full">
      <h2 className="text-sm font-bold uppercase tracking-wide text-wood-dark">
        Elige tus cartones — créditos disponibles: {creditos}
      </h2>
      <p className="text-xs text-wood-dark/70">
        Cada cartón es único en la sala: el primero en tomarlo se lo lleva.
      </p>
      <div className="mt-2 grid w-full grid-cols-2 gap-2 sm:grid-cols-5">
        {IDS_CARTONES.map((cartonId) => {
          const seleccionado = cartonesSeleccionados.includes(cartonId);
          const ocupadoPorOtro = cartonesOcupados.find(
            (o) => o.cartonId === cartonId && !seleccionado
          );
          const deshabilitado = !seleccionado && (creditos <= 0 || Boolean(ocupadoPorOtro));
          return (
            <button
              key={cartonId}
              type="button"
              aria-pressed={seleccionado}
              disabled={deshabilitado}
              onClick={() => onSeleccionar(cartonId)}
              title={ocupadoPorOtro ? `Tomado por ${ocupadoPorOtro.nombre}` : undefined}
              className={`flex h-16 w-full flex-col items-center justify-center gap-0.5 rounded-md border-2 px-1 py-1 text-sm font-bold ${
                seleccionado
                  ? "border-wood-dark bg-casa-green text-parchment"
                  : deshabilitado
                    ? "cursor-not-allowed border-wood-dark/40 bg-parchment-dark/60 text-ink/40"
                    : "border-wood-dark bg-casa-blue text-parchment hover:brightness-110"
              }`}
            >
              <span>Cartón {cartonId}</span>
              {ocupadoPorOtro && (
                <span className="w-full truncate text-center text-[10px] font-normal normal-case">
                  Tomado: {ocupadoPorOtro.nombre}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
