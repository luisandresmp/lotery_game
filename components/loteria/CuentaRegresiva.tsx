export default function CuentaRegresiva({ segundos }: { segundos: number }) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
    >
      <span
        key={segundos}
        className="animate-countdown-pulse text-9xl font-black text-casa-yellow drop-shadow-[0_4px_0_rgba(0,0,0,0.6)]"
      >
        {segundos}
      </span>
    </div>
  );
}
