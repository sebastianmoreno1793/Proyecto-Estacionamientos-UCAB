// @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — Dirección web PATCH /api/estacionamientos/:id
// LA RUTA: no sabe qué le llega, solo se lo pasa a su controlador del back (back/logica/controladores/).
// @HU-5.3 Ver el detalle de cada estacionamiento · German — GET /api/estacionamientos/:id
// @HU-5.5 Crear y eliminar un estacionamiento · German — DELETE /api/estacionamientos/:id
// GET    /api/estacionamientos/<id> → EstacionamientoControlador.detalle    [api] [postman]
// PATCH  /api/estacionamientos/<id> → EstacionamientoControlador.cambiar    [api] [postman]
// DELETE /api/estacionamientos/<id> → EstacionamientoControlador.eliminar   [api] [postman]
import { Fabrica } from "@back/Fabrica.js";

export const GET = (peticion, contexto) => Fabrica.obtener().estacionamientoControlador.detalle(peticion, contexto);
export const PATCH = (peticion, contexto) => Fabrica.obtener().estacionamientoControlador.cambiar(peticion, contexto);
export const DELETE = (peticion, contexto) => Fabrica.obtener().estacionamientoControlador.eliminar(peticion, contexto);

export const dynamic = "force-dynamic"; // datos en vivo: nunca se guardan en caché
