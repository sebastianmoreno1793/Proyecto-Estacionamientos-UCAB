// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Cliente HTTP /api/favoritos
import { ClienteHttp } from "./ClienteHttp.js";

export class FavoritoServicio extends ClienteHttp {
  async listar() {
    const r = await this.get("/api/favoritos");
    return r.ok ? (r.datos.favoritos ?? []) : [];
  }

  marcar(estacionamientoId) {
    return this.post("/api/favoritos", { estacionamientoId });
  }

  quitar(idOEstacionamiento) {
    return this.delete(`/api/favoritos/${encodeURIComponent(idOEstacionamiento)}`);
  }
}
