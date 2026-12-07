// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Dirección web /api/favoritos/[id]
// DELETE /api/favoritos/:id → FavoritoControlador.quitar
import { Fabrica } from "@back/Fabrica.js";

export const DELETE = (peticion, contexto) => Fabrica.obtener().favoritoControlador.quitar(peticion, contexto);

export const dynamic = "force-dynamic";
