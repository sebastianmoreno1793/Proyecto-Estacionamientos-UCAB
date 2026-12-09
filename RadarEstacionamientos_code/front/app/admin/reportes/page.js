// @PANTALLA Admin Reportes (/admin/reportes) — gráficos de ocupación y descargas CSV/PDF
// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — Ruta /admin/reportes
// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — Ruta /admin/reportes (solo administrador)
import PantallaReportes from "@/vistas/admin/PantallaReportes";

export const metadata = { title: "Reportes de afluencia · Administración" };

export default function PaginaReportes() {
  return <PantallaReportes />;
}
