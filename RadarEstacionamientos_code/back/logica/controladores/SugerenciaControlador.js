// @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel — Recibe el edificio y responde el estacionamiento sugerido
// Controlador · Sugerencia.
//   GET /api/sugerencia?edificio=edif-aulas
//   GET /api/sugerencia?edificio=edif-aulas&necesito=motos      (HU 6.3: «motos» o «movilidad»)
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Lee «necesito» de la dirección
// @HU-7.3 Priorizar puestos docentes · Manuel — Toma en cuenta el rol de la sesión si existe
//   200 → { edificio, sugerido: { id, nombre, libres, capacidad, distancia, caminando, soloProfesores }, alternativas, fallbackDocente }
//   404 → el edificio no existe · 409 → sin ubicación, o todo lleno o cerrado
//   GET /api/sugerencia/horario (con sesión) → recomendación según la próxima clase del usuario
// La sugerencia manual no pide sesión; la recomendación por horario sí.
import { Controlador } from "./Controlador.js";

export class SugerenciaControlador extends Controlador {
  #acceso;
  #servicio;

  constructor({ controlDeAcceso, sugerenciaServicio }) {
    super();
    this.#acceso = controlDeAcceso;
    this.#servicio = sugerenciaServicio;
  }

  estadosPorMotivo() {
    return {
      no_existe: 404,
      sin_ubicacion: 409,
      sin_puestos: 409,
      necesidad: 400,
      sin_usuario: 401,
      sin_horario: 409,
      sin_clases: 409,
      fecha_invalida: 400,
    };
  }

  // @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel
  // GET /api/sugerencia?edificio=<id> · Responde 200, 404 o 409. [api] [postman]
  async sugerir(peticion) {
    const parametros = new URL(peticion.url).searchParams;
    const edificio = parametros.get("edificio");
    const necesidad = parametros.get("necesito") || null;
    return this.atender(async () => {
      const usuario = await this.#acceso.usuarioDe(peticion);
      return this.responder(await this.#servicio.sugerir(edificio, { necesidad, usuario }));
    });
  }

  // @HU-7.1 Recomendar por horario · Solo consulta el horario asociado a la sesión autenticada.
  async sugerirPorHorario(peticion) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión para recomendar un estacionamiento según tu horario.");
    try {
      return await this.atender(async () => this.responder(await this.#servicio.sugerirPorHorario(usuario)));
    } catch (error) {
      if (process.env.NODE_ENV === "production") throw error;
      console.error("Error en GET /api/sugerencia/horario", error);
      return this.error(500, error instanceof Error ? error.message : String(error));
    }
  }
}
