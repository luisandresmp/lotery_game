"use client";

import Image from "next/image";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import AnuncioGanador from "@/components/loteria/AnuncioGanador";
import BotonVoz from "@/components/loteria/BotonVoz";
import Carton from "@/components/loteria/Carton";
import CuentaRegresiva from "@/components/loteria/CuentaRegresiva";
import ListaJugadores from "@/components/loteria/ListaJugadores";
import MesaSuperior from "@/components/loteria/MesaSuperior";
import ModoSwitch from "@/components/loteria/ModoSwitch";
import NotificacionError from "@/components/loteria/NotificacionError";
import PantallaCultural from "@/components/loteria/PantallaCultural";
import SelectorDeCartones from "@/components/loteria/SelectorDeCartones";
import UltimasFichas from "@/components/loteria/UltimasFichas";
import PantallaCuenta from "@/components/cuenta/PantallaCuenta";
import Onboarding from "@/components/onboarding/Onboarding";
import { obtenerFigura } from "@/lib/game/figuras";
import type {
  CartonEnJuego,
  CartonOcupado,
  Ganador,
  JugadorSala,
  Modo,
  PartidaEstado,
} from "@/lib/game/types";

const ONBOARDING_COMPLETO_KEY = "loteria-onboarding-completo";
const VOZ_ACTIVA_KEY = "loteria-voz-activa";
const CELDAS_VACIAS = Array.from({ length: 16 }, () => false);

interface EstadoUI {
  playerId: string | null;
  creditos: number;
  cartones: CartonEnJuego[];
  cartonesPrevisualizados: number[];
  figurasCantadas: string[];
  partidaEstado: PartidaEstado;
  modo: Modo;
  ganadores: Ganador[] | null;
  premioPorGanador: number;
  cuentaRegresiva: number | null;
  salaJugadores: JugadorSala[];
  cartonesOcupados: CartonOcupado[];
  error: string | null;
}

type Accion =
  | { type: "set_player_id"; playerId: string }
  | {
      type: "estado_inicial";
      payload: {
        creditos: number;
        cartones: CartonEnJuego[];
        cartonesPrevisualizados: number[];
        figurasCantadas: string[];
        partidaEstado: PartidaEstado;
        modo: Modo;
        ganadores: Ganador[];
        premioPorGanador: number;
        salaJugadores: JugadorSala[];
        cartonesOcupados: CartonOcupado[];
      };
    }
  | { type: "ficha_cantada"; payload: { figuraId: string; totalCantadas: number } }
  | { type: "marca_actualizada"; payload: { cartonId: number; celda: number; marcada: boolean } }
  | { type: "partida_estado"; payload: { estado: PartidaEstado } }
  | {
      type: "partida_finalizada";
      payload: { ganadores: Ganador[]; premioTotal: number; premioPorGanador: number };
    }
  | { type: "cuenta_regresiva"; payload: { segundos: number } }
  | { type: "previsualizacion_actualizada"; payload: { creditos: number; cartonesSeleccionados: number[] } }
  | { type: "cartones_confirmados"; payload: { creditos: number; cartonesSeleccionados: number[] } }
  | { type: "creditos_actualizados"; payload: { creditos: number } }
  | {
      type: "sala_estado";
      payload: { jugadores: JugadorSala[]; cartonesOcupados: CartonOcupado[] };
    }
  | { type: "modo_local"; modo: Modo }
  | { type: "error"; mensaje: string }
  | { type: "clear_error" };

const estadoInicial: EstadoUI = {
  playerId: null,
  creditos: 0,
  cartones: [],
  cartonesPrevisualizados: [],
  figurasCantadas: [],
  partidaEstado: "espera",
  modo: "manual",
  ganadores: null,
  premioPorGanador: 0,
  cuentaRegresiva: null,
  salaJugadores: [],
  cartonesOcupados: [],
  error: null,
};

