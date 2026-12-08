// @HU-7.1 Recomendar por horario · La ruta delega la recomendación autenticada al back.
import { Fabrica } from "@back/Fabrica.js";

export const GET = (peticion) => Fabrica.obtener().sugerenciaControlador.sugerirPorHorario(peticion);

export const dynamic = "force-dynamic";
