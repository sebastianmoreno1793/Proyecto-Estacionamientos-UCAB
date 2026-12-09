// @HU-9.1 Crear una incidencia · Sebastian — Lo que llega del formulario y lo que se devuelve, sin el correo de quien reporta
// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — DTO de cambio de estado y nombreEstado/actualizadaEn
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Salida pública sin exponer reportadaPor
// DTO · Incidencia.
export class IncidenciaDTO {
  constructor(datos) {
    Object.assign(this, datos);
  }

  // { "estacionamientoId": "est-playa", "tipo": "conos_atravesados" }
  static desdeCuerpo(cuerpo) {
    return new IncidenciaDTO({ estacionamientoId: String(cuerpo.estacionamientoId ?? ""), tipo: String(cuerpo.tipo ?? "") });
  }

  // @HU-9.2 Actualizar el estado de una incidencia · Sebastian
  // { "estado": "en_proceso" }
  static cambioDeEstado(cuerpo) {
    return new IncidenciaDTO({ estado: String(cuerpo.estado ?? "").trim() });
  }

  // Lo que se muestra o emite: sin el correo de quien la reportó. `estacionamiento` (opcional) da la etiqueta.
  static desdeModelo(incidencia, estacionamiento = null) {
    return new IncidenciaDTO({
      id: incidencia.id,
      estacionamientoId: incidencia.estacionamientoId,
      estacionamiento: estacionamiento?.etiqueta ?? incidencia.estacionamientoId,
      tipo: incidencia.tipo,
      nombreTipo: incidencia.nombreDelTipo(),
      estado: incidencia.estado,
      nombreEstado: incidencia.nombreDelEstado(),
      reportadaEn: incidencia.reportadaEn,
      actualizadaEn: incidencia.actualizadaEn,
    });
  }
}
