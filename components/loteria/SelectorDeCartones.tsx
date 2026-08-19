const IDS_CARTONES = Array.from({ length: 10 }, (_, i) => i + 1);

export default function SelectorDeCartones({
  creditos,
  cartonesSeleccionados,
  onSeleccionar,
}: {
  creditos: number;
  cartonesSeleccionados: number[];
  onSeleccionar: (cartonId: number) => void;
}) {
  return (
    <section aria-label="Selección de cartones" className="w-full">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Elige tus cartones — créditos disponibles: {creditos}
      </h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {IDS_CARTONES.map((cartonId) => {
          const seleccionado = cartonesSeleccionados.includes(cartonId);
          const deshabilitado = !seleccionado && creditos <= 0;
          return (
            <button
              key={cartonId}
              type="button"
              aria-pressed={seleccionado}
              disabled={deshabilitado}
              onClick={() => onSeleccionar(cartonId)}
              className={`rounded-md px-4 py-2 font-medium ${
                seleccionado
                  ? "bg-green-600 text-white"
                  : deshabilitado
                    ? "cursor-not-allowed bg-slate-100 text-slate-400"
                    : "bg-blue-600 text-white hover:bg-blue-700"
              }`}
            >
              Cartón {cartonId}
            </button>
          );
        })}
      </div>
    </section>
  );
}
