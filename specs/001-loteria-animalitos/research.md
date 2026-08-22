# Research: Lotería Multijugador

## Decisión 1: Mecanismo de sincronización en tiempo real

**Decision**: Server-Sent Events (SSE) mediante un Route Handler de Next.js (`app/api/game/stream/route.ts`)
que devuelve un `ReadableStream`, consumido en el cliente con el `EventSource` nativo del navegador.

**Rationale**: Solo se necesita comunicación en un sentido servidor→cliente de alta frecuencia
(fichas cantadas, marcas automáticas, fin de partida); las acciones del jugador (seleccionar
cartón, marcar, cambiar modo) son eventos poco frecuentes que encajan bien en peticiones POST
normales. SSE resuelve exactamente ese patrón sin añadir dependencias ni un servidor custom,
cumpliendo el Principio I (Simplicidad) de la constitución. `EventSource` reconecta
automáticamente si se corta la conexión, lo que ayuda directamente con el edge case de
jugador desconectado (spec, Edge Cases).

**Alternatives considered**:
- **Socket.io**: comunicación bidireccional robusta, pero exige un servidor Node custom (no
  encaja de forma nativa con Route Handlers de Next.js) y una dependencia adicional pesada para
  un caso de uso que no necesita mensajes cliente→servidor de baja latencia.
- **Pusher / Ably**: resolverían la sincronización sin servidor propio, pero introducen una
  dependencia de un servicio externo de pago/cuenta, contrario al alcance hobby y a "sin
  dependencias externas no justificadas" del Principio I.
- **Supabase Realtime**: implicaría adoptar todo un backend (DB + auth + realtime) para una
  necesidad que es solo difusión de eventos; sobre-ingeniería para el alcance actual.
- **Polling por intervalos** (`setInterval` + `fetch`): la opción más simple de todas, pero para
  cumplir SC-002 (diferencia <1s entre jugadores) requeriría un polling muy frecuente,
  generando más carga de red que un stream SSE persistente.

## Decisión 2: Almacenamiento del estado de partida

**Decision**: Estado en memoria del proceso Node, anclado a `globalThis` (no solo a una variable
de módulo) en `lib/game/state.ts` y `lib/game/broadcast.ts`, sin base de datos.

**Nota de implementación**: una variable `let partida` a nivel de módulo no basta — en
`next dev`, cada Route Handler puede recompilarse como una instancia de módulo separada
(compilación on-demand / HMR), por lo que dos rutas distintas (`/join` y `/select-cards`, por
ejemplo) pueden terminar viendo copias independientes del "singleton" y perder de vista a los
jugadores ya unidos. Anclar el objeto a `globalThis` (el mismo patrón recomendado para el
cliente de Prisma en apps Next.js) garantiza una única instancia real por proceso,
independientemente de cuántas veces se reevalúe el módulo.

**Rationale**: La spec asume explícitamente que créditos y cartones seleccionados solo
necesitan persistir durante la sesión de uso actual (spec.md, Assumptions), y que la compra y
otorgamiento de créditos queda fuera de alcance de esta versión. No hay ningún requisito que
exija sobrevivir a un reinicio del servidor. Añadir una base de datos sería complejidad no
justificada por ningún requisito actual (Principio I).

**Alternatives considered**:
- **Redis**: permitiría compartir estado entre múltiples instancias del servidor, pero no hay
  ningún requisito de escalado horizontal en esta versión; se descarta por YAGNI.
- **Base de datos relacional/documental**: sería necesaria solo si se requiriera persistencia
  de créditos entre sesiones o cuentas de usuario, lo cual está explícitamente fuera de alcance.

## Decisión 3: Restricción de despliegue (proceso único)

**Decision**: La aplicación debe ejecutarse como un único proceso Node.js persistente (por
ejemplo `next start` en un solo contenedor/instancia), no en Edge Runtime ni en un despliegue
serverless con múltiples instancias concurrentes.

**Rationale**: Es la consecuencia directa de la Decisión 2. Si el estado vive en memoria de un
proceso y una plataforma serverless enruta distintas peticiones a instancias distintas, cada
instancia tendría su propia "sala" y los jugadores dejarían de ver el mismo sorteo — violando
directamente FR-006 (sincronización) y FR-013 (sala pública única). Documentar esto como
restricción explícita evita un bug de producción sorpresivo más adelante.

