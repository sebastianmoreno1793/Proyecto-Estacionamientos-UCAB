// Pantalla de Inicio (/): edificios, sugerencia (HU 7.2), total y estacionamientos (HU 4.2).
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Notificaciones from "@/componentes/Notificaciones";
import MonitorUbicacionGarita from "@/componentes/MonitorUbicacionGarita";
import Inicio from "@/componentes/Inicio";
import { listarEdificios } from "@back/logica/edificios/datos";
import { obtenerUsuarioActual } from "@/servidor/sesion";

export const metadata = { title: "Radar UCAB" };

// HU 1.1: solo entra quien inició sesión. El servidor arma la lista de edificios (HU 6.1);
// lo demás lo pide el navegador (ver components/Inicio.js).
export default async function PaginaInicio() {
  await connection();
  if (!(await obtenerUsuarioActual())) redirect("/entrar");
  const edificios = (await listarEdificios()).filter((e) => e.ubicacion); // sin ubicación no hay sugerencia

  return (
    <>
      <h1 className="oculto-visual">Radar de Estacionamientos UCAB</h1>
      <Inicio edificios={edificios} />
      {/* HU 8.1: la primera vez se pide permiso para las notificaciones. */}
      <Notificaciones modo="invitacion" />
      {/* HU 8.2: la geolocalización solo se activa si el usuario habilitó notificaciones. */}
      <MonitorUbicacionGarita />
    </>
  );
}
