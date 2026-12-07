// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Listar, marcar y quitar estacionamientos favoritos
import { ErrorDeNegocio } from "../modelos/ErrorDeNegocio.js";
import { Favorito } from "../modelos/Favorito.js";
import { FavoritoDTO } from "../dto/FavoritoDTO.js";

export class FavoritoServicio {
  #favoritos;
  #estacionamientos;

  constructor({ favoritoRepositorio, estacionamientoRepositorio }) {
    this.#favoritos = favoritoRepositorio;
    this.#estacionamientos = estacionamientoRepositorio;
  }

  async listarDe(correo) {
    const [lista, todos] = await Promise.all([
      this.#favoritos.listarDe(correo),
      this.#estacionamientos.listar(),
    ]);
    const porId = new Map(todos.map((e) => [e.id, e]));
    return lista.map((f) => FavoritoDTO.desdeModelo(f, porId.get(f.estacionamientoId) ?? null));
  }

  async marcar(correo, estacionamientoId, ahora = new Date()) {
    if (!estacionamientoId || typeof estacionamientoId !== "string" || !estacionamientoId.trim()) {
      throw new ErrorDeNegocio("Elige un estacionamiento válido.", "estacionamiento_invalido");
    }
    const idLimpio = estacionamientoId.trim();
    const estacionamiento = await this.#estacionamientos.buscarPorId(idLimpio);
    if (!estacionamiento) {
      throw new ErrorDeNegocio("Ese estacionamiento no existe.", "no_existe");
    }
    const existente = await this.#favoritos.buscarDeYEstacionamiento(correo, idLimpio);
    if (existente) {
      throw new ErrorDeNegocio("Ya tienes ese estacionamiento en favoritos.", "favorito_duplicado");
    }
    const favorito = Favorito.crear(correo, idLimpio, ahora);
    await this.#favoritos.guardar(favorito);
    return FavoritoDTO.desdeModelo(favorito, estacionamiento);
  }

  async quitar(correo, idOEstacionamiento) {
    const porId = await this.#favoritos.buscarPorId(idOEstacionamiento);
    if (porId) {
      if (!porId.esDe(correo)) {
        throw new ErrorDeNegocio("No puedes quitar el favorito de otra cuenta.", "no_es_tuyo");
      }
      await this.#favoritos.eliminar(porId.id);
      return FavoritoDTO.desdeModelo(porId, null);
    }

    const porEstacionamiento = await this.#favoritos.buscarDeYEstacionamiento(correo, idOEstacionamiento);
    if (!porEstacionamiento) {
      throw new ErrorDeNegocio("No tienes ese estacionamiento en favoritos.", "no_existe");
    }
    await this.#favoritos.eliminar(porEstacionamiento.id);
    return FavoritoDTO.desdeModelo(porEstacionamiento, null);
  }
}
