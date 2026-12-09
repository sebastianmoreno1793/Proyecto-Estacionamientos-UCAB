// @HU-9.1 Crear una incidencia · Sebastian — Manda el reporte al back con fetch POST /api/incidencias
// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Cambia el estado con fetch PATCH /api/incidencias/:id
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Consulta GET /api/incidencias con filtros opcionales
// @HU-9.4 Eliminar una incidencia · Sebastian — Elimina con fetch DELETE /api/incidencias/:id
// Servicio · Incidencias.
import { ClienteHttp } from "./ClienteHttp.js";

export class IncidenciaServicio extends ClienteHttp {
  // @HU-9.1 Crear una incidencia · Sebastian
  // incidencia: IncidenciaDTO { estacionamientoId, tipo }
  crear(incidencia) {
    return this.post("/api/incidencias", incidencia);
  }

  // @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian
  // filtros: { estado?, estacionamientoId? }
  listar({ estado, estacionamientoId } = {}) {
    const parametros = new URLSearchParams();
    if (estado) parametros.set("estado", estado);
    if (estacionamientoId) parametros.set("estacionamientoId", estacionamientoId);
    const consulta = parametros.toString();
    return this.get(consulta ? `/api/incidencias?${consulta}` : "/api/incidencias");
  }

  // @HU-9.2 Actualizar el estado de una incidencia · Sebastian
  actualizarEstado(id, estado) {
    return this.patch(`/api/incidencias/${encodeURIComponent(id)}`, { estado });
  }

  // @HU-9.4 Eliminar una incidencia · Sebastian
  eliminar(id) {
    return this.delete(`/api/incidencias/${encodeURIComponent(id)}`);
  }

  // Los tres tipos de problema (vienen con la lista de incidencias).
  async tipos() {
    const r = await this.get("/api/incidencias");
    return r.datos.tipos ?? [];
  }
}