function reducer(estado: EstadoUI, accion: Accion): EstadoUI {
  switch (accion.type) {
    case "set_player_id":
      return { ...estado, playerId: accion.playerId };
    case "estado_inicial":
      return {
        ...estado,
        creditos: accion.payload.creditos,
        cartones: accion.payload.cartones,
        cartonesPrevisualizados: accion.payload.cartonesPrevisualizados,
        figurasCantadas: accion.payload.figurasCantadas,
        partidaEstado: accion.payload.partidaEstado,
        modo: accion.payload.modo,
        ganadores: accion.payload.partidaEstado === "finalizada" ? accion.payload.ganadores : null,
        premioPorGanador:
          accion.payload.partidaEstado === "finalizada" ? accion.payload.premioPorGanador : 0,
        salaJugadores: accion.payload.salaJugadores,
        cartonesOcupados: accion.payload.cartonesOcupados,
      };
    case "ficha_cantada":
      return { ...estado, figurasCantadas: [...estado.figurasCantadas, accion.payload.figuraId] };
    case "marca_actualizada":
      return {
        ...estado,
        cartones: estado.cartones.map((carton) =>
          carton.cartonId === accion.payload.cartonId
            ? {
                ...carton,
                marcas: carton.marcas.map((marcada, celda) =>
                  celda === accion.payload.celda ? accion.payload.marcada : marcada
                ),
              }
            : carton
        ),
      };
    case "partida_estado":
      return {
        ...estado,
        partidaEstado: accion.payload.estado,
        ganadores: accion.payload.estado === "espera" ? null : estado.ganadores,
        cartones: accion.payload.estado === "espera" ? [] : estado.cartones,
        cartonesPrevisualizados: accion.payload.estado === "espera" ? [] : estado.cartonesPrevisualizados,
        figurasCantadas: accion.payload.estado === "espera" ? [] : estado.figurasCantadas,
        cuentaRegresiva: null,
      };
    case "partida_finalizada":
      return {
        ...estado,
        partidaEstado: "finalizada",
        ganadores: accion.payload.ganadores,
        premioPorGanador: accion.payload.premioPorGanador,
        cuentaRegresiva: null,
      };
    case "cuenta_regresiva":
      return { ...estado, cuentaRegresiva: accion.payload.segundos };
    case "previsualizacion_actualizada":
      return {
        ...estado,
        creditos: accion.payload.creditos,
        cartonesPrevisualizados: accion.payload.cartonesSeleccionados,
      };
    case "cartones_confirmados":
      return {
        ...estado,
        creditos: accion.payload.creditos,
        cartonesPrevisualizados: [],
        cartones: accion.payload.cartonesSeleccionados.map((cartonId) => ({
          cartonId,
          marcas: [...CELDAS_VACIAS],
        })),
      };
    case "sala_estado":
      return {
        ...estado,
        salaJugadores: accion.payload.jugadores,
        cartonesOcupados: accion.payload.cartonesOcupados,
      };
    case "creditos_actualizados":
      return { ...estado, creditos: accion.payload.creditos };
    case "modo_local":
      return { ...estado, modo: accion.modo };
    case "error":
      return { ...estado, error: accion.mensaje };
    case "clear_error":
      return { ...estado, error: null };
    default:
      return estado;
  }
}

