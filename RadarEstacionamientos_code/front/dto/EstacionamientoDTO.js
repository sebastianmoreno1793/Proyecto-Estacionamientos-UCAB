// @HU-4.2 Consultar el semáforo de ocupación · Aaron — Lo que el front recibe de cada estacionamiento: libres, porcentaje y semáforo
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Trae sinDatos (null o { motivo, ultimoAviso, minutosSinAviso })
// @HU-5.3 Ver el detalle de cada estacionamiento · German — El detalle trae además el último movimiento, las cuentas de hoy y las incidencias pendientes
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Cada estacionamiento dice cuántos puestos tiene para motos y para movilidad reducida
// DTO · Estacionamiento que llega de GET /api/estacionamientos, de GET /api/estacionamientos/:id y del canal en vivo.
export class EstacionamientoDTO {
  constructor({
    id, nombre, etiqueta, soloProfesores = false, capacidad, ocupados, libres, porcentaje, activo, semaforo,
    sinDatos = null, poligono = [], pisos = null, motos = 0, movilidadReducida = 0,
    ultimoMovimiento, entradasHoy, salidasHoy, incidenciasPendientes,
  }) {
    Object.assign(this, { id, nombre, etiqueta: etiqueta ?? nombre, soloProfesores, capacidad, ocupados, libres, porcentaje, activo, semaforo, sinDatos, poligono, pisos, motos, movilidadReducida });
    // Solo vienen en el detalle (HU 5.3).
    if (entradasHoy !== undefined) Object.assign(this, { ultimoMovimiento: ultimoMovimiento ?? null, entradasHoy, salidasHoy, incidenciasPendientes });
  }

  static desde(datos) {
    return new EstacionamientoDTO(datos);
  }
}
