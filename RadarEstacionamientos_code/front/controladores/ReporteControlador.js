// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — Control de la pantalla Administrar › Reportes
// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — Valida el formato y arma la URL de descarga CSV/PDF
import { Controlador } from "./Controlador.js";
import { ReporteServicio } from "../servicios/ReporteServicio.js";

export class ReporteControlador extends Controlador {
  static FORMATOS = ["csv", "pdf"];
  #servicio;

  constructor({ navegador, servicio = new ReporteServicio() } = {}) {
    super({ navegador });
    this.#servicio = servicio;
  }

  async consultar(filtros = {}) {
    const r = await this.#servicio.consultar(filtros);
    if (!r.ok) return this.muestra("MensajeError", { error: r.error });
    return this.muestra("MensajeReporte", { reporte: r.datos });
  }

  urlDescarga(formato, filtros = {}) {
    const limpio = String(formato ?? "").trim().toLowerCase();
    if (!ReporteControlador.FORMATOS.includes(limpio)) {
      return this.muestra("MensajeDatosNoValidos", { error: "El formato del reporte debe ser CSV o PDF." });
    }
    return this.muestra("UrlDescarga", { url: this.#servicio.urlExportacion(limpio, filtros), formato: limpio });
  }
}
