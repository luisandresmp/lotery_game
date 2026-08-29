# Implementation Plan: Lotería Multijugador

**Branch**: `main` | **Date**: 2026-08-19 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-loteria-animalitos/spec.md`

## Summary

Construir un juego de lotería/bingo venezolano ("animalitos") multijugador dentro de la app
Next.js existente. Una sala pública única sortea fichas de forma automática (temporizador) y las
transmite en tiempo real a todos los jugadores conectados vía Server-Sent Events; cada jugador
selecciona hasta 2 de los 10 cartones fijos (uno por crédito, con 2 créditos iniciales) y los
marca en modo manual (clic) o automático (switch), hasta que alguien completa una fila, columna
o diagonal con figuras ya cantadas. El estado de la partida vive en memoria del servidor (sin
base de datos ni autenticación) por tratarse de una primera versión de alcance hobby.

## Technical Context

**Language/Version**: TypeScript (código nuevo) sobre Next.js 14 / React 18 / Node.js ≥18; el
`.jsx` existente (`app/lotery.jsx`, `app/page.jsx`) se reemplaza por esta feature siguiendo la
migración progresiva a TS definida en la constitución.
**Primary Dependencies**: Next.js (App Router, Route Handlers), React, Tailwind CSS. Sin
librerías nuevas de tiempo real ni de gestión de estado — se usa `EventSource` nativo del
navegador en el cliente y streaming nativo de Route Handlers en el servidor (ver research.md).
**Storage**: Estado de partida en memoria (singleton de proceso Node), sin base de datos ni
persistencia entre reinicios del servidor — acorde a que credits/cartones solo viven durante la
sesión de uso (ver spec, sección Assumptions).
**Testing**: Vitest para pruebas unitarias de la lógica pura de juego (barajado sin repetición,
detección de patrón de victoria fila/columna/diagonal). No se exige cobertura end-to-end ni
framework de UI testing para esta versión (Constitución: testing recomendado, no obligatorio).
**Target Platform**: Navegador web (desktop y móvil) sobre un despliegue Node.js de **instancia
única y persistente** (`next start` en un solo proceso/contenedor). No apto para Edge Runtime ni
para despliegue serverless multi-instancia en esta versión, porque el estado de la sala vive en
memoria de un único proceso (ver research.md, Decisión 3).
**Project Type**: Aplicación web de un solo proyecto (frontend + rutas API dentro del mismo
proyecto Next.js), sin separación backend/frontend.
**Performance Goals**: Difusión de cada ficha cantada a todos los jugadores conectados en <1s
(SC-002); actualización visual de una celda marcada en <100ms desde que llega el evento SSE
(criterio verificable de "sin jank perceptible" para el Principio III de la constitución).
**Constraints**: Sala pública única (sin salas privadas); sorteo 100% automático por
temporizador; sin cuentas de usuario persistentes; sin compra/otorgamiento de créditos en esta
versión (fuera de alcance, ver spec).
**Scale/Scope**: Orden de 2 a 10 jugadores concurrentes en la sala pública; 10 cartones fijos;
set de figuras acotado (ver data-model.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación |
|-----------|------------|
| I. Simplicidad Primero (YAGNI) | PASS. Se evita toda dependencia nueva de tiempo real (Socket.io, Pusher, Supabase) a favor de SSE nativo + estado en memoria; ver research.md para las alternativas rechazadas y por qué. No se introduce gestor de estado global (Redux/Zustand): el estado de UI se deriva del stream SSE con `useReducer`. |
| II. UX, Accesibilidad y Diseño Responsive | PASS con requisitos explícitos: cada figura del cartón MUST tener `aria-label` con su nombre, cada celda MUST ser un `<button>` operable por teclado (foco + Enter/Espacio), el layout MUST ser responsive (mesa superior + cartones apilables en móvil). Estos requisitos se detallan en data-model.md / quickstart.md y son verificables en implementación. |
| III. Rendimiento Percibido | PASS. Las actualizaciones vía SSE actualizan solo el estado afectado (ficha nueva, marca puntual) mediante `useReducer`, evitando recrear todo el árbol de cartones; memoización (`memo` en el componente `Carton`) se aplica porque hay una necesidad medible (evitar re-render de cartones no afectados por cada ficha cantada). Imágenes/íconos de figuras se sirven como SVG inline livianos (no rasterizados), consistente con el patrón ya usado en `app/lotery.jsx`. |

No hay violaciones que requieran justificación en **Complexity Tracking**.

## Project Structure

### Documentation (this feature)

```text
specs/001-loteria-animalitos/
├── plan.md              # This file (/sd3-architect-plan command output)
├── research.md          # Phase 0 output (/sd3-architect-plan command)
├── data-model.md        # Phase 1 output (/sd3-architect-plan command)
├── quickstart.md        # Phase 1 output (/sd3-architect-plan command)
├── contracts/           # Phase 1 output (/sd3-architect-plan command)
│   └── api.md
└── tasks.md             # Phase 2 output (/sd3-engineer-tasks command - NOT created here)
```

### Source Code (repository root)

```text
app/
├── layout.tsx                    # Layout raíz existente (sin cambios funcionales)
├── page.tsx                      # Punto de entrada: une al jugador a la sala pública
├── globals.css
└── api/
    └── game/
        ├── stream/route.ts       # SSE: transmite el estado de la partida en tiempo real
        ├── join/route.ts         # POST: un jugador entra a la sala (asigna 2 créditos si es nuevo)
        ├── select-cards/route.ts # POST: selecciona/deselecciona cartones (descuenta créditos)
        ├── mark/route.ts         # POST: marca manualmente una figura en un cartón
        ├── mode/route.ts         # POST: alterna modo manual/automático de un jugador
        ├── restart/route.ts      # POST: inicia una nueva partida en la sala (FR-016)
        ├── ready/route.ts        # POST: marca al jugador "listo"; el sorteo arranca solo con todos listos (FR-017)
        ├── skip-round/route.ts   # POST: el jugador se salta esta ronda y no bloquea el arranque
        └── name/route.ts         # POST: registro "soft" del nombre del jugador (FR-020)

