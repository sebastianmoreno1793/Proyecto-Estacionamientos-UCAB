// @HU-4.2 Consultar el semáforo de ocupación · Aaron — Pide los estacionamientos con sus libres y su semáforo (fetch)
// @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — Manda la capacidad y el estado nuevos (fetch PATCH)
// @HU-5.3 Ver el detalle de cada estacionamiento · German — Pide el detalle de uno (fetch GET /api/estacionamientos/:id)
// @HU-5.5 Crear y eliminar un estacionamiento · German — Crea (fetch POST) y elimina (fetch DELETE) un estacionamiento
// Servicio · Estacionamientos: GET y POST /api/estacionamientos; GET, PATCH y DELETE /api/estacionamientos/:id.
import { ClienteHttp } from "./ClienteHttp.js";
import { EstacionamientoDTO } from "../dto/EstacionamientoDTO.js";

export class EstacionamientoServicio extends ClienteHttp {
  // Devuelve { ok, estacionamientos: EstacionamientoDTO[] , error }.
  async listar() {
    const r = await this.get("/api/estacionamientos");
    return { ...r, estacionamientos: (r.datos.estacionamientos ?? []).map(EstacionamientoDTO.desde) };
  }

  // cambios: CambioDeEstacionamientoDTO { capacidad, activo }
  cambiar(id, cambios) {
    return this.patch(`/api/estacionamientos/${encodeURIComponent(id)}`, cambios);
  }

  // @HU-5.3 Ver el detalle de cada estacionamiento · German — Devuelve { ok, estacionamiento: EstacionamientoDTO, error }.
  async detalle(id) {
    const r = await this.get(`/api/estacionamientos/${encodeURIComponent(id)}`);
    return { ...r, estacionamiento: r.ok ? EstacionamientoDTO.desde(r.datos.estacionamiento) : null };
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German — nuevo: NuevoEstacionamientoDTO
  crear(nuevo) {
    return this.post("/api/estacionamientos", nuevo);
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German
  eliminar(id) {
    return this.delete(`/api/estacionamientos/${encodeURIComponent(id)}`);
  }
}
