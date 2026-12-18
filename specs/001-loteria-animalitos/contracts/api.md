# API Contract: Lotería Multijugador

Rutas internas del propio frontend (Next.js Route Handlers bajo `app/api/game/`). No es una API
pública de terceros; el contrato existe para que UI y servidor evolucionen sin romperse entre sí
y para poder escribir tasks concretas en el Phase 2.

Todas las rutas (excepto `stream`) devuelven JSON. Todas requieren `playerId` (el UUID de
cliente, ver research.md Decisión 5) salvo `join`, que lo crea.

> **Actualización de seguridad (ver [SECURITY.md](../../../SECURITY.md))**: el `playerId` ya NO
> viaja en cuerpos ni en la query. Lo emite el servidor en `join` mediante la cookie
> `lot_pid` (`HttpOnly; SameSite=Strict`) y el cliente solo recibe un `publicId` no secreto
> (usado en roster y ganadores). `stream` y todas las rutas POST leen la cookie; los campos
> `playerId` descritos abajo son históricos. Los POST exigen `Content-Type: application/json`,
> mismo origen y cuerpo ≤ 2 KB; `restart` ahora requiere jugador válido. Códigos nuevos: 401
> (sin cookie válida), 403 (origen), 413, 415, 429 (rate limit), 503 (sala llena).

## `POST /api/game/join`

Un jugador entra a la sala pública. Si el `playerId` no existe en la partida actual, se crea con
2 créditos (FR-003); si ya existe (reconexión), se reutiliza su estado.

**Request body**:
```json
{ "playerId": "string | null" }
```
`null` cuando el navegador todavía no tiene un id guardado; el servidor genera uno nuevo.

**Response 200**:
```json
{
  "playerId": "uuid",
  "nombre": null,
  "creditos": 2,
  "cartonesDisponibles": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  "partidaEstado": "espera"
}
```
**[Nuevo]** `nombre` refleja lo que el servidor sabe de este `playerId` en este momento:
`null` si todavía no pasó por `POST /api/game/name`, o si el estado del servidor se reinició
(memoria sin base de datos, FR-020) y "olvidó" haberlo registrado antes — el cliente MUST usar
este campo, no solo su propia bandera local de `sessionStorage`, para decidir si debe volver a
mostrar el onboarding (evita quedar con un jugador sin nombre para siempre en esa pestaña,
invisible en `sala_estado` porque el roster solo incluye jugadores con nombre).

## `POST /api/game/select-cards`

Previsualiza (o quita de la previsualización) uno de los 10 cartones fijos para el jugador
actual. **No descuenta créditos ni compromete el cartón** — es una lista de candidatos que el
jugador puede cambiar libremente mientras la partida esté en `espera`. El límite es cuántos
cartones puede *previsualizar* a la vez (tantos como créditos tenga), no cuántos "compra": el
descuento real ocurre recién en `POST /api/game/start` (ver abajo), que es también el único
momento en que estos candidatos se convierten en cartones realmente en juego.

Los 10 cartones son **exclusivos de la sala**: dos jugadores no pueden tener el mismo cartón
previsualizado ni comprometido al mismo tiempo. No hay turnos ni cola — es "primero en tomarlo,
se lo lleva" en tiempo real; como el servidor procesa un pedido a la vez, dos clics simultáneos
al mismo cartón nunca chocan (el segundo en llegar recibe `carton_ocupado`). Cada cambio se
difunde a toda la sala por el evento SSE `sala_estado` (ver abajo) para que todos vean al
instante qué cartones siguen libres.

**Request body**:
```json
{ "playerId": "uuid", "cartonId": 3, "accion": "seleccionar" }
```
`accion` es `"seleccionar"` o `"deseleccionar"`.

**Response 200**:
```json
{ "creditos": 2, "cartonesSeleccionados": [3] }
```
`creditos` no cambia respecto a antes de la llamada — se incluye solo para que el cliente pueda
refrescar el contador si hacía falta. `cartonesSeleccionados` aquí es la lista de
**previsualizados**, no de cartones en juego.

**Response 409** (ya se está previsualizando tanto como créditos hay disponibles):
```json
{ "error": "creditos_insuficientes" }
```

**Response 409** (ese cartón ya lo tiene previsualizado o en juego otro jugador de la sala):
```json
{ "error": "carton_ocupado" }
```

## `POST /api/game/ready`

