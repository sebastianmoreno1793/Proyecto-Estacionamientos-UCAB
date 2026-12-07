// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Control para listar, marcar y quitar estacionamientos favoritos
import { Controlador } from "./Controlador.js";
import { FavoritoServicio } from "../servicios/FavoritoServicio.js";

export class FavoritoControlador extends Controlador {
  #servicio;

  constructor({ navegador, servicio = new FavoritoServicio() } = {}) {
    super({ navegador });
    this.#servicio = servicio;
  }

  listar() {
    return this.#servicio.listar();
  }

  async alternar(estacionamientoId, esFavorito) {
    if (!estacionamientoId) {
      return this.muestra("MensajeDatosNoValidos", { error: "Elige un estacionamiento válido." });
    }
    const r = esFavorito
      ? await this.#servicio.quitar(estacionamientoId)
      : await this.#servicio.marcar(estacionamientoId);
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error });
    return this.muestra(esFavorito ? "MensajeFavoritoQuitado" : "MensajeFavoritoGuardado", {
      mensaje: esFavorito ? "Quitado de tus favoritos." : "Guardado en tus favoritos.",
      favorito: r.datos.favorito,
      esFavorito: !esFavorito,
    });
  }

  async quitar(idOEstacionamiento) {
    const r = await this.#servicio.quitar(idOEstacionamiento);
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error });
    return this.muestra("MensajeFavoritoQuitado", {
      mensaje: "Quitado de tus favoritos.",
      favorito: r.datos.favorito,
    });
  }
}
