<div align="center">

<img src="public/logo_loteria.png" alt="Lotería Animalitos" width="260" />

# 🎴 Lotería Animalitos

**Un juego de lotería venezolana multijugador en tiempo real, construido de punta a punta con _Spec-Driven Development_ (SD3) y Claude Code.**

[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Realtime](https://img.shields.io/badge/Realtime-SSE-orange)](#-arquitectura)
[![Built with SD3](https://img.shields.io/badge/built%20with-SD3-7c3aed)](#-el-flujo-sd3-paso-a-paso)

### 👉 **[▶ Jugar ahora: https://lotery-game-gi22.onrender.com](https://lotery-game-gi22.onrender.com)** 👈

</div>

---

## ✨ ¿Qué es esto?

Este repositorio es dos cosas a la vez:

1. **Un juego completo y jugable**: lotería/bingo de "animalitos" con salas en tiempo real, cartones, sonidos, voz del cantor, onboarding con personajes y un abuelo que te suelta dichos cuando pierdes.
2. **Una demostración del potencial de SD3**: *todo* el camino (constitución, especificación, plan, contratos, tareas e implementación) quedó versionado en el repo, para que veas cómo una idea en lenguaje natural se convierte en software funcionando.

> 💡 No necesitas leer el código para entender el proyecto: empieza por [`specs/001-loteria-animalitos/spec.md`](specs/001-loteria-animalitos/spec.md) y baja hasta [`app/`](app/). Cada decisión tiene su justificación documentada.

## 🎮 El juego

| | |
|---|---|
| 🧒 **Onboarding guiado** | Un niño te pide tu nombre, la abuela explica las reglas y una simulación te muestra cómo se gana (y cómo se pierde). |
| 🃏 **10 cartones fijos** | Elige hasta 2 con tus 2 créditos de bienvenida. Previsualízalos gratis antes de confirmar. |
| ✅ **Sala sincronizada** | El sorteo arranca solo cuando *todos* los jugadores están listos, con cuenta regresiva compartida (3, 2, 1). |
| 📣 **Sorteo en vivo** | Cada ficha se transmite a todos los jugadores por Server-Sent Events, con voz y jingles. |
| 🖱️ **Manual o automático** | Marca tú mismo cada figura o deja que el switch lo haga por ti (se elige antes de empezar). |
| 🏆 **Victoria por figuras** | Completa una fila, columna o diagonal. El premio se reparte si hay empate. |
| 👴 **Dichos del abuelo** | Si pierdes, el abuelo te consuela con una frase. Si ganas, festeja la familia. |
| ⏭️ **Saltar juego** | Cualquier jugador puede saltar la ronda actual. |
| ♿ **Accesible** | Celdas como `<button>`, operables por teclado, con `aria-label` y diseño responsive. |

## 🧠 El flujo SD3 paso a paso

SD3 convierte la conversación con el agente en **artefactos versionables**. Cada fase produce un documento que alimenta a la siguiente:

```
 idea ──▶ constitución ──▶ spec ──▶ clarify ──▶ plan ──▶ tasks ──▶ analyze ──▶ implement
            (principios)   (qué)   (dudas)     (cómo)   (pasos)   (QA cruzada)  (código)
```

| Fase | Skill de SD3 | Artefacto en este repo |
|---|---|---|
| 🏛️ Constitución | `sd3-architect-constitution` | [`.sd3/memory/constitution.md`](.sd3/memory/constitution.md) |
| 📝 Especificación | `sd3-analyst-specify` | [`specs/001-loteria-animalitos/spec.md`](specs/001-loteria-animalitos/spec.md) |
| ❓ Clarificación | `sd3-analyst-clarify` | Respuestas integradas en la spec |
| ✔️ Checklist de calidad | `sd3-analyst-checklist` | [`checklists/requirements.md`](specs/001-loteria-animalitos/checklists/requirements.md) |
| 🗺️ Plan técnico | `sd3-architect-plan` | [`plan.md`](specs/001-loteria-animalitos/plan.md), [`research.md`](specs/001-loteria-animalitos/research.md), [`data-model.md`](specs/001-loteria-animalitos/data-model.md), [`contracts/api.md`](specs/001-loteria-animalitos/contracts/api.md), [`quickstart.md`](specs/001-loteria-animalitos/quickstart.md) |
| 📋 Tareas | `sd3-engineer-tasks` | [`tasks.md`](specs/001-loteria-animalitos/tasks.md) |
| 🔍 Análisis cruzado | `sd3-qa-analyze` | Consistencia spec ↔ plan ↔ tasks |
| 🛠️ Implementación | `sd3-engineer-implement` | Todo el código en [`app/`](app/), [`components/`](components/), [`lib/`](lib/) |

### 📦 Qué SD3 hay en el repo

| Ruta | Contenido |
|---|---|
| [`.sd3/memory/`](.sd3/memory/) | Constitución del proyecto (los 3 principios que guiaron cada decisión) |
| [`.sd3/templates/`](.sd3/templates/) | Plantillas de brief, spec, plan, tasks, checklist, modelo, fuentes y CDC |
| [`.sd3/scripts/`](.sd3/scripts/) | Scripts de apoyo (prerrequisitos, creación de features, setup del plan) |
| [`.sd3/workflows/`](.sd3/workflows/) | Definición del ciclo completo specify → plan → tasks → implement |
| [`.sd3/integrations/`](.sd3/integrations/) | Manifiestos de la integración con Claude |
| [`.claude/skills/`](.claude/skills/) | Las 13 skills `sd3-*` que usa el agente |
| [`CLAUDE.md`](CLAUDE.md) | Contexto del agente: apunta al plan vigente |
| [`specs/`](specs/) | Todos los documentos de la feature |

## 🏗️ Arquitectura

```
Navegador ──POST /api/game/{join,ready,mark,select-cards,mode,...}──▶ Route Handlers (Next.js)
    ▲                                                                       │
    └──────────── GET /api/game/stream  (Server-Sent Events) ◀──── Estado de la sala (en memoria)
```

- **Next.js 14 (App Router) + React 18 + TypeScript + Tailwind**: un solo proyecto, sin backend separado.
- **SSE nativo** en vez de Socket.io/Pusher: cero dependencias de tiempo real (ver [`research.md`](specs/001-loteria-animalitos/research.md)).
- **Estado en memoria** anclado a `globalThis`: sin base de datos ni cuentas. Ideal para una sala pública y efímera.
- **Lógica pura y testeada** con Vitest: sorteo sin repetición y detección de victoria ([`tests/`](tests/)).
- Audio generado en el navegador ([`lib/audio/jingles.ts`](lib/audio/jingles.ts)) y voz del cantor.

> ⚠️ Como el estado vive en la memoria de un proceso, el despliegue debe ser **una única instancia persistente** (`next start`). No sirve para serverless multi-instancia ni Edge.

## 🚀 Ejecútalo en tu máquina

Requisitos: Node.js 20 (ver [`.nvmrc`](.nvmrc)).

```bash
git clone https://github.com/luisandresmp/lotery_game.git
cd lotery_game
npm install
npm run dev        # http://localhost:3000
```

Cada jugador entra con su cuenta (usuario y contraseña). Para simular varios jugadores, usa
navegadores distintos o ventanas de incógnito, cada una con su cuenta.

```bash
npm test           # pruebas unitarias (Vitest)
npm run build && npm start   # modo producción, instancia única
```

| Variable | Para qué | Si falta |
| --- | --- | --- |
| `DATABASE_URL` | Postgres donde se guardan cuentas, sesiones y el libro de créditos. Las tablas se crean solas al arrancar. En Supabase, usar la cadena del *Session pooler* (Render no sale por IPv6). | Todo se guarda en memoria y se pierde al reiniciar. |
| `DATABASE_CA_CERT` | Certificado raíz del servidor en PEM (en Supabase: Database settings → SSL Configuration). Con él la conexión verifica al servidor. | Decide el `sslmode` de la URL. |
| `PAGOS_REALES` | `true` apaga los créditos de regalo (2 de bienvenida y el piso de 2 por partida). La carga y el retiro con dinero todavía no existen. | Apagado: créditos de prueba sin valor. |
| `TEST_DATABASE_URL` | Solo para `npm test`: corre las pruebas del almacén también contra un Postgres descartable. | Esas pruebas se saltan. |

El saldo de cada jugador es la suma de sus movimientos en `movimiento_credito` (regalo de
bienvenida, recarga de prueba, cartón jugado, premio). Cada movimiento tiene una referencia
única, así que anotar dos veces el mismo hecho no lo duplica.

## 🔁 Reproduce el experimento con SD3

1. Instala SD3 e inicializa con la integración de Claude: `sd3 init --integration claude`.
2. Abre Claude Code en la carpeta y ejecuta las skills en orden: `/sd3-architect-constitution` → `/sd3-analyst-specify` → `/sd3-analyst-clarify` → `/sd3-architect-plan` → `/sd3-engineer-tasks` → `/sd3-qa-analyze` → `/sd3-engineer-implement`.
3. Compara tu resultado con [`specs/001-loteria-animalitos/`](specs/001-loteria-animalitos/).

## 🗂️ Estructura

```
app/            Páginas y Route Handlers (API + stream SSE)
components/     UI del juego (loteria/) y onboarding (onboarding/)
lib/            Lógica pura: cartones, sorteo, victoria, estado y audio
tests/          Pruebas unitarias
specs/          Spec, plan, contratos, modelo de datos y tareas (SD3)
.sd3/           Constitución, plantillas, scripts y workflows de SD3
.claude/skills/ Skills de SD3 para Claude Code
```

## 🤝 Contribuir

Los cambios nuevos deberían seguir el mismo ciclo: primero spec, luego plan, luego tareas, luego código. Las ideas y *issues* son bienvenidos.

---

<div align="center">

Licencia [MIT](LICENSE) para el código del juego. Las plantillas, scripts y skills de SD3 pertenecen a sus autores.

Hecho con ❤️, mucho café y <b>SD3 + Claude Code</b>.
</div>
