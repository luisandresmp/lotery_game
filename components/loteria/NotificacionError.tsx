"use client";

import { useEffect } from "react";

const DURACION_MS = 4000;

export default function NotificacionError({
  mensaje,
  onDesaparecer,
}: {
  mensaje: string | null;
  onDesaparecer: () => void;
}) {
  useEffect(() => {
    if (!mensaje) return;
    const id = setTimeout(onDesaparecer, DURACION_MS);
    return () => clearTimeout(id);
  }, [mensaje, onDesaparecer]);

  if (!mensaje) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="animate-pop-in fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-lg border-2 border-acento bg-parchment p-3 text-center font-medium text-acento shadow-xl"
    >
      {mensaje}
    </div>
  );
}
