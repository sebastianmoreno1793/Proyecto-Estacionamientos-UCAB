// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Dirección web PATCH /api/incidencias/:id
// @HU-9.4 Eliminar una incidencia · Sebastian — Dirección web DELETE /api/incidencias/:id
// LA RUTA: no sabe qué le llega, solo se lo pasa a su controlador del back (back/logica/controladores/).
// PATCH  /api/incidencias/<id> → IncidenciaControlador.actualizarEstado   [api] [postman]
// DELETE /api/incidencias/<id> → IncidenciaControlador.eliminar           [api] [postman]
import { Fabrica } from "@back/Fabrica.js";

export const PATCH = (peticion, contexto) => Fabrica.obtener().incidenciaControlador.actualizarEstado(peticion, contexto);
export const DELETE = (peticion, contexto) => Fabrica.obtener().incidenciaControlador.eliminar(peticion, contexto);

export const dynamic = "force-dynamic"; // datos en vivo: nunca se guardan en caché
