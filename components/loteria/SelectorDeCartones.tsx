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
      <h2 className="text-sm font-bold uppercase tracking-wide text-wood-dark">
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
              className={`rounded-md border-2 px-4 py-2 font-bold ${
                seleccionado
                  ? "border-wood-dark bg-casa-green text-parchment"
                  : deshabilitado
                    ? "cursor-not-allowed border-wood-dark/40 bg-parchment-dark/60 text-ink/40"
                    : "border-wood-dark bg-casa-blue text-parchment hover:brightness-110"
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
