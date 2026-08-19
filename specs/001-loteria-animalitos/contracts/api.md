# API Contract: Lotería de Animalitos Multijugador

Rutas internas del propio frontend (Next.js Route Handlers bajo `app/api/game/`). No es una API
pública de terceros; el contrato existe para que UI y servidor evolucionen sin romperse entre sí
y para poder escribir tasks concretas en el Phase 2.

Todas las rutas (excepto `stream`) devuelven JSON. Todas requieren `playerId` (el UUID de
cliente, ver research.md Decisión 5) salvo `join`, que lo crea.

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
  "creditos": 2,
  "cartonesDisponibles": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  "partidaEstado": "espera"
}
```

## `POST /api/game/select-cards`

Selecciona (o deselecciona) uno de los 10 cartones fijos para el jugador actual.

**Request body**:
```json
{ "playerId": "uuid", "cartonId": 3, "accion": "seleccionar" }
```
`accion` es `"seleccionar"` o `"deseleccionar"`.

**Response 200**:
```json
{ "creditos": 1, "cartonesSeleccionados": [3] }
```

**Response 409** (créditos insuficientes):
```json
{ "error": "creditos_insuficientes" }
```

## `POST /api/game/start`

Dispara el inicio del sorteo (FR-017): cualquier jugador de la sala puede llamarla mientras la
partida está en `espera` y al menos un jugador tiene al menos un cartón seleccionado. Seleccionar
un cartón, por sí solo, ya **no** arranca el sorteo — antes lo hacía automáticamente y salía
"demasiado rápido" para que los jugadores llegaran a ver sus cartones.

**Request body**: ninguno.

**Response 200**:
```json
{ "ok": true }
```
Dispara la cuenta regresiva (`cuenta_regresiva`, ver evento SSE abajo); tras 3 segundos el
servidor transiciona a `en_curso` y empieza a cantar fichas.

**Response 409** (no hay cartones seleccionados, o la partida no está en `espera`, o ya hay una
cuenta regresiva en curso):
```json
{ "error": "sin_cartones_seleccionados" }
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
vuelva a la pantalla de selección de cartones con sus créditos restantes.

**Response 409** (la partida actual no está finalizada):
```json
{ "error": "partida_no_finalizada" }
```

## `POST /api/game/mode`

Alterna el modo de marcado del jugador.

**Request body**:
```json
{ "playerId": "uuid", "modo": "automatico" }
```

**Response 200**:
```json
{ "modo": "automatico" }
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
    "figurasCantadas": ["chivo", "machete"],
    "partidaEstado": "en_curso",
    "modo": "manual",
    "ganadores": []
  }
  ```
  `ganadores` solo trae contenido cuando `partidaEstado` es `"finalizada"` — cubre el caso de
  reconectarse después de que la partida ya terminó.
- `ficha_cantada` — nueva figura sorteada.
  ```json
  { "figuraId": "chivo", "totalCantadas": 12 }
  ```
- `marca_actualizada` — una celda propia cambió de estado (por marca manual propia confirmada o
  por auto-marcado en modo automático).
  ```json
  { "cartonId": 3, "celda": 5, "marcada": true }
  ```
- `cuenta_regresiva` — cuenta regresiva sincronizada tras `POST /api/game/start` (FR-018); se
  emite una vez por segundo con `segundos` descendiendo 3, 2, 1. `partidaEstado` sigue siendo
  `"espera"` durante estos eventos; el evento `partida_estado` con `"en_curso"` llega justo
  después del último tick.
  ```json
  { "segundos": 3 }
  ```
- `partida_estado` — cambio de fase de la partida.
  ```json
  { "estado": "en_curso" }
  ```
- `partida_finalizada` — fin de partida con ganador(es) o sin ellos.
  ```json
  { "ganadores": [{ "jugadorId": "uuid", "cartonId": 3 }] }
  ```

El cliente MUST reconectar automáticamente ante corte de conexión (comportamiento nativo de
`EventSource`) — cubre el edge case de jugador desconectado a mitad de partida. El servidor MUST
marcar `Jugador.conectado = false` cuando la conexión SSE de ese jugador se cierra, y volver a
`true` cuando abre una nueva (incluida la reconexión automática) — es lo que permite distinguir
"desconectado momentáneamente" de "salió de la partida" si más adelante se necesita mostrarlo.
