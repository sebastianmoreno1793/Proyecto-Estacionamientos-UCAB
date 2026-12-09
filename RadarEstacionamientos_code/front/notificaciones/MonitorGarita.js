// @HU-8.2 Recibir el aviso al pasar por la garita · Manuel — Detecta entrada a la garita con cooldown y envía notificación push
// @HU-8.3 Abrir el mapa con el estacionamiento sugerido · Manuel — Adjunta la ruta de destino al mapa al tocar la notificación
import {
  NotificacionControlador,
  notificacionControlador,
} from "../controladores/NotificacionControlador.js";
// @HU-8.2 Recibir el aviso al pasar por la garita · Manuel — Detecta entrada a la garita con cooldown y envía notificación push
// @HU-8.3 Abrir el mapa con el estacionamiento sugerido · Manuel — Adjunta la ruta de destino al mapa al tocar la notificación
import { SugerenciaServicio } from "../servicios/SugerenciaServicio.js";
// @HU-8.2 Recibir el aviso al pasar por la garita · Manuel — Detecta entrada a la garita con cooldown y envía notificación push
// @HU-8.3 Abrir el mapa con el estacionamiento sugerido · Manuel — Adjunta la ruta de destino al mapa al tocar la notificación
import { Notificacion } from "../modelos/Notificacion.js";
// @HU-8.2 Recibir el aviso al pasar por la garita · Manuel — Detecta entrada a la garita con cooldown y envía notificación push
// @HU-8.3 Abrir el mapa con el estacionamiento sugerido · Manuel — Adjunta la ruta de destino al mapa al tocar la notificación
import { GARITA_ENTRADA_UCAB } from "./Garita.js";

export class MonitorGarita {
  static CLAVE_ULTIMO_AVISO = "notificaciones_garita_ultimo_aviso";
  static COOLDOWN_MS = 30 * 60 * 1000;

  constructor({
    geolocationApi,
    notificacionCtrl = notificacionControlador,
    sugerenciaServicio = new SugerenciaServicio(),
    almacenamiento,
    garita = GARITA_ENTRADA_UCAB,
    cooldownMs = MonitorGarita.COOLDOWN_MS,
    reloj = Date.now,
  } = {}) {
    if (!notificacionCtrl) {
      throw new TypeError("Se requiere una instancia de NotificacionControlador.");
    }
    if (!sugerenciaServicio) {
      throw new TypeError("Se requiere un servicio de sugerencias.");
    }
    if (!Number.isFinite(cooldownMs) || cooldownMs < 0) {
      throw new RangeError("El cooldown debe ser un número no negativo.");
    }

    this.geolocationApi = geolocationApi;
    this.notificacionCtrl = notificacionCtrl;
    this.sugerenciaServicio = sugerenciaServicio;
    this.almacenamiento = almacenamiento;
    this.garita = garita;
    this.cooldownMs = cooldownMs;
    this.reloj = reloj;
    this.watchId = null;
    this.dentroDelRadio = false;
    this.activo = false;
  }

  #obtenerGeolocalizacion() {
    if (this.geolocationApi !== undefined) return this.geolocationApi;
    if (typeof window === "undefined" || typeof navigator === "undefined") return null;
    return navigator.geolocation ?? null;
  }

  #obtenerAlmacenamiento() {
    if (this.almacenamiento !== undefined) return this.almacenamiento;
    if (typeof window === "undefined" || typeof localStorage === "undefined") return null;
    return localStorage;
  }

  iniciar(alError = (error) => console.error("Error al monitorear la ubicación de la garita:", error)) {
    if (this.watchId !== null) return this.watchId;
    const geolocalizacion = this.#obtenerGeolocalizacion();
    if (!geolocalizacion || typeof geolocalizacion.watchPosition !== "function") {
      throw new Error("Este navegador no permite acceder a la ubicación.");
    }

    this.activo = true;
    try {
      this.watchId = geolocalizacion.watchPosition(
        ({ coords }) => {
          if (!this.activo) return;
          this.procesarUbicacion([coords.latitude, coords.longitude]).catch(alError);
        },
        (error) => {
          if (this.activo) alError(error);
        },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 },
      );
    } catch (error) {
      this.activo = false;
      throw error;
    }
    return this.watchId;
  }

  detener() {
    if (this.watchId === null) return;
    this.activo = false;
    this.#obtenerGeolocalizacion()?.clearWatch(this.watchId);
    this.watchId = null;
  }

  async procesarUbicacion(ubicacionUsuario) {
    const dentroAhora = this.garita.estaDentroDelRadio(ubicacionUsuario);
    const acabaDeEntrar = dentroAhora && !this.dentroDelRadio;
    this.dentroDelRadio = dentroAhora;
    if (!acabaDeEntrar) return false;
    if (
      this.notificacionCtrl.obtenerPreferencia() !==
      NotificacionControlador.PREFERENCIA_ACTIVADAS
    ) {
      return false;
    }

    const almacenamiento = this.#obtenerAlmacenamiento();
    const ultimoAvisoGuardado = almacenamiento?.getItem(MonitorGarita.CLAVE_ULTIMO_AVISO);
    if (ultimoAvisoGuardado !== null && ultimoAvisoGuardado !== undefined) {
      const ultimoAviso = Number(ultimoAvisoGuardado);
      if (Number.isFinite(ultimoAviso) && this.reloj() - ultimoAviso < this.cooldownMs) {
        return false;
      }
    }

    const sugerido = await this.#obtenerSugerencia();
    const enviada = await this.notificacionCtrl.enviarNotificacion(
      Notificacion.deGarita(this.garita.nombre, sugerido),
    );
    if (enviada) {
      almacenamiento?.setItem(MonitorGarita.CLAVE_ULTIMO_AVISO, String(this.reloj()));
    }
    return enviada;
  }

  async #obtenerSugerencia() {
    const respuesta = await this.sugerenciaServicio.sugerirPorHorario();
    if (!respuesta?.ok) return null;
    const sugerido = respuesta.datos?.sugerido;
    if (
      !sugerido ||
      (typeof sugerido.id !== "string" && typeof sugerido.id !== "number") ||
      !String(sugerido.id).length ||
      typeof sugerido.nombre !== "string" ||
      !sugerido.nombre.trim()
    ) {
      return null;
    }
    return sugerido;
  }
}