**Alternatives considered**:
- **Diseño stateless con store externo compartido** (Redis, etc.) para ser compatible con
  serverless multi-instancia: es la solución "correcta" a largo plazo, pero añade
  infraestructura no justificada por el alcance actual (hobby, sala única, pocos jugadores).
  Queda documentado como posible evolución futura, no como parte de esta versión.

## Decisión 4: Testing

**Decision**: Vitest para pruebas unitarias de la lógica pura en `lib/game/` (barajado sin
repetición en `sorteo.ts`, detección de patrón ganador en `victoria.ts`).

**Rationale**: La constitución recomienda (sin exigir) tests para "lógica de juego no trivial
(barajado, verificación de victoria)" — exactamente estas dos funciones. Al vivir en `lib/game/`
sin dependencias de React, se pueden probar como funciones puras sin necesidad de un entorno de
renderizado, manteniendo el setup de testing mínimo.

**Alternatives considered**:
- **Jest**: opción igualmente válida y muy extendida, pero Vitest tiene arranque más rápido y
  configuración más simple sobre un proyecto TypeScript/ESM moderno como este, sin necesitar
  transformadores adicionales.
- **Sin tests**: viable dado que la constitución no los exige, pero se descarta porque el
  barajado sin repetición y la detección de patrón ganador son exactamente el tipo de lógica
  donde un bug es difícil de notar a simple vista y afecta directamente la integridad del juego
  (SC-004: 0 falsos positivos/negativos en la detección de ganador).

## Decisión 5: Identificación de jugador sin sistema de cuentas

**Decision**: Cada navegador genera un identificador de cliente (UUID) al entrar por primera
vez, guardado en `sessionStorage`, y lo envía en cada petición (`join`, `select-cards`, `mark`,
`mode`) y al abrir la conexión SSE, para que el servidor asocie ese id con su saldo de créditos
y cartones dentro del estado en memoria de la sala.

**Rationale**: La spec asume explícitamente que no hay sistema de cuentas/autenticación
persistente (spec.md, Assumptions). `sessionStorage` alcanza porque solo se necesita identificar
al jugador durante su sesión de pestaña actual — no entre visitas futuras.

**Alternatives considered**:
- **Cookies de sesión + librería de auth** (NextAuth, etc.): resolvería lo mismo pero con mucha
  más superficie (login, persistencia entre pestañas/dispositivos) no requerida por la spec;
  se descarta por YAGNI.
- **IP del request como identificador**: poco fiable (NAT compartido entre varios jugadores en
  la misma red) y no distingue pestañas/dispositivos distintos del mismo jugador.

## Decisión 6: Asignación de cartones exclusivos sin turnos

**Decision**: "Primero en tomarlo, se lo lleva" en tiempo real, sin turnos ni cola de prioridad.
Cualquier jugador puede previsualizar cualquier cartón libre en cualquier momento mientras la
partida esté en `espera`; el servidor valida la exclusividad de forma síncrona en
`seleccionarCarton` (`lib/game/state.ts`) comprobando que ningún otro `Jugador` ya lo tenga, y
difunde el estado actualizado de disponibilidad a toda la sala por el evento SSE `sala_estado`.

**Rationale**: Node.js procesa las peticiones HTTP de un solo proceso de forma secuencial (no hay
paralelismo real dentro del singleton de `lib/game/state.ts`), así que dos jugadores no pueden
terminar "ganando" el mismo cartón aunque hagan clic en el mismo instante — el segundo pedido en
llegar al servidor simplemente ve que ya está ocupado y recibe `carton_ocupado`. Esto da
exclusividad correcta sin necesitar ningún mecanismo de turnos, temporizadores de "tu turno" o
manejo de jugadores que no eligen a tiempo — encaja con el Principio I (Simplicidad) y con que la
previsualización ya era, de por sí, una acción libre en cualquier momento (FR-002).

**Alternatives considered**:
- **Rondas/turnos por orden de llegada a la sala**: más "justo" en el papel, pero exige definir
  un orden total de jugadores, temporizadores por turno, qué pasa si alguien no elige a tiempo
  (¿se salta? ¿se cancela la ronda?), y una UI de "es tu turno" — complejidad significativa para
  un juego casual de sala pública única, sin que el producto la haya pedido.