**[Modificado]** Reemplaza a la antigua `POST /api/game/start`. Marca (o desmarca) al jugador
actual como "listo" para arrancar el sorteo (FR-017). Ya **no** existe una acción única que
cualquiera pueda usar para arrancar el sorteo para todos — cada jugador confirma individualmente,
y el sorteo arranca automáticamente recién cuando **todos los jugadores de la ronda** (los que
están conectados, tienen nombre y no se marcaron `saltaRonda`) tienen al menos un cartón
previsualizado **y** están `listo` (nadie tiene que hacer un último clic extra: el servidor
detecta la condición y arranca solo).

Un jugador conectado que todavía no eligió cartones **bloquea** el arranque: el resto no puede
empezar sin él hasta que elija y se marque listo, o pulse "Me salto esta ronda"
(`POST /api/game/skip-round`). La compuerta también se reevalúa cuando un jugador se desconecta.

Si el jugador cambia su previsualización (`POST /api/game/select-cards`) después de haberse
marcado listo, el servidor lo desmarca automáticamente — debe volver a llamar esta ruta.

**Request body**:
```json
{ "playerId": "uuid", "listo": true }
```
`listo` es opcional; por defecto `true` (cualquier valor distinto de `false` cuenta como `true`).
Pasar `listo: false` permite que un jugador se "arrepienta" y se desmarque antes de que arranque
el sorteo.

**Response 200**:
```json
{ "listo": true, "listos": 1, "totalParticipantes": 2 }
```
`listos`/`totalParticipantes` reflejan el conteo de **jugadores de la ronda** justo después de
aplicar este cambio — el cliente los usa para mostrar "X de Y listos". Si esta llamada fue la que
completó la condición (todos listos), el servidor ya disparó `comenzarSorteoAhora()`
internamente: convierte la previsualización de cada jugador de la sala en cartones en juego
reales, descuenta 1 crédito por cada uno (FR-004), vacía las previsualizaciones, resetea `listo`
y `saltaRonda` a `false` para todos, y dispara
la cuenta regresiva (`cuenta_regresiva`, ver evento SSE abajo) — por eso en ese caso puntual la
respuesta trae `"listo": false` (ya se reseteó como parte del arranque). Cada jugador recibe la
confirmación de sus cartones de forma privada por el evento SSE `cartones_confirmados` (ver
abajo) antes de que arranque la cuenta regresiva. Tras 3 segundos el servidor transiciona a
`en_curso` y empieza a cantar fichas.

**Response 409** (el jugador que llama no tiene ningún cartón previsualizado):
```json
{ "error": "sin_cartones_seleccionados" }
```

**Response 409** (la partida no está en `espera`, o ya hay una cuenta regresiva en curso):
```json
{ "error": "partida_no_en_espera" }
```

## `POST /api/game/skip-round`

**[Nuevo]** Marca (o desmarca) al jugador actual como que se **salta esta ronda**: queda fuera de
la partida en preparación y deja de bloquear el arranque automático del resto. Pensado para el
jugador conectado que no quiere jugar esta partida (mirón / AFK) y que, si no, mantendría a la
sala en `"espera"` indefinidamente porque nunca elige cartones.

Al marcarse `saltaRonda = true` el servidor libera cualquier cartón que el jugador tuviera
previsualizado (vuelve a estar disponible para la sala) y pone su `listo` en `false`. El flag se
limpia solo cuando el jugador vuelve a elegir un cartón (`POST /api/game/select-cards`), al
arrancar la partida, o al reiniciar (`POST /api/game/restart`).

Tras aplicar el cambio, el servidor reevalúa la condición de "todos listos" — si este jugador
era el único que faltaba, el sorteo arranca automáticamente.

**Request body**:
```json
{ "playerId": "uuid", "salta": true }
```
`salta` es opcional; por defecto `true` (cualquier valor distinto de `false` cuenta como `true`).
Pasar `salta: false` reincorpora al jugador a la ronda.

**Response 200**:
```json
{ "saltaRonda": true }
```

**Response 409** (la partida no está en `espera`, o ya hay una cuenta regresiva en curso):
```json
{ "error": "partida_no_en_espera" }
```

**Response 409** (`playerId` desconocido):
```json
{ "error": "jugador_invalido" }
```

## `POST /api/game/mark`

Marca manualmente una figura en un cartón del jugador (modo manual). El servidor MUST validar
que la figura ya fue cantada antes de aceptar la marca (FR-008); si no, responde 409.

**Request body**:
```json
{ "playerId": "uuid", "cartonId": 3, "celda": 5 }
```

