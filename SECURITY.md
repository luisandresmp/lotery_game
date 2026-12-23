# Seguridad

## Modelo de amenaza
Sala pública única, sin cuentas ni base de datos; el estado vive en memoria de un único proceso
Node. El `playerId` es un **secreto de portador** que solo emite el servidor y que viaja
únicamente en la cookie `lot_pid` (`HttpOnly; SameSite=Strict; Path=/api/game`, `Secure` bajo
HTTPS): ni JavaScript, ni la URL, ni el cuerpo lo ven. El resto de jugadores solo ven `publicId`.

## Controles implementados
- `playerId` generado solo por el servidor (UUID v4) y entregado por cookie HttpOnly; ids
  enviados en el cuerpo o la query se ignoran.
- Una sola conexión SSE por jugador: abrir la sala en otra pestaña cierra la anterior
  (evento `sesion_reemplazada`, sin bucle de reconexión).
- Roster, cartones ocupados y ganadores usan `publicId` (antes difundían el secreto a todos).
- Todas las rutas POST: same-origin (Origin/Sec-Fetch-Site), `Content-Type: application/json`,
  cuerpo ≤ 2 KB, validación de tipos/enteros, rate limit por IP y por jugador.
- `/restart` exige jugador válido; `/stream` ya no crea jugadores y exige haber hecho `/join`.
- Límites: 40 jugadores, 100 conexiones SSE, purga de desconectados (>10 min, fuera de partida).
- SSE: un fallo en un stream no interrumpe el reparto ni el sorteo; heartbeat; una recarga de
  pestaña ya no marca al jugador como desconectado.
- Nombres: sin caracteres de control/bidi, máx. 20 caracteres (puntos de código).
- Cabeceras: CSP (producción), X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy,
  COOP, HSTS; sin `X-Powered-By`.

## Riesgos conocidos
- Dependencias: Next 15.5.31 / React 19 sin avisos en `npm audit --omit=dev` para Next.
  Quedan avisos de `postcss`/`source-map-js` (build-time, anidados en Next) y de herramientas de
  desarrollo (vitest/vite). Revisar `npm audit` periódicamente.
- Rate limit por IP depende de `X-Forwarded-For`: solo es fiable detrás de un proxy de
  confianza que lo sobrescriba. Sin proxy, un atacante puede falsearlo.
- Un mismo navegador = un jugador (la cookie se comparte entre pestañas). Para probar con varios
  jugadores usa navegadores/perfiles distintos o ventanas de incógnito.
- Griefing: un jugador conectado con nombre que nunca marca "listo" retiene el arranque de la
  partida; falta un timeout de inactividad.
- Instancia única en memoria: sin persistencia ni escalado horizontal.
