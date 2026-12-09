// @PANTALLA Admin Incidencias (/admin/incidencias) — gestión de incidencias para vigilancia/administración
// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Ruta /admin/incidencias
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Ruta /admin/incidencias
// @HU-9.4 Eliminar una incidencia · Sebastian — Ruta /admin/incidencias
// Solo el administrador llega aquí (front/middleware.js).
import PantallaIncidencias from "@/vistas/admin/PantallaIncidencias";

export const metadata = { title: "Incidencias · Administración" };

export default function PaginaAdminIncidencias() {
  return <PantallaIncidencias />;
}