- **Reserva temporal con expiración** (ej. "tenés 10s para confirmar o se libera"): resuelve el
  caso de alguien que previsualiza y se queda pensando, pero añade otro temporizador más al
  sistema (que ya tiene el del sorteo y el de la cuenta regresiva) por un problema menor; se
  descarta por ahora y queda como posible mejora futura si en la práctica genera fricción real.

## Decisión 7: Auto-descarte fijo en las notificaciones de error (trade-off de accesibilidad)

**Decision**: `components/loteria/NotificacionError.tsx` muestra el mensaje de error como un
toast flotante que se autodescarta a los 4000ms fijos, sin control para pausarlo o extenderlo.

**Rationale**: Antes de este componente, los errores quedaban pegados en pantalla para siempre
(un `clear_error` que nunca se disparaba) — el pedido explícito fue que "aparezca y luego
desaparezca". Un timer fijo es la solución más simple posible (Principio I) y resuelve el
problema real reportado.

**Trade-off aceptado, no resuelto**: 4 segundos fijos, sin pausa al pasar el mouse/foco ni forma
de reabrir el último error, es un riesgo real de accesibilidad (en la línea de WCAG 2.2.1 "Timing
Adjustable") para quien necesite más tiempo — lectura lenta, lectores de pantalla que recién
empiezan a anunciar el `role="alert"` cuando el usuario ya se distrajo, etc. Se acepta
conscientemente para esta versión de prueba porque los errores que dispara (`carton_ocupado`,
`figura_no_cantada`, `creditos_insuficientes`, etc.) no son bloqueantes ni destructivos — el
jugador simplemente reintenta la acción y ve el mismo tipo de error si vuelve a aplicar.

**Alternatives considered**:
- **Pausar el timer con `onMouseEnter`/`onFocus`**: mitiga el problema para quien pueda
  interactuar con el toast antes de que desaparezca, pero no ayuda a lectores de pantalla que no
  llegan a tiempo a menos que también se enganche `aria-live` con cuidado extra; queda como
  mejora candidata si en el uso real resulta molesto.
- **Sin auto-descarte, con botón "Cerrar" manual**: más accesible en el sentido estricto, pero
  vuelve a requerir una acción del jugador para algo que hoy se resuelve solo — se descarta
  porque el pedido explícito fue justamente evitar que quedara "fijo" en pantalla.

## Decisión 8: Catálogo más grande + mezclado sembrado por cartón (menos cartones "ganadores fijos")

**Decision**: Se amplió `lib/game/figuras.ts` de 20 a 56 figuras (agregando frutas, vegetales,
partes del cuerpo, utensilios de cocina, prendas de vestir, electrónicos y más animales/cosas de
la casa), y `lib/game/cartones.ts` cambió de generar los 10 cartones por **rotación simple** de
esa lista a un **mezclado (Fisher-Yates) con PRNG sembrado por el índice del cartón**
(`mulberry32`, semilla = `id` del cartón). Sigue siendo 100% determinista — los mismos 10
cartones de siempre, sin aleatoriedad real ni entre partidas ni entre reinicios del servidor.

**Rationale**: El producto reportó jugando en real que "siempre ganan los mismos cartones".
Causa raíz: con la rotación simple (`offset = índice * 3`), dos cartones vecinos compartían
hasta 13 de sus 16 figuras — estaban altamente correlacionados, así que tendían a completar
patrones casi al mismo tiempo y de forma predecible entre partidas. Medido antes/después con un
script puntual: solapamiento promedio entre pares de cartones bajó de ~13/16 (81%) a **4.6/16
(~29%)** tras el cambio. Más figuras en el catálogo + mezclado independiente por cartón hace que
cada cartón tenga una "huella" de figuras mucho más propia, sin tocar la lógica de sorteo ni de
detección de victoria.

**Alternatives considered**:
- **Solo agregar más figuras, sin tocar la rotación**: habría ayudado un poco (el offset fijo de
  3 sobre una lista más larga reduce el overlap proporcionalmente), pero mucho menos que un
  mezclado independiente — cartones consecutivos seguirían compartiendo un bloque grande y
  contiguo de figuras.
- **Cartones verdaderamente aleatorios en cada arranque del servidor**: contradice FR-001 ("10
  cartones predefinidos, siempre iguales entre partidas") — se descarta, la exclusividad de
  cartones (FR-024) y la previsualización dependen de que el catálogo de 10 sea estable.
