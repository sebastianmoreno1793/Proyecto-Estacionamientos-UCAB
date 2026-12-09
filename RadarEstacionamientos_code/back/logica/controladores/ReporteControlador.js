// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — GET /api/reportes/afluencia (solo administrador)
// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — GET /api/reportes/afluencia/exportar?formato=csv|pdf (solo administrador)
import { Controlador } from "./Controlador.js";

export class ReporteControlador extends Controlador {
  #acceso;
  #servicio;

  constructor({ reporteAfluenciaServicio, controlDeAcceso }) {
    super();
    this.#servicio = reporteAfluenciaServicio;
    this.#acceso = controlDeAcceso;
  }

  estadosPorMotivo() {
    return {
      ...super.estadosPorMotivo(),
      filtro_invalido: 400,
      formato_invalido: 400,
    };
  }

  // @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian
  async afluencia(peticion) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión como administrador para consultar los reportes.");
    if (!this.#acceso.esAdministrador(usuario)) {
      return this.sinPermiso("Solo el administrador puede consultar los reportes de afluencia.");
    }
    const { searchParams } = new URL(peticion.url);
    const estacionamientoId = searchParams.get("estacionamientoId") ?? "todos";
    const dia = searchParams.get("dia") ?? "todos";
    return this.atender(async () => this.responder(await this.#servicio.consultar({ estacionamientoId, dia })));
  }

  // @HU-10.3 Descargar reportes en PDF o CSV · Sebastian
  async exportar(peticion) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión como administrador para descargar los reportes.");
    if (!this.#acceso.esAdministrador(usuario)) {
      return this.sinPermiso("Solo el administrador puede descargar los reportes de afluencia.");
    }
    const { searchParams } = new URL(peticion.url);
    const formato = String(searchParams.get("formato") ?? "").trim().toLowerCase();
    const estacionamientoId = searchParams.get("estacionamientoId") ?? "todos";
    const dia = searchParams.get("dia") ?? "todos";

    if (formato !== "csv" && formato !== "pdf") {
      return this.error(400, "Formato inválido. Elige «csv» o «pdf».");
    }

    return this.atender(async () => {
      const archivo =
        formato === "csv"
          ? await this.#servicio.exportarCsv({ estacionamientoId, dia })
          : await this.#servicio.exportarPdf({ estacionamientoId, dia });
      return new Response(archivo.contenido, {
        status: 200,
        headers: {
          "Content-Type": archivo.tipoContenido,
          "Content-Disposition": `attachment; filename="${archivo.nombreArchivo}"`,
          "Cache-Control": "no-store",
        },
      });
    });
  }
}