**Response 200**: solo confirma la marca puntual; el estado autoritativo llega por el evento SSE
`marca_actualizada` (evita mandar el array completo dos veces).
```json
{ "celda": 5, "marcada": true }
```

**Response 409** (figura aún no cantada, cartón inválido, o la partida no está en curso):
```json
{ "error": "figura_no_cantada" }
```

## `POST /api/game/restart`

Inicia una nueva partida en la misma sala pública (FR-016). Cualquier jugador puede invocarla,
pero el servidor MUST rechazarla si la partida actual no está en estado `finalizada` — evita que
dos clics simultáneos de distintos jugadores disparen dos reinicios a la vez o que se reinicie una
partida todavía en curso.

**Request body**:
```json
{ "playerId": "uuid" }
```

**Response 200**:
```json
{ "partidaEstado": "espera" }
```
Todos los jugadores reciben además el evento `partida_estado` por SSE (ver abajo) para que su UI
vuelva a la pantalla de selección de cartones. **[Modificado]** Versión de prueba: el saldo de
créditos de cada jugador nunca queda por debajo de 2 en cada reinicio, pero **no** se pisa un
saldo mayor si el jugador ganó un premio en la partida anterior (FR-015/FR-026) — cada jugador
recibe su saldo actualizado de forma privada por el evento `creditos_actualizados` (ver abajo).

**Response 409** (la partida actual no está finalizada):
```json
{ "error": "partida_no_finalizada" }
```

## `POST /api/game/name`

Registro "soft" del nombre del jugador (FR-020): vive únicamente en memoria del servidor, igual
que el resto del estado de la partida — no hay base de datos. Sirve solo para que los demás
jugadores de la sala sepan quién está jugando (ver evento `sala_estado` abajo). Se llama una
vez, al final de la pantalla de bienvenida del onboarding.

**Request body**:
```json
{ "playerId": "uuid", "nombre": "María" }
```
`nombre` se recorta a 20 caracteres; espacios en blanco no cuentan como nombre válido.

**Response 200**:
```json
{ "ok": true }
```

**Response 409** (nombre vacío tras recortar espacios, o `playerId` inválido):
```json
{ "error": "nombre_invalido" }
```

## `POST /api/game/mode`

**[Modificado]** Elige el modo de marcado del jugador (manual o automático) — solo mientras la
partida está en `espera` (FR-009). Ya no se puede llamar mientras la partida está `en_curso` ni
`finalizada`; esto se valida en el servidor, no solo ocultando el control en la UI.

**Request body**:
```json
{ "playerId": "uuid", "modo": "automatico" }
```

**Response 200**:
```json
{ "modo": "automatico" }
```

**Response 409** (la partida ya no está en `espera`):
```json
{ "error": "partida_no_en_espera" }
```

## `GET /api/game/stream` (Server-Sent Events)

Conexión persistente; el servidor emite un evento cada vez que cambia algo relevante para ese
jugador. `playerId` va como query param: `GET /api/game/stream?playerId=uuid`.

**Eventos emitidos** (campo `event` del mensaje SSE):

- `estado_inicial` — primer evento enviado al conectar (o reconectar) la stream; snapshot completo
  y privado del estado que le corresponde ver a ese jugador (sus créditos, sus cartones con sus
  marcas actuales, las fichas ya cantadas hasta ahora y el estado de la partida). Cubre tanto la
  carga inicial de la app como la reconexión automática de `EventSource` tras un corte.
  ```json
  {
    "creditos": 1,
    "cartones": [{ "cartonId": 3, "marcas": [false, "..."] }],
    "cartonesPrevisualizados": [7],
    "figurasCantadas": ["chivo", "machete"],
    "partidaEstado": "en_curso",
    "modo": "manual",
    "ganadores": [],
    "premioTotal": 0,
    "premioPorGanador": 0,
    "salaJugadores": [{ "id": "uuid", "nombre": "María", "cantidadCartones": 1, "listo": false, "saltaRonda": false }],
    "cartonesOcupados": [{ "cartonId": 3, "jugadorId": "uuid", "nombre": "María" }]
  }
  ```
  `ganadores` solo trae contenido cuando `partidaEstado` es `"finalizada"` — cubre el caso de
  reconectarse después de que la partida ya terminó; `premioTotal`/`premioPorGanador` viajan
  junto con `ganadores` (FR-026), también en `0` fuera de `"finalizada"`. `cartonesPrevisualizados`
  solo tiene sentido mientras `partidaEstado` es `"espera"`. `salaJugadores` es el roster de
  jugadores con nombre ya registrado (FR-020) — solo incluye a quienes ya pasaron por
  `POST /api/game/name`; su campo `listo` **[Nuevo, FR-017]** refleja si ese jugador ya confirmó
  estar listo para arrancar el sorteo (siempre `false` fuera de `"espera"`) y `saltaRonda`
  **[Nuevo]** si se marcó como que se salta esta ronda (`POST /api/game/skip-round`).
  `cartonesOcupados`
  lista, para **todos** los jugadores de la sala (no solo el propio), qué cartones ya están
  tomados (previsualizados o en juego) y por quién — es lo que permite pintar como no disponibles
  los cartones que ya eligió otro jugador (FR-024).
