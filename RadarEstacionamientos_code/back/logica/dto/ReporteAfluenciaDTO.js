// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — DTO de afluencia por hora, día y estacionamiento
// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — Estructura de datos exportable a CSV y PDF
export class ReporteAfluenciaDTO {
  constructor({ generadoEn, filtros, resumen, porHora, porDia, porEstacionamiento }) {
    this.generadoEn = generadoEn;
    this.filtros = filtros;
    this.resumen = resumen;
    this.porHora = porHora;
    this.porDia = porDia;
    this.porEstacionamiento = porEstacionamiento;
  }
}
