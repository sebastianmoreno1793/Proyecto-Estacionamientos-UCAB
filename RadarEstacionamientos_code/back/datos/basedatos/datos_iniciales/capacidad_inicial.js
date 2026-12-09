// @HU-5.1 Consultar los estacionamientos en el mapa del campus · German — Capacidad de ejemplo (todavía no real) de cada estacionamiento
// Capacidad y ocupación de EJEMPLO, no reales: falta confirmar la capacidad de cada
// estacionamiento (preguntas_abiertas.md #4). Los ocupados los calculará la HU 4.1 a
// partir de las entradas y salidas; aquí solo sirven para ver la página funcionando.
// Los estacionamientos (id, nombre, zonas de profesores) salen de `basedatos/datos_iniciales/estacionamientos.js` (HU 5.1).
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Incluye puestos iniciales para motos y movilidad reducida
export const CAPACIDAD_DE_EJEMPLO = {
  "est-playa": { capacidad: 150, ocupados: 120, motos: 12, movilidadReducida: 6 },
  "est-postgrado": { capacidad: 60, ocupados: 52, motos: 6, movilidadReducida: 3 },
  "est-centro-estudiantes": { capacidad: 80, ocupados: 30, motos: 8, movilidadReducida: 4 },
  "est-labs": { capacidad: 40, ocupados: 38, motos: 0, movilidadReducida: 2 },
  "est-cincuentenario": { capacidad: 100, ocupados: 60, motos: 10, movilidadReducida: 4 },
  "est-sambilito": { capacidad: 300, ocupados: 210, motos: 20, movilidadReducida: 8 },
  "est-presambilito-oeste": { capacidad: 30, ocupados: 12, motos: 0, movilidadReducida: 0 },
  "est-presambilito": { capacidad: 60, ocupados: 55, motos: 5, movilidadReducida: 2 },
  "est-padel": { capacidad: 40, ocupados: 10, motos: 0, movilidadReducida: 0 },
  "est-padel-norte": { capacidad: 25, ocupados: 5, motos: 0, movilidadReducida: 0 },
  "prof-centro-cultural": { capacidad: 20, ocupados: 14, motos: 2, movilidadReducida: 2 },
  "prof-postgrado": { capacidad: 15, ocupados: 15, motos: 0, movilidadReducida: 0 },
  "prof-aulas": { capacidad: 20, ocupados: 8, motos: 0, movilidadReducida: 2 },
  "prof-presambilito": { capacidad: 30, ocupados: 29, motos: 0, movilidadReducida: 0 },
};

// Para un estacionamiento que se agregue al mapa y todavía no tenga capacidad aquí.
export const CAPACIDAD_POR_DEFECTO = { capacidad: 50, ocupados: 0 };