- `ficha_cantada` — nueva figura sorteada.
  ```json
  { "figuraId": "chivo", "totalCantadas": 12 }
  ```
- `marca_actualizada` — una celda propia cambió de estado (por marca manual propia confirmada o
  por auto-marcado en modo automático).
  ```json
  { "cartonId": 3, "celda": 5, "marcada": true }
  ```
- `cartones_confirmados` — se emite de forma privada a cada jugador justo cuando el último
  jugador de la ronda se marca listo (`POST /api/game/ready`, FR-017) y `comenzarSorteoAhora()`
  convierte su previsualización en cartones en juego reales, descontando los créditos
  correspondientes.
  ```json
  { "creditos": 0, "cartonesSeleccionados": [3, 7] }
  ```
- `sala_estado` — se difunde a **todos** los jugadores de la sala cada vez que cambia el roster
  (alguien registra su nombre), la disponibilidad de cartones (alguien previsualiza/deselecciona,
  se comprometen al comenzar el sorteo, o se limpian al reiniciar la partida), o el estado
  `listo` o `saltaRonda` de cualquier jugador (`POST /api/game/ready`, `POST /api/game/skip-round`,
  FR-017). Trae el snapshot completo, no un delta (FR-020, FR-024).
  ```json
  {
    "jugadores": [
      { "id": "uuid", "nombre": "María", "cantidadCartones": 1, "listo": true, "saltaRonda": false },
      { "id": "uuid2", "nombre": "Luis", "cantidadCartones": 1, "listo": false, "saltaRonda": false }
    ],
    "cartonesOcupados": [{ "cartonId": 3, "jugadorId": "uuid", "nombre": "María" }]
  }
  ```
- `cuenta_regresiva` — cuenta regresiva sincronizada una vez que todos los participantes están
  listos (FR-017, FR-018); se emite una vez por segundo con `segundos` descendiendo 3, 2, 1.
  `partidaEstado` sigue siendo `"espera"` durante estos eventos; el evento `partida_estado` con
  `"en_curso"` llega justo después del último tick.
  ```json
  { "segundos": 3 }
  ```
- `partida_estado` — cambio de fase de la partida.
  ```json
  { "estado": "en_curso" }
  ```
- `partida_finalizada` — fin de partida con ganador(es) o sin ellos. **[Modificado]** Ahora
  incluye el premio repartido (FR-026): `premioTotal` es la suma de cartones en juego de toda la
  sala, `premioPorGanador` es lo que le tocó a **cada** jugador ganador (ya dividido si hubo
  empate; ambos en `0` si `ganadores` viene vacío).
  ```json
  {
    "ganadores": [{ "jugadorId": "uuid", "cartonId": 3, "nombre": "Ana" }],
    "premioTotal": 8,
    "premioPorGanador": 8
  }
  ```
- `creditos_actualizados` — se emite de forma **privada** a un jugador cada vez que su saldo
  cambia sin que él mismo lo haya pedido: al cobrar un premio (FR-026, dentro de
  `partida_finalizada`) y al recargarse el piso mínimo tras `POST /api/game/restart` (FR-015).
  No reemplaza a `cartones_confirmados` — ese sigue siendo el evento para cuando el propio
  jugador comprometió previsualización al comenzar el sorteo.
  ```json
  { "creditos": 5 }
  ```

El cliente MUST reconectar automáticamente ante corte de conexión (comportamiento nativo de
`EventSource`) — cubre el edge case de jugador desconectado a mitad de partida. El servidor MUST
marcar `Jugador.conectado = false` cuando la conexión SSE de ese jugador se cierra, y volver a
`true` cuando abre una nueva (incluida la reconexión automática) — es lo que permite distinguir
"desconectado momentáneamente" de "salió de la partida" si más adelante se necesita mostrarlo.
