// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Dirección web /api/mis-nrc/:nrc para elegir edificio y aula o quitar el NRC
// LA RUTA: no sabe qué le llega, solo lo pasa a NrcControlador.
// PATCH  /api/mis-nrc/<nrc> → NrcControlador.asignarUbicacion
// DELETE /api/mis-nrc/<nrc> → NrcControlador.quitar
import { Fabrica } from "@back/Fabrica.js";

export const PATCH = (peticion, contexto) => Fabrica.obtener().nrcControlador.asignarUbicacion(peticion, contexto);
export const DELETE = (peticion, contexto) => Fabrica.obtener().nrcControlador.quitar(peticion, contexto);

export const dynamic = "force-dynamic";
