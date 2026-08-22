export default function BotonVoz({
  activa,
  disponible,
  onAlternar,
}: {
  activa: boolean;
  disponible: boolean;
  onAlternar: () => void;
}) {
  if (!disponible) return null;

  return (
    <button
      type="button"
      onClick={onAlternar}
      aria-pressed={activa}
      aria-label={activa ? "Desactivar el cantador de voz" : "Activar el cantador de voz"}
      title={activa ? "Desactivar el cantador de voz" : "Activar el cantador de voz"}
      className={`fixed bottom-4 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full border-4 border-wood-dark text-2xl shadow-xl hover:brightness-110 ${
        activa ? "bg-casa-green text-parchment" : "bg-parchment text-wood-dark"
      }`}
    >
      <span aria-hidden="true">{activa ? "🔊" : "🔇"}</span>
    </button>
  );
}
