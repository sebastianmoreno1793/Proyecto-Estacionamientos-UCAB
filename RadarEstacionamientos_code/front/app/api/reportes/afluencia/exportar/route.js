// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — Dirección web /api/reportes/afluencia/exportar
// GET /api/reportes/afluencia/exportar?formato=csv|pdf → ReporteControlador.exportar (administrador)
import { Fabrica } from "@back/Fabrica.js";

export const GET = (peticion) => Fabrica.obtener().reporteControlador.exportar(peticion);

export const dynamic = "force-dynamic";
