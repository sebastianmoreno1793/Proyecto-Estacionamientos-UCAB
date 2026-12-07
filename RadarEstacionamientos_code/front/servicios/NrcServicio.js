// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Pide el catálogo de Ingeniería y registra/lista NRC del usuario (fetch)
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Actualiza edificio y aula o quita un NRC (fetch)
// @HU-2.5 Cargar el catálogo de NRC · Samuel — Envía el catálogo completo al administrador (POST /api/nrc)
// Servicio · NRC: /api/nrc, /api/mis-nrc y /api/mis-nrc/:nrc.
import { ClienteHttp } from "./ClienteHttp.js";

export class NrcServicio extends ClienteHttp {
  async catalogo() {
    const r = await this.get("/api/nrc");
    return r.datos.catalogo ?? [];
  }

  buscarEnCatalogo(codigo) {
    return this.get(`/api/nrc?codigo=${encodeURIComponent(codigo)}`);
  }

  async listar() {
    const r = await this.get("/api/mis-nrc");
    return r.datos.nrc ?? [];
  }

  registrar(datos) {
    return this.post("/api/mis-nrc", datos);
  }

  asignarUbicacion(nrc, ubicacion) {
    return this.patch(`/api/mis-nrc/${encodeURIComponent(nrc)}`, ubicacion);
  }

  quitar(nrc) {
    return this.delete(`/api/mis-nrc/${encodeURIComponent(nrc)}`);
  }

  // @HU-2.5 Cargar el catálogo de NRC · Samuel
  cargarCatalogo(catalogo) {
    return this.post("/api/nrc", { catalogo });
  }
}
