// @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel — El edificio, el sugerido y hasta dos alternativas, con su distancia
// DTO · Sugerencia: incluye `soloProfesores` en cada puesto y `fallbackDocente` cuando el profesor
// recibe una alternativa general porque no hay puestos exclusivos disponibles.
export class SugerenciaDTO {
  constructor({ edificio, sugerido, alternativas, fallbackDocente = false }) {
    this.edificio = edificio;
    this.sugerido = sugerido;
    this.alternativas = alternativas;
    this.fallbackDocente = fallbackDocente;
  }

  // candidatos: [{ estacionamiento (modelo), distancia }], el primero es el sugerido.
  static desde(edificio, [primero, ...resto], { fallbackDocente = false } = {}) {
    const resumen = ({ estacionamiento: e, distancia }) => ({
      id: e.id,
      nombre: e.etiqueta,
      soloProfesores: e.soloProfesores,
      libres: e.libres(),
      capacidad: e.capacidad,
      distancia,
    });
    return new SugerenciaDTO({
      edificio: { id: edificio.id, nombre: edificio.nombre },
      sugerido: resumen(primero),
      alternativas: resto.slice(0, 2).map(resumen),
      fallbackDocente,
    });
  }
}
