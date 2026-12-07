// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Dirección web /api/mis-nrc para listar y registrar NRC del usuario
// LA RUTA: no sabe qué le llega, solo lo pasa a NrcControlador.
// GET  /api/mis-nrc → NrcControlador.listar
// POST /api/mis-nrc → NrcControlador.registrar
import { Fabrica } from "@back/Fabrica.js";

export const GET = (peticion) => Fabrica.obtener().nrcControlador.listar(peticion);
export const POST = (peticion) => Fabrica.obtener().nrcControlador.registrar(peticion);

export const dynamic = "force-dynamic";
