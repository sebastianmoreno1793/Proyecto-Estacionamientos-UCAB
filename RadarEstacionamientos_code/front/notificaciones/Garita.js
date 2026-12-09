// @HU-8.2 Recibir el aviso al pasar por la garita · Manuel — Modela el perímetro GPS de la garita de entrada UCAB
import { distanciaEnMetros } from "../../back/logica/utilidades/geografia.js";

export class Garita {
  static RADIO_DETECCION_METROS = 50;

  #nombre;
  #coordenadas;
  #radioDeteccionMetros;

  constructor({
    nombre = "garita de entrada de la UCAB",
    coordenadas = [10.465055, -66.97326],
    radioDeteccionMetros = Garita.RADIO_DETECCION_METROS,
  } = {}) {
    this.#nombre = nombre;
    this.#coordenadas = Garita.#validarCoordenadas(coordenadas);
    if (!Number.isFinite(radioDeteccionMetros) || radioDeteccionMetros < 0) {
      throw new RangeError("El radio de detección debe ser un número no negativo.");
    }
    this.#radioDeteccionMetros = radioDeteccionMetros;
  }

  get nombre() {
    return this.#nombre;
  }

  get coordenadas() {
    return [...this.#coordenadas];
  }

  get radioDeteccionMetros() {
    return this.#radioDeteccionMetros;
  }

  static #validarCoordenadas(coordenadas) {
    if (
      !Array.isArray(coordenadas) ||
      coordenadas.length !== 2 ||
      !Number.isFinite(coordenadas[0]) ||
      !Number.isFinite(coordenadas[1]) ||
      Math.abs(coordenadas[0]) > 90 ||
      Math.abs(coordenadas[1]) > 180
    ) {
      throw new TypeError("Las coordenadas deben ser [latitud, longitud] válidas.");
    }
    return [...coordenadas];
  }

  estaDentroDelRadio(ubicacionUsuario) {
    const ubicacion = Garita.#validarCoordenadas(ubicacionUsuario);
    return distanciaEnMetros(this.#coordenadas, ubicacion) <= this.#radioDeteccionMetros;
  }
}

export const GARITA_ENTRADA_UCAB = new Garita();
