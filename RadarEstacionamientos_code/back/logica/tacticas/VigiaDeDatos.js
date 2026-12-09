// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Decide si el dato de un estacionamiento ya no es confiable
// Táctica de DISPONIBILIDAD · Avisar cuando un dato puede estar viejo. Junta lo que ya saben las otras
// dos tácticas: MonitorDeSensores (el sensor dejó de avisar: timeout) y FiltroDeAvisos (el sensor
// manda avisos imposibles: falla). Si pasa cualquiera de las dos, los libres de ese estacionamiento
// no se pueden tomar como ciertos, y el mapa lo dice en vez de pintarlo de verde o de rojo.
// Un estacionamiento cerrado nunca se marca: ya dice «Cerrado» y no espera avisos.

export class VigiaDeDatos {
  static SIN_AVISO = "sin_aviso";
  static SENSOR_CON_FALLA = "sensor_con_falla";

  #monitor;
  #filtro;
  #marcados = new Set(); // ids que en la última revisión estaban sin datos

  constructor({ monitorDeSensores, filtroDeAvisos }) {
    this.#monitor = monitorDeSensores;
    this.#filtro = filtroDeAvisos;
  }

  // @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron
  // REGLA DE NEGOCIO: null si el dato es confiable; si no,
  // { motivo, ultimoAviso (ISO o null), minutosSinAviso }.
  sinDatosDe(estacionamiento, ahora = new Date()) {
    if (!estacionamiento?.activo) return null;
    const id = estacionamiento.id;
    const ultimo = this.#monitor.ultimoAvisoDe(id);
    const desde = ultimo ?? this.#monitor.inicio;
    const base = {
      ultimoAviso: ultimo ? ultimo.toISOString() : null,
      minutosSinAviso: Math.max(0, Math.floor((ahora - desde) / 60000)),
    };
    if (this.#filtro.sensoresConFalla().includes(id)) return { motivo: VigiaDeDatos.SENSOR_CON_FALLA, ...base };
    if (this.#monitor.estaCaido(id, ahora)) return { motivo: VigiaDeDatos.SIN_AVISO, ...base };
    return null;
  }

  // @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron
  // Revisa todos y devuelve los que cambiaron desde la última revisión (entraron o salieron de «sin
  // datos»), para avisarlos por el canal en vivo sin esperar a que alguien recargue.
  cambiosDesdeLaUltimaRevision(estacionamientos, ahora = new Date()) {
    const cambiaron = [];
    const ahoraMarcados = new Set();
    for (const e of estacionamientos) {
      const sinDatos = this.sinDatosDe(e, ahora) !== null;
      if (sinDatos) ahoraMarcados.add(e.id);
      if (sinDatos !== this.#marcados.has(e.id)) cambiaron.push(e);
    }
    this.#marcados = ahoraMarcados;
    return cambiaron;
  }

  reiniciar() {
    this.#marcados.clear();
  }
}
