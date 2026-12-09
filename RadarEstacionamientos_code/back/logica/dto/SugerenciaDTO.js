// @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel — El edificio, el sugerido y hasta dos alternativas, con su distancia
// @HU-6.2 Ver cuánto se camina hasta el edificio · German — Cada estacionamiento lleva «caminando»: { metros, minutos }
// @HU-7.3 Priorizar puestos docentes · Manuel — Incluye `soloProfesores` en cada puesto y `fallbackDocente` si el profesor recibe uno general
// DTO · Sugerencia: { edificio, sugerido, alternativas, fallbackDocente }.
import { Caminata } from "../modelos/Caminata.js";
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
      caminando: Caminata.desdeLineaRecta(distancia).aJSON(),
      motos: e.motos,
      movilidadReducida: e.movilidadReducida,
    });
    return new SugerenciaDTO({
      edificio: { id: edificio.id, nombre: edificio.nombre },
      sugerido: resumen(primero),
      alternativas: resto.slice(0, 2).map(resumen),
      fallbackDocente,
    });
  }
}
