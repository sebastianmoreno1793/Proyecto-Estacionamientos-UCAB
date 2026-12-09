"use client";
// @HU-8.2 Recibir el aviso al pasar por la garita · Manuel — Monitorea geolocalización y dispara la notificación al acercarse a la garita
// @HU-8.3 Abrir el mapa con el estacionamiento sugerido · Manuel — Enlaza la notificación con el estacionamiento recomendado en el mapa

import { useEffect, useState } from "react";
import {
  NotificacionControlador,
  notificacionControlador,
} from "@/controladores/NotificacionControlador";
import { MonitorGarita } from "@/notificaciones/MonitorGarita";
import estilos from "./MonitorUbicacionGarita.module.css";

function mensajeDeError(error) {
  if (error?.code === 1) return "Permite el acceso a la ubicación para recibir el aviso de la garita.";
  if (error?.code === 2) return "No se pudo determinar tu ubicación. Comprueba la señal GPS.";
  if (error?.code === 3) return "La ubicación tardó demasiado. Se volverá a intentar.";
  return error instanceof Error ? error.message : "No se pudo iniciar el monitoreo de ubicación.";
}

export default function MonitorUbicacionGarita() {
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    let monitor = null;
    const actualizar = () => {
      const activadas =
        notificacionControlador.obtenerPreferencia() ===
        NotificacionControlador.PREFERENCIA_ACTIVADAS;
      if (activadas && !monitor) {
        monitor = new MonitorGarita({ notificacionCtrl: notificacionControlador });
        try {
          monitor.iniciar((error) => setMensaje(mensajeDeError(error)));
          setMensaje("");
        } catch (error) {
          monitor = null;
          setMensaje(mensajeDeError(error));
        }
      } else if (!activadas && monitor) {
        monitor.detener();
        monitor = null;
        setMensaje("");
      }
    };

    window.addEventListener(NotificacionControlador.EVENTO_CAMBIO_PREFERENCIA, actualizar);
    actualizar();
    return () => {
      window.removeEventListener(NotificacionControlador.EVENTO_CAMBIO_PREFERENCIA, actualizar);
      monitor?.detener();
    };
  }, []);

  if (!mensaje) return null;
  return (
    <p className={estilos.estado} role="status" aria-live="polite">
      {mensaje}
    </p>
  );
}
