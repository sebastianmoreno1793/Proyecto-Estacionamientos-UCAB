// @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel — Recibe el edificio y responde el estacionamiento sugerido
// Controlador · Sugerencia.
//   GET /api/sugerencia?edificio=edif-aulas
//   200 → { edificio, sugerido: { id, nombre, libres, capacidad, distancia, soloProfesores }, alternativas, fallbackDocente }
//   404 → el edificio no existe · 409 → sin ubicación, o todo lleno o cerrado
// No exige sesión: si hay una cookie válida, usa el rol para priorizar sin exponer datos del usuario.
import { Controlador } from "./Controlador.js";

export class SugerenciaControlador extends Controlador {
  #servicio;
  #controlDeAcceso;

  constructor({ sugerenciaServicio, controlDeAcceso }) {
    super();
    this.#servicio = sugerenciaServicio;
    this.#controlDeAcceso = controlDeAcceso;
  }

  estadosPorMotivo() {
    return { no_existe: 404, sin_ubicacion: 409, sin_puestos: 409 };
  }

  // @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel
  // GET /api/sugerencia?edificio=<id> · Responde 200, 404 o 409. [api] [postman]
  async sugerir(peticion) {
    const edificio = new URL(peticion.url).searchParams.get("edificio");
    return this.atender(async () => {
      const usuario = await this.#controlDeAcceso.usuarioDe(peticion);
      return this.responder(await this.#servicio.sugerir(edificio, usuario));
    });
  }
}
