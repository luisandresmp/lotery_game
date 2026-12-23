export type Categoria =
  | "animal"
  | "objeto"
  | "herramienta"
  | "planta"
  | "deporte"
  | "otro"
  | "fruta"
  | "vegetal"
  | "cuerpo"
  | "cocina"
  | "ropa"
  | "electronico"
  | "hogar";

export interface Figura {
  id: string;
  nombre: string;
  categoria: Categoria;
  icono: string;
}

export interface Carton {
  id: number;
  celdas: string[];
}

export interface CartonEnJuego {
  cartonId: number;
  marcas: boolean[];
}

export type Modo = "manual" | "automatico";

export interface Jugador {
  /** Secreto de portador: NUNCA se envía a otros jugadores. */
  id: string;
  /** Identificador público, seguro de difundir en roster/ganadores. */
  publicId: string;
  /** Cuenta dueña de este jugador; sus créditos se anotan en el libro de esa cuenta. */
  usuarioId: string;
  nombre: string | null;
  creditos: number;
  modo: Modo;
  cartones: CartonEnJuego[];
  cartonesPrevisualizados: number[];
  listo: boolean;
  saltaRonda: boolean;
  conectado: boolean;
  desconectadoDesde: number | null;
}

export interface JugadorSala {
  id: string;
  nombre: string;
  cantidadCartones: number;
  listo: boolean;
  saltaRonda: boolean;
}

export interface CartonOcupado {
  cartonId: number;
  jugadorId: string;
  nombre: string;
}

export interface BolsaDeFichas {
  figurasRestantes: string[];
  figurasCantadas: string[];
}

export type PartidaEstado = "espera" | "en_curso" | "finalizada";

export interface Ganador {
  jugadorId: string;
  cartonId: number;
  /** Nombre visible del jugador ganador, para que los demás vean quién ganó. */
  nombre: string;
}

export interface Partida {
  id: string;
  estado: PartidaEstado;
  jugadores: Jugador[];
  bolsa: BolsaDeFichas;
  intervaloSorteoMs: number;
  ganadores: Ganador[];
  premioTotal: number;
  premioPorGanador: number;
}