components/
├── loteria/
│   ├── MesaSuperior.tsx          # Fichas ya cantadas (oculto si aún no salió ninguna)
│   ├── UltimasFichas.tsx         # Barra flotante con las últimas 3 fichas, visible al scrollear
│   ├── SelectorDeCartones.tsx    # Elegir cartones con créditos disponibles (grilla uniforme)
│   ├── Carton.tsx                # Cuadrícula 4x4 de un cartón (memoizado)
│   ├── ModoSwitch.tsx            # Toggle manual/automático (solo visible/aceptado en espera, FR-009)
│   ├── AnuncioGanador.tsx        # Overlay de fin de partida (familia/abuelo + frase, FR-019/023)
│   ├── PantallaCultural.tsx      # Pantalla de "Salir": la abuela cuenta la historia de la lotería (FR-025)
│   ├── CuentaRegresiva.tsx       # Overlay de cuenta regresiva 3-2-1 (FR-018)
│   ├── NotificacionError.tsx     # Toast de error flotante, se autodescarta a los 4s
│   └── ListaJugadores.tsx        # Roster de nombres de la sala (FR-020); barra lateral en desktop,
│                                 # popup con botón "🎴" en mobile (app/page.tsx)
└── onboarding/
    ├── Onboarding.tsx            # Orquestador del wizard de bienvenida (FR-020–FR-023)
    ├── PantallaBienvenida.tsx    # Niño de bienvenida + formulario de nombre
    ├── PantallaReglas.tsx        # Abuela explicando las reglas
    ├── SimulacionJuego.tsx       # Simulación de ejemplo: jugar / ganar / perder
    └── MensajeCreditos.tsx       # Aviso de 2 créditos de bienvenida

lib/
└── game/
    ├── types.ts                  # Tipos: Jugador, JugadorSala, Carton, Figura, Partida, BolsaDeFichas
    ├── figuras.ts                # Catálogo fijo de figuras (animal/objeto/herramienta/planta/deporte)
    ├── cartones.ts                # Catálogo fijo de los 10 cartones 4x4
    ├── state.ts                  # Singleton de estado de la sala + lógica de partida
    ├── sorteo.ts                 # Barajado sin repetición + temporizador de sorteo
    ├── victoria.ts                # Detección de patrón ganador (fila/columna/diagonal)
    └── frasesAbuelo.ts            # Dichos venezolanos aleatorios al no ganar (FR-023)

public/
├── background_main.jpeg          # Fondo de calle colonial venezolana (identidad visual)
├── logo_loteria.png              # Logo "LOTERÍA" estilo madera, en el header
├── ninio_bienvenida.png          # Onboarding: pantalla de bienvenida
├── abuela_reglas.png             # Onboarding: pantalla de reglas; también en PantallaCultural (FR-025)
├── abuelo_pierde.png             # AnuncioGanador / SimulacionJuego: reacción al no ganar
└── familia_gana.png              # AnuncioGanador: reacción al ganar (FR-019)

tests/
└── lib/
    └── game/
        ├── sorteo.test.ts
        └── victoria.test.ts

# Se elimina app/lotery.jsx (reemplazado por components/loteria/* + lib/game/*)
```

**Structure Decision**: Proyecto único (no hay separación backend/frontend): las rutas API viven
dentro de `app/api/game/*` como Route Handlers de Next.js, y la lógica de juego pura (sin
dependencias de React ni de Next.js) vive aislada en `lib/game/*` para poder probarse con Vitest
sin necesidad de renderizar componentes. Los componentes de UI viven en `components/loteria/*`.
El `app/lotery.jsx` actual (prueba de concepto de un solo jugador) se reemplaza por completo.

## Complexity Tracking

*Sin violaciones de la Constitución — tabla no aplica.*