export default function Home() {
  const [estado, dispatch] = useReducer(reducer, estadoInicial);
  const playerIdRef = useRef<string | null>(null);
  const [onboardingCompleto, setOnboardingCompleto] = useState<boolean | null>(null);
  // Sin sesión iniciada, /join responde 401 y se muestra la pantalla de cuenta.
  const [necesitaCuenta, setNecesitaCuenta] = useState(false);
  const [intentoUnion, setIntentoUnion] = useState(0);
  const [panelSalaAbierto, setPanelSalaAbierto] = useState(false);
  const [salioDeLaPartida, setSalioDeLaPartida] = useState(false);
  const [vozActiva, setVozActiva] = useState(false);
  const [vozDisponible, setVozDisponible] = useState(false);
  const cantidadFigurasPreviaRef = useRef(0);
  const vocesDisponiblesRef = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (estado.partidaEstado !== "finalizada") {
      setSalioDeLaPartida(false);
    }
  }, [estado.partidaEstado]);

  useEffect(() => {
    setOnboardingCompleto(window.sessionStorage.getItem(ONBOARDING_COMPLETO_KEY) === "true");
    const soportaVoz = typeof window.speechSynthesis !== "undefined";
    setVozDisponible(soportaVoz);
    setVozActiva(window.sessionStorage.getItem(VOZ_ACTIVA_KEY) === "true");
    if (!soportaVoz) return;

    const cargarVoces = () => {
      vocesDisponiblesRef.current = window.speechSynthesis.getVoices();
    };
    cargarVoces();
    window.speechSynthesis.addEventListener("voiceschanged", cargarVoces);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", cargarVoces);
  }, []);

  const hablar = useCallback((texto: string) => {
    if (typeof window.speechSynthesis === "undefined") return;
    window.speechSynthesis.cancel();
    const mensaje = new SpeechSynthesisUtterance(texto);
    const voces = vocesDisponiblesRef.current;
    const vozEnEspanol =
      voces.find((voz) => voz.lang.toLowerCase().startsWith("es-ve")) ??
      voces.find((voz) => voz.lang.toLowerCase().startsWith("es"));
    if (vozEnEspanol) {
      mensaje.voice = vozEnEspanol;
      mensaje.lang = vozEnEspanol.lang;
    } else {
      mensaje.lang = "es-ES";
    }
    window.speechSynthesis.speak(mensaje);
  }, []);

  useEffect(() => {
    const cantidadPrevia = cantidadFigurasPreviaRef.current;
    cantidadFigurasPreviaRef.current = estado.figurasCantadas.length;
    if (!vozActiva || estado.figurasCantadas.length <= cantidadPrevia) return;
    const figura = obtenerFigura(estado.figurasCantadas[estado.figurasCantadas.length - 1]);
    if (!figura) return;
    hablar(figura.nombre);
  }, [estado.figurasCantadas, vozActiva, hablar]);

  const alternarVoz = useCallback(() => {
    setVozActiva((actual) => {
      const nuevoValor = !actual;
      window.sessionStorage.setItem(VOZ_ACTIVA_KEY, String(nuevoValor));
      if (nuevoValor) {
        hablar("Cantador de voz activado");
        if (window.speechSynthesis.getVoices().length === 0) {
          dispatch({
            type: "error",
            mensaje:
              "Este navegador no tiene voces de texto a voz instaladas. Probá con Chrome"
          });
        }
      } else {
        window.speechSynthesis.cancel();
      }
      return nuevoValor;
    });
  }, [hablar]);

  useEffect(() => {
    let cancelado = false;

    async function iniciar() {
      const respuesta = await fetch("/api/game/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (respuesta.status === 401) {
        if (!cancelado) setNecesitaCuenta(true);
        return;
      }
      if (!respuesta.ok) {
        if (!cancelado) {
          dispatch({
            type: "error",
            mensaje: respuesta.status === 503 ? "La sala está llena, intenta en unos minutos." : "No se pudo entrar a la sala.",
          });
        }
        return;
      }
      const datos = await respuesta.json();
      if (cancelado) return;

      // El secreto vive solo en una cookie HttpOnly; aquí solo hay ids públicos.
      playerIdRef.current = datos.publicId;
      dispatch({ type: "set_player_id", playerId: datos.publicId });

      // El servidor guarda todo en memoria (sin base de datos): si se reinicia, "olvida" el
      // nombre de este jugador aunque el navegador siga creyendo que ya completó el onboarding
      // (bandera vieja en sessionStorage). Sin esta corrección, el jugador queda sin nombre
      // registrado para siempre en esa pestaña — invisible en el roster de la sala y sin poder
      // ver reflejado su propio "Estoy listo" (obtenerRosterSala solo incluye jugadores con
      // nombre). La verdad la tiene el servidor, no la bandera local.
      const tieneNombreEnServidor = typeof datos.nombre === "string" && datos.nombre.length > 0;
      if (!tieneNombreEnServidor) {
        window.sessionStorage.removeItem(ONBOARDING_COMPLETO_KEY);
      }
      setOnboardingCompleto(tieneNombreEnServidor);

      const stream = new EventSource("/api/game/stream");
      stream.addEventListener("sesion_reemplazada", () => {
        stream.close();
        dispatch({ type: "error", mensaje: "Abriste la sala en otra pestaña; esta quedó inactiva." });
      });
      stream.addEventListener("estado_inicial", (evento) => {
        dispatch({ type: "estado_inicial", payload: JSON.parse((evento as MessageEvent).data) });
      });
      stream.addEventListener("ficha_cantada", (evento) => {
        dispatch({ type: "ficha_cantada", payload: JSON.parse((evento as MessageEvent).data) });
      });
      stream.addEventListener("marca_actualizada", (evento) => {
        dispatch({
          type: "marca_actualizada",
          payload: JSON.parse((evento as MessageEvent).data),
        });
      });
      stream.addEventListener("partida_estado", (evento) => {
        dispatch({ type: "partida_estado", payload: JSON.parse((evento as MessageEvent).data) });
      });
      stream.addEventListener("partida_finalizada", (evento) => {
        dispatch({
          type: "partida_finalizada",
          payload: JSON.parse((evento as MessageEvent).data),
        });
      });
      stream.addEventListener("cuenta_regresiva", (evento) => {
        dispatch({
          type: "cuenta_regresiva",
          payload: JSON.parse((evento as MessageEvent).data),
        });
      });
      stream.addEventListener("cartones_confirmados", (evento) => {
        dispatch({
          type: "cartones_confirmados",
          payload: JSON.parse((evento as MessageEvent).data),
        });
      });
      stream.addEventListener("sala_estado", (evento) => {
        dispatch({
          type: "sala_estado",
          payload: JSON.parse((evento as MessageEvent).data),
        });
      });
      stream.addEventListener("creditos_actualizados", (evento) => {
        dispatch({
          type: "creditos_actualizados",
          payload: JSON.parse((evento as MessageEvent).data),
        });
      });

      return () => stream.close();
    }

    const limpiarPromesa = iniciar();
    return () => {
      cancelado = true;
      limpiarPromesa.then((limpiar) => limpiar?.());
    };
  }, [intentoUnion]);

  const cuentaLista = useCallback(() => {
    setNecesitaCuenta(false);
    setIntentoUnion((n) => n + 1);
  }, []);

  const salirDeLaCuenta = useCallback(async () => {
    await fetch("/api/cuenta/salir", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    }).catch(() => undefined);
    window.sessionStorage.removeItem(ONBOARDING_COMPLETO_KEY);
    window.location.reload();
  }, []);

  const seleccionarCarton = useCallback(
    async (cartonId: number) => {
      const playerId = playerIdRef.current;
      if (!playerId) return;
      const yaPrevisualizado = estado.cartonesPrevisualizados.includes(cartonId);
      const respuesta = await fetch("/api/game/select-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cartonId,
          accion: yaPrevisualizado ? "deseleccionar" : "seleccionar",
        }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        const mensajes: Record<string, string> = {
          creditos_insuficientes: "No tenés más créditos disponibles para previsualizar.",
          carton_ocupado: "Ese cartón ya lo tomó otro jugador de la sala.",
        };
        dispatch({
          type: "error",
          mensaje: mensajes[datos.error] ?? "No se pudo seleccionar el cartón.",
        });
        return;
      }
      dispatch({ type: "previsualizacion_actualizada", payload: datos });
    },
    [estado.cartonesPrevisualizados]
  );

  const marcarListo = useCallback(async (listo: boolean) => {
    const playerId = playerIdRef.current;
    if (!playerId) return;
    const respuesta = await fetch("/api/game/ready", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listo }),
    });
    if (!respuesta.ok) {
      const datos = await respuesta.json();
      const mensajes: Record<string, string> = {
        sin_cartones_seleccionados: "Elegí al menos un cartón antes de marcarte como listo.",
      };
      dispatch({
        type: "error",
        mensaje: mensajes[datos.error] ?? "No se pudo actualizar tu estado.",
      });
    }
  }, []);

  const saltarRonda = useCallback(async (salta: boolean) => {
    const playerId = playerIdRef.current;
    if (!playerId) return;
    const respuesta = await fetch("/api/game/skip-round", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ salta }),
    });
    if (!respuesta.ok) {
      dispatch({ type: "error", mensaje: "No se pudo actualizar tu estado." });
    }
  }, []);

  const marcar = useCallback(async (cartonId: number, celda: number) => {
    const playerId = playerIdRef.current;
    if (!playerId) return;
    const respuesta = await fetch("/api/game/mark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cartonId, celda }),
    });
    if (!respuesta.ok) {
      const datos = await respuesta.json();
      dispatch({ type: "error", mensaje: `No se pudo marcar: ${datos.error}` });
    }
  }, []);

  const cambiarModo = useCallback(async (modo: Modo) => {
    const playerId = playerIdRef.current;
    if (!playerId) return;
    const respuesta = await fetch("/api/game/mode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modo }),
    });
    if (!respuesta.ok) {
      dispatch({
        type: "error",
        mensaje: "El modo ya no se puede cambiar: la partida ya comenzó.",
      });
      return;
    }
    dispatch({ type: "modo_local", modo });
  }, []);

  const registrarNombre = useCallback(async (nombre: string) => {
    const playerId = playerIdRef.current;
    if (!playerId) return;
    const respuesta = await fetch("/api/game/name", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre }),
    });
    if (!respuesta.ok) {
      dispatch({ type: "error", mensaje: "No se pudo registrar el nombre" });
    }
  }, []);

  const limpiarError = useCallback(() => {
    dispatch({ type: "clear_error" });
  }, []);

  const completarOnboarding = useCallback(() => {
    window.sessionStorage.setItem(ONBOARDING_COMPLETO_KEY, "true");
    setOnboardingCompleto(true);
  }, []);

  const jugarDeNuevo = useCallback(async () => {
    const playerId = playerIdRef.current;
    if (!playerId) return;
    const respuesta = await fetch("/api/game/restart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (!respuesta.ok) {
      const datos = await respuesta.json();
      dispatch({ type: "error", mensaje: `No se pudo reiniciar: ${datos.error}` });
    }
  }, []);

  const enEspera = estado.partidaEstado === "espera";
  const cartonesAMostrar: CartonEnJuego[] = enEspera
    ? estado.cartonesPrevisualizados.map((cartonId) => ({ cartonId, marcas: [...CELDAS_VACIAS] }))
    : estado.cartones;

  const miEntradaEnSala = estado.salaJugadores.find((j) => j.id === estado.playerId);
  const yoListo = miEntradaEnSala?.listo ?? false;
  const yoSalta = miEntradaEnSala?.saltaRonda ?? false;
  // El sorteo espera a todos los jugadores de la sala que no se saltaron esta ronda; solo
  // arranca cuando todos ellos eligieron cartones y se marcaron listos (ver lib/game/state.ts).
  const jugadoresRonda = estado.salaJugadores.filter((j) => !j.saltaRonda);
  const cantidadListos = jugadoresRonda.filter((j) => j.listo).length;
  const faltanPorConfirmar = jugadoresRonda.filter((j) => !j.listo).map((j) => j.nombre);

  return (
    <main
      className={`mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 p-4 sm:p-6 lg:flex-row lg:items-start ${
        estado.figurasCantadas.length > 0 ? "pt-16" : ""
      }`}
    >
      <div className="flex flex-col gap-6 rounded-2xl border-4 border-wood-dark bg-parchment/90 p-4 shadow-xl backdrop-blur-sm sm:p-6 lg:flex-1">
        <header className="flex flex-col items-center gap-3 rounded-xl border-4 border-wood-dark bg-wood px-5 py-3 shadow-md">
          <Image
            src="/logo_loteria.png"
            alt="Lotería"
            width={1781}
            height={576}
            priority
            className="h-8 w-auto sm:h-10"
          />
          <div className="flex items-center gap-2">
            <p
              aria-live="polite"
              className="rounded-lg border-2 border-wood-dark bg-parchment px-3 py-1 font-bold text-ink"
            >
              Créditos: {estado.creditos}
            </p>
            <button
              type="button"
              onClick={() => setPanelSalaAbierto(true)}
              className="rounded-lg border-2 border-wood-dark bg-parchment px-3 py-1 font-bold text-ink lg:hidden"
            >
              <span aria-hidden="true">🎴</span> {estado.salaJugadores.length}
              <span className="sr-only"> jugadores en la sala</span>
            </button>
            <button
              type="button"
              onClick={salirDeLaCuenta}
              className="rounded-lg border-2 border-wood-dark bg-parchment px-3 py-1 text-sm font-bold text-ink"
            >
              Salir
            </button>
          </div>
        </header>

        <MesaSuperior figurasCantadas={estado.figurasCantadas} />

        {enEspera && (
          <>
            <ModoSwitch modo={estado.modo} onCambiar={cambiarModo} />
            <SelectorDeCartones
              creditos={estado.creditos}
              cartonesSeleccionados={estado.cartonesPrevisualizados}
              cartonesOcupados={estado.cartonesOcupados}
              onSeleccionar={seleccionarCarton}
            />
            <div className="flex flex-col items-center gap-2">
              {estado.cartonesPrevisualizados.length > 0 ? (
                <button
                  type="button"
                  onClick={() => marcarListo(!yoListo)}
                  aria-pressed={yoListo}
                  className={`rounded-lg border-2 border-wood-dark px-5 py-2 font-bold uppercase text-parchment shadow-md hover:brightness-110 ${
                    yoListo ? "bg-casa-green" : "bg-acento"
                  }`}
                >
                  {yoListo ? "✓ Estoy listo" : "Estoy listo"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => saltarRonda(!yoSalta)}
                  aria-pressed={yoSalta}
                  className={`rounded-lg border-2 border-wood-dark px-5 py-2 font-bold uppercase shadow-md hover:brightness-110 ${
                    yoSalta
                      ? "bg-casa-green text-parchment"
                      : "bg-wood-dark/20 text-wood-dark"
                  }`}
                >
                  {yoSalta ? "✓ Me salto esta ronda" : "Me salto esta ronda"}
                </button>
              )}
              {yoSalta && (
                <p className="text-sm text-wood-dark">
                  Te saltás esta ronda. Elegí un cartón para volver a entrar.
                </p>
              )}
              {jugadoresRonda.length > 0 && (
                <p aria-live="polite" className="text-sm font-semibold text-wood-dark">
                  {cantidadListos} de {jugadoresRonda.length} listos
                  {faltanPorConfirmar.length > 0 &&
                    ` — falta: ${faltanPorConfirmar.join(", ")}`}
                </p>
              )}
            </div>
          </>
        )}

        <div className="flex flex-wrap justify-center gap-6">
          {cartonesAMostrar.map((cartonEnJuego) => (
            <Carton
              key={cartonEnJuego.cartonId}
              cartonEnJuego={cartonEnJuego}
              onMarcar={marcar}
              interactivo={!enEspera}
            />
          ))}
        </div>
      </div>

      <div className="hidden lg:block">
        <ListaJugadores jugadores={estado.salaJugadores} />
      </div>

      {/* Fuera del panel con backdrop-blur: ese filtro crea un containing block nuevo
          que rompería el position:fixed de estos overlays de pantalla completa. */}
      <UltimasFichas figurasCantadas={estado.figurasCantadas} />
      <NotificacionError mensaje={estado.error} onDesaparecer={limpiarError} />
      <BotonVoz activa={vozActiva} disponible={vozDisponible} onAlternar={alternarVoz} />

      {panelSalaAbierto && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 lg:hidden">
          <div className="w-full max-w-sm">
            <ListaJugadores jugadores={estado.salaJugadores} />
            <button
              type="button"
              onClick={() => setPanelSalaAbierto(false)}
              className="mt-3 w-full rounded-lg border-2 border-wood-dark bg-acento px-4 py-2 font-bold uppercase text-parchment shadow-md hover:brightness-110"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {estado.partidaEstado === "finalizada" &&
        estado.ganadores &&
        (salioDeLaPartida ? (
          <PantallaCultural onJugarDeNuevo={jugarDeNuevo} />
        ) : (
          <AnuncioGanador
            ganadores={estado.ganadores}
            premioPorGanador={estado.premioPorGanador}
            playerId={estado.playerId}
            onJugarDeNuevo={jugarDeNuevo}
            onSalir={() => setSalioDeLaPartida(true)}
          />
        ))}

      {estado.cuentaRegresiva !== null && <CuentaRegresiva segundos={estado.cuentaRegresiva} />}

      {necesitaCuenta && <PantallaCuenta onListo={cuentaLista} />}

      {onboardingCompleto === false && !necesitaCuenta && (
        <Onboarding
          playerId={estado.playerId}
          onRegistrarNombre={registrarNombre}
          onCompletado={completarOnboarding}
        />
      )}
    </main>
  );
}
