// @PANTALLA Todas › La notificación del navegador (la de prueba)
// @HU-8.1 Activar las notificaciones · Manuel — La notificación de prueba que se muestra
// @HU-8.1 Activar las notificaciones · Manuel — la notificación que se muestra
/**
 * Notificación web que el sistema puede mostrar al usuario. [notificaciones]
 */
export class Notificacion {
  /**
   * Crea la notificación con título, cuerpo e ícono. [notificaciones]
   * @param {{ titulo: string, cuerpo: string, icono?: string, data?: { url: string } | null }} datos
   */
    constructor({ titulo, cuerpo, icono = "/icono-192.png", data = null }) {
    this.titulo = titulo;
    this.cuerpo = cuerpo;
    this.icono = icono;
      this.data = data;
  }

  /**
   * Convierte la notificación al formato de `registration.showNotification()`. [notificaciones]
   * @returns {{ body: string, icon: string, data?: { url: string } }}
   */
  aOpcionesDeVisualizacion() {
    return {
      body: this.cuerpo,
      icon: this.icono,
      ...(this.data ? { data: this.data } : {}),
    };
  }

  /**
   * Muestra esta notificación a través de un Service Worker ya activo.
   * La llama NotificacionControlador al enviar la prueba. [notificaciones]
   * @param {ServiceWorkerRegistration} registro
   * @returns {Promise<void>}
   */
  async mostrarEn(registro) {
    if (!registro) return;
    await registro.showNotification(this.titulo, this.aOpcionesDeVisualizacion());
  }

  /**
   * Crea la notificación de prueba que se dispara al activar el permiso (HU 8.1). [notificaciones]
   * @returns {Notificacion}
   */
  static dePrueba() {
    return new Notificacion({
      titulo: "Radar UCAB",
      cuerpo:
        "¡Notificaciones configuradas correctamente! Te avisaremos cuando haya puestos disponibles.",
      icono: "/icono-192.png",
    });
  }

  /**
   * Notificación que se muestra al entrar en la zona de la garita (HU 8.2).
   * @param {string} nombreGarita
   * @param {{ id: string, nombre: string, libres?: number } | null} estacionamiento
   * @returns {Notificacion}
   */
  static deGarita(nombreGarita = "garita de entrada de la UCAB", estacionamiento = null) {
    const tieneSugerencia =
      estacionamiento &&
      (typeof estacionamiento.id === "string" || typeof estacionamiento.id === "number") &&
      String(estacionamiento.id).length > 0;
    const libres =
      tieneSugerencia && Number.isFinite(estacionamiento.libres)
        ? ` Tiene ${estacionamiento.libres} puestos libres.`
        : "";
    return new Notificacion({
      titulo: "Radar UCAB",
      cuerpo: tieneSugerencia
        ? `Estás pasando por la ${nombreGarita}. Estacionamiento sugerido: ${estacionamiento.nombre}.${libres}`
        : `Estás pasando por la ${nombreGarita}. No pudimos consultar una recomendación ahora; abre el mapa para elegir un estacionamiento disponible.`,
      icono: "/icono-192.png",
      data: {
        url: tieneSugerencia
          ? `/mapa?estacionamiento=${encodeURIComponent(estacionamiento.id)}`
          : "/mapa",
      },
    });
  }
}
