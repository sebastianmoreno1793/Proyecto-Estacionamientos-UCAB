// @HU-1.1 Crear cuenta con el correo institucional · Samuel — La sesión abierta: un código secreto (la cookie radar_sesion) y de quién es
// @HU-1.3 Mantener la sesión iniciada de forma segura · Samuel — Vigencia acotada, expiración y renovación segura de la sesión
// Modelo · Sesión iniciada. El código viaja en la cookie httpOnly «radar_sesion».
import { randomUUID } from "node:crypto";

export class Sesion {
  static COOKIE = "radar_sesion";
  static DURACION_SEGUNDOS = 7 * 24 * 60 * 60;
  static DURACION_MS = Sesion.DURACION_SEGUNDOS * 1000;

  #codigo;
  #correo;
  #abiertaEn;
  #expiraEn;

  constructor({ codigo, correo, abiertaEn, expiraEn }) {
    this.#codigo = codigo;
    this.#correo = correo;
    this.#abiertaEn = abiertaEn;
    this.#expiraEn = expiraEn ?? new Date(new Date(abiertaEn).getTime() + Sesion.DURACION_MS).toISOString();
  }

  // El código es el identificador.
  get id() { return this.#codigo; }
  get codigo() { return this.#codigo; }
  get correo() { return this.#correo; }
  get abiertaEn() { return this.#abiertaEn; }
  get expiraEn() { return this.#expiraEn; }

  // @HU-1.3 Mantener la sesión iniciada de forma segura · Samuel
  estaVigente(ahora = new Date()) {
    return ahora.getTime() < new Date(this.#expiraEn).getTime();
  }

  renovar(ahora = new Date(), duracionMs = Sesion.DURACION_MS) {
    this.#expiraEn = new Date(ahora.getTime() + duracionMs).toISOString();
    return this;
  }

  static abrir(correo, ahora = new Date(), duracionMs = Sesion.DURACION_MS) {
    return new Sesion({
      codigo: randomUUID(),
      correo,
      abiertaEn: ahora.toISOString(),
      expiraEn: new Date(ahora.getTime() + duracionMs).toISOString(),
    });
  }

  static desde(registro) {
    return new Sesion(registro);
  }

  aRegistro() {
    return { codigo: this.#codigo, correo: this.#correo, abiertaEn: this.#abiertaEn, expiraEn: this.#expiraEn };
  }
}
