// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Tabla «favoritos» en memoria
import { Repositorio } from "./Repositorio.js";
import { Favorito } from "../../logica/modelos/Favorito.js";
import { Usuario } from "../../logica/modelos/Usuario.js";

export class FavoritoRepositorio extends Repositorio {
  constructor(almacen) {
    super("favoritos", Favorito, almacen);
  }

  async listarDe(correo) {
    const normalizado = Usuario.normalizarCorreo(correo);
    return (await this.listar()).filter((f) => f.esDe(normalizado));
  }

  async buscarDeYEstacionamiento(correo, estacionamientoId) {
    const normalizado = Usuario.normalizarCorreo(correo);
    return (await this.listar()).find((f) => f.esDe(normalizado) && f.estacionamientoId === estacionamientoId) ?? null;
  }
}
