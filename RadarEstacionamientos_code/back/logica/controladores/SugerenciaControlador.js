// @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel — Recibe el edificio y responde el estacionamiento sugerido
// Controlador · Sugerencia.
//   GET /api/sugerencia?edificio=edif-aulas
//   GET /api/sugerencia?edificio=edif-aulas&necesito=motos      (HU 6.3: «motos» o «movilidad»)
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Lee «necesito» de la dirección
//   200 → { edificio, sugerido: { id, nombre, libres, capacidad, distancia }, alternativas: [...] }
//   404 → el edificio no existe · 409 → sin ubicación, o todo lleno o cerrado
// No pide sesión: como el mapa, solo muestra datos públicos (sin placas ni correos).
import { Controlador } from "./Controlador.js";

export class SugerenciaControlador extends Controlador {
  #servicio;

  constructor({ sugerenciaServicio }) {
    super();
    this.#servicio = sugerenciaServicio;
  }

  estadosPorMotivo() {
    return { no_existe: 404, sin_ubicacion: 409, sin_puestos: 409, necesidad: 400 };
  }

  // @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel
  // GET /api/sugerencia?edificio=<id> · Responde 200, 404 o 409. [api] [postman]
  async sugerir(peticion) {
    const parametros = new URL(peticion.url).searchParams;
    const edificio = parametros.get("edificio");
    const necesidad = parametros.get("necesito") || null;
    return this.atender(async () => this.responder(await this.#servicio.sugerir(edificio, { necesidad })));
  }
}
