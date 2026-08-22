import type { Figura } from "./types";

export function obtenerFigura(figuraId: string): Figura | undefined {
  return figuras.find((figura) => figura.id === figuraId);
}

export const figuras: Figura[] = [
  // Animales
  { id: "chivo", nombre: "El Chivo", categoria: "animal", icono: "🐐" },
  { id: "gallo", nombre: "El Gallo", categoria: "animal", icono: "🐓" },
  { id: "perro", nombre: "El Perro", categoria: "animal", icono: "🐕" },
  { id: "mono", nombre: "El Mono", categoria: "animal", icono: "🐒" },
  { id: "pez", nombre: "El Pez", categoria: "animal", icono: "🐟" },
  { id: "mariposa", nombre: "La Mariposa", categoria: "animal", icono: "🦋" },
  { id: "vaca", nombre: "La Vaca", categoria: "animal", icono: "🐄" },
  { id: "caballo", nombre: "El Caballo", categoria: "animal", icono: "🐴" },
  { id: "gato", nombre: "El Gato", categoria: "animal", icono: "🐈" },
  { id: "oveja", nombre: "La Oveja", categoria: "animal", icono: "🐑" },
  { id: "pato", nombre: "El Pato", categoria: "animal", icono: "🦆" },
  { id: "tortuga", nombre: "La Tortuga", categoria: "animal", icono: "🐢" },

  // Objetos
  { id: "sombrero", nombre: "El Sombrero", categoria: "objeto", icono: "🎩" },
  { id: "vela", nombre: "La Vela", categoria: "objeto", icono: "🕯️" },
  { id: "casa", nombre: "La Casa", categoria: "objeto", icono: "🏠" },
  { id: "campana", nombre: "La Campana", categoria: "objeto", icono: "🔔" },

  // Herramientas
  { id: "machete", nombre: "El Machete", categoria: "herramienta", icono: "🔪" },
  { id: "martillo", nombre: "El Martillo", categoria: "herramienta", icono: "🔨" },
  { id: "hacha", nombre: "El Hacha", categoria: "herramienta", icono: "🪓" },

  // Plantas
  { id: "cactus", nombre: "El Cardón", categoria: "planta", icono: "🌵" },
  { id: "girasol", nombre: "El Girasol", categoria: "planta", icono: "🌻" },
  { id: "palmera", nombre: "La Palmera", categoria: "planta", icono: "🌴" },

  // Deportes
  { id: "pelota", nombre: "La Pelota", categoria: "deporte", icono: "⚽" },
  { id: "copa", nombre: "La Copa", categoria: "deporte", icono: "🏆" },

  // Otro
  { id: "estrella", nombre: "La Estrella", categoria: "otro", icono: "⭐" },
  { id: "sol", nombre: "El Sol", categoria: "otro", icono: "☀️" },

  // Frutas
  { id: "mango", nombre: "El Mango", categoria: "fruta", icono: "🥭" },
  { id: "patilla", nombre: "La Patilla", categoria: "fruta", icono: "🍉" },
  { id: "cambur", nombre: "El Cambur", categoria: "fruta", icono: "🍌" },
  { id: "naranja", nombre: "La Naranja", categoria: "fruta", icono: "🍊" },
  { id: "piña", nombre: "La Piña", categoria: "fruta", icono: "🍍" },
  { id: "fresa", nombre: "La Fresa", categoria: "fruta", icono: "🍓" },

  // Vegetales
  { id: "zanahoria", nombre: "La Zanahoria", categoria: "vegetal", icono: "🥕" },
  { id: "tomate", nombre: "El Tomate", categoria: "vegetal", icono: "🍅" },
  { id: "maiz", nombre: "El Maíz", categoria: "vegetal", icono: "🌽" },
  { id: "papa", nombre: "La Papa", categoria: "vegetal", icono: "🥔" },
  { id: "cebolla", nombre: "La Cebolla", categoria: "vegetal", icono: "🧅" },

  // Partes del cuerpo
  { id: "ojo", nombre: "El Ojo", categoria: "cuerpo", icono: "👁️" },
  { id: "mano", nombre: "La Mano", categoria: "cuerpo", icono: "✋" },
  { id: "pie", nombre: "El Pie", categoria: "cuerpo", icono: "🦶" },
  { id: "oreja", nombre: "La Oreja", categoria: "cuerpo", icono: "👂" },

  // Utensilios de cocina
  { id: "cuchara", nombre: "La Cuchara", categoria: "cocina", icono: "🥄" },
  { id: "olla", nombre: "La Olla", categoria: "cocina", icono: "🍲" },
  { id: "taza", nombre: "La Taza", categoria: "cocina", icono: "☕" },

  // Prendas de vestir
  { id: "camisa", nombre: "La Camisa", categoria: "ropa", icono: "👕" },
  { id: "pantalon", nombre: "El Pantalón", categoria: "ropa", icono: "👖" },
  { id: "zapato", nombre: "El Zapato", categoria: "ropa", icono: "👞" },
  { id: "gorra", nombre: "La Gorra", categoria: "ropa", icono: "🧢" },

  // Electrónicos
  { id: "celular", nombre: "El Celular", categoria: "electronico", icono: "📱" },
  { id: "audifonos", nombre: "Los Audífonos", categoria: "electronico", icono: "🎧" },
  { id: "televisor", nombre: "El Televisor", categoria: "electronico", icono: "📺" },
  { id: "computadora", nombre: "La Computadora", categoria: "electronico", icono: "💻" },

  // Cosas de la casa
  { id: "silla", nombre: "La Silla", categoria: "hogar", icono: "🪑" },
  { id: "sofa", nombre: "El Sofá", categoria: "hogar", icono: "🛋️" },
  { id: "puerta", nombre: "La Puerta", categoria: "hogar", icono: "🚪" },
  { id: "ventana", nombre: "La Ventana", categoria: "hogar", icono: "🪟" },
];
