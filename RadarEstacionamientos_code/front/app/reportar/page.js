// @PANTALLA Reportar (/reportar) — la pantalla para reportar un problema y consultar el estado de las incidencias
// @HU-9.1 Crear una incidencia · Sebastian — Pantalla «Reportar»
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Listado debajo del formulario
// Ruta /reportar · Solo monta su vista. Desde la tarjeta del mapa llega con ?estacionamiento=<id> y ese
// ya viene elegido. La sesión la revisa front/middleware.js.
import PantallaReportar from "@/vistas/reportar/PantallaReportar";

export const metadata = { title: "Reportar una incidencia" };

export default async function PaginaReportar({ searchParams }) {
  const { estacionamiento = "" } = await searchParams;
  return (
    <main className="pantalla">
      <h1>Reportar</h1>
      <PantallaReportar elegido={estacionamiento} />
    </main>
  );
}
