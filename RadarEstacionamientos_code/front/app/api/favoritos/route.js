// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Dirección web /api/favoritos
// GET  /api/favoritos → FavoritoControlador.listar
// POST /api/favoritos → FavoritoControlador.marcar
import { Fabrica } from "@back/Fabrica.js";

export const GET = (peticion) => Fabrica.obtener().favoritoControlador.listar(peticion);
export const POST = (peticion) => Fabrica.obtener().favoritoControlador.marcar(peticion);

export const dynamic = "force-dynamic";
