// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Un estacionamiento guardado como favorito por el usuario
// Modelo · Favorito de un usuario. Vincula su correo normalizado con el id del estacionamiento.
import { randomUUID } from "node:crypto";
import { ErrorDeNegocio } from "./ErrorDeNegocio.js";
import { Usuario } from "./Usuario.js";

export class Favorito {
  #id;
  #dueno;
  #estacionamientoId;
  #creadoEn;

  constructor({ id = randomUUID(), dueno, estacionamientoId, creadoEn }) {
    this.#id = id;
    this.#dueno = dueno;
    this.#estacionamientoId = estacionamientoId;
    this.#creadoEn = creadoEn;
  }

  get id() { return this.#id; }
  get dueno() { return this.#dueno; }
  get estacionamientoId() { return this.#estacionamientoId; }
  get creadoEn() { return this.#creadoEn; }

  esDe(correo) {
    return this.#dueno === Usuario.normalizarCorreo(correo);
  }

  static crear(dueno, estacionamientoId, ahora = new Date()) {
    if (!dueno) throw new ErrorDeNegocio("Inicia sesión para guardar estacionamientos favoritos.", "sin_usuario");
    if (!estacionamientoId || typeof estacionamientoId !== "string" || !estacionamientoId.trim()) {
      throw new ErrorDeNegocio("Elige un estacionamiento válido.", "estacionamiento_invalido");
    }
    return new Favorito({
      dueno: Usuario.normalizarCorreo(dueno),
      estacionamientoId: estacionamientoId.trim(),
      creadoEn: ahora.toISOString(),
    });
  }

  static desde(registro) {
    return new Favorito(registro);
  }

  aRegistro() {
    return {
      id: this.#id,
      dueno: this.#dueno,
      estacionamientoId: this.#estacionamientoId,
      creadoEn: this.#creadoEn,
    };
  }
}
