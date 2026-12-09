// @HU-9.1 Crear una incidencia · Sebastian — Recibe el reporte, revisa que haya sesión y devuelve la incidencia creada
// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — PATCH /api/incidencias/:id (solo administrador/vigilancia)
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — GET /api/incidencias con filtros opcionales
// @HU-9.4 Eliminar una incidencia · Sebastian — DELETE /api/incidencias/:id (solo administrador/vigilancia)
// Controlador · Incidencias.
//   GET    /api/incidencias[?estado=...&estacionamientoId=...]
//   POST   /api/incidencias       { "estacionamientoId": "est-playa", "tipo": "conos_atravesados" }
//   PATCH  /api/incidencias/:id   { "estado": "en_proceso" }                 (administrador)
//   DELETE /api/incidencias/:id                                              (administrador)
//   tipos: bateria_descargada · conos_atravesados · vehiculo_mal_estacionado
//   estados: pendiente · en_proceso · atendida
import { Controlador } from "./Controlador.js";
import { IncidenciaDTO } from "../dto/IncidenciaDTO.js";

export class IncidenciaControlador extends Controlador {
  #acceso;
  #servicio;

  constructor({ controlDeAcceso, incidenciaServicio }) {
    super();
    this.#acceso = controlDeAcceso;
    this.#servicio = incidenciaServicio;
  }

  estadosPorMotivo() {
    return { no_existe: 404, cerrado: 409, tipo: 400, estado: 400 };
  }

  // @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian
  // GET /api/incidencias · Sin el correo de quien reporta; pide sesión. Responde 200, 400 o 401. [api] [postman] [simulador]
  async listar(peticion) {
    if (!(await this.#acceso.usuarioDe(peticion))) return this.sinSesion("Inicia sesión para ver las incidencias.");
    const parametros = peticion?.url ? new URL(peticion.url).searchParams : null;
    const estado = parametros?.get("estado") ?? undefined;
    const estacionamientoId = parametros?.get("estacionamientoId") ?? undefined;
    return this.atender(async () =>
      this.responder({
        incidencias: await this.#servicio.listar({ estado, estacionamientoId }),
        tipos: this.#servicio.tipos(),
        estados: this.#servicio.estados(),
      }),
    );
  }

  // @HU-9.1 Crear una incidencia · Sebastian
  // POST /api/incidencias · A nombre del usuario con sesión. Responde 201, 400, 401, 404 o 409. [api] [postman] [simulador] [en-vivo]
  async crear(peticion) {
    const usuario = await this.#acceso.usuarioDe(peticion); // PRECONDICIÓN: sesión iniciada
    if (!usuario) return this.sinSesion("Inicia sesión para reportar una incidencia.");
    const cuerpo = await this.leerCuerpo(peticion);
    if (!cuerpo) return this.cuerpoInvalido();
    return this.atender(async () =>
      this.responder({ incidencia: await this.#servicio.reportar(IncidenciaDTO.desdeCuerpo(cuerpo), usuario) }, 201),
    );
  }

  // @HU-9.2 Actualizar el estado de una incidencia · Sebastian
  // PATCH /api/incidencias/:id · Solo administrador/vigilancia. Responde 200, 400, 401, 403 o 404. [api] [postman] [en-vivo]
  async actualizarEstado(peticion, { params }) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión para actualizar incidencias.");
    if (!this.#acceso.esAdministrador(usuario)) {
      return this.sinPermiso("Solo vigilancia o administración puede cambiar el estado de una incidencia.");
    }
    const cuerpo = await this.leerCuerpo(peticion);
    if (!cuerpo) return this.cuerpoInvalido();
    const { id } = await params;
    const cambio = IncidenciaDTO.cambioDeEstado(cuerpo);
    return this.atender(async () =>
      this.responder({ incidencia: await this.#servicio.actualizarEstado(id, cambio.estado) }),
    );
  }

  // @HU-9.4 Eliminar una incidencia · Sebastian
  // DELETE /api/incidencias/:id · Solo administrador/vigilancia. Responde 200, 401, 403 o 404. [api] [postman] [en-vivo]
  async eliminar(peticion, { params }) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión para eliminar incidencias.");
    if (!this.#acceso.esAdministrador(usuario)) {
      return this.sinPermiso("Solo vigilancia o administración puede eliminar una incidencia.");
    }
    const { id } = await params;
    return this.atender(async () =>
      this.responder({ incidencia: await this.#servicio.eliminar(id) }),
    );
  }
}
