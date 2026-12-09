// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — Dirección web /api/reportes/afluencia
// GET /api/reportes/afluencia → ReporteControlador.afluencia (administrador)
import { Fabrica } from "@back/Fabrica.js";

export const GET = (peticion) => Fabrica.obtener().reporteControlador.afluencia(peticion);

export const dynamic = "force-dynamic";
