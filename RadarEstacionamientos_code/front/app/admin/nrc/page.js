// @PANTALLA Admin Catálogo NRC (/admin/nrc) — cargar el catálogo oficial de Ingeniería
// @HU-2.5 Cargar el catálogo de NRC · Samuel — Ruta /admin/nrc (solo administrador, front/middleware.js)
import PantallaCatalogoNrc from "@/vistas/admin/PantallaCatalogoNrc";

export const metadata = { title: "Catálogo NRC · Administración" };

export default function PaginaCatalogoNrc() {
  return <PantallaCatalogoNrc />;
}
