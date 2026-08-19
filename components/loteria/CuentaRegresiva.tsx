export default function CuentaRegresiva({ segundos }: { segundos: number }) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
    >
      <span
        key={segundos}
        className="animate-countdown-pulse text-9xl font-black text-white"
      >
        {segundos}
      </span>
    </div>
  );
}
