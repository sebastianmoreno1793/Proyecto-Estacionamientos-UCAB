// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — Cliente HTTP /api/reportes/afluencia
// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — Construye URL de descarga /api/reportes/afluencia/exportar
import { ClienteHttp } from "./ClienteHttp.js";

export class ReporteServicio extends ClienteHttp {
  consultar({ estacionamientoId = "todos", dia = "todos" } = {}) {
    const params = new URLSearchParams({ estacionamientoId, dia });
    return this.get(`/api/reportes/afluencia?${params.toString()}`);
  }

  urlExportacion(formato, { estacionamientoId = "todos", dia = "todos" } = {}) {
    const params = new URLSearchParams({ formato, estacionamientoId, dia });
    return `/api/reportes/afluencia/exportar?${params.toString()}`;
  }
}
