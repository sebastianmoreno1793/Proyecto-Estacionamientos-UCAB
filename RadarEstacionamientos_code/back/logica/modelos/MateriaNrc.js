// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Materia del catálogo de Ingeniería con horario y detección de choques
// Modelo · Materia del catálogo de NRC (Escuela de Ingeniería).
import { ErrorDeNegocio } from "./ErrorDeNegocio.js";

export class MateriaNrc {
  #nrc;
  #materia;
  #escuela;
  #bloques;

  constructor({ nrc, materia, escuela = "Ingeniería", bloques = [] }) {
    this.#nrc = MateriaNrc.normalizarCodigo(nrc);
    this.#materia = materia;
    this.#escuela = escuela;
    this.#bloques = bloques.map((b) => ({ ...b }));
  }

  get id() { return this.#nrc; }
  get nrc() { return this.#nrc; }
  get materia() { return this.#materia; }
  get escuela() { return this.#escuela; }
  get bloques() { return this.#bloques.map((b) => ({ ...b })); }

  static normalizarCodigo(nrc) {
    return String(nrc ?? "").trim();
  }

  static validarCodigo(nrc) {
    const limpio = MateriaNrc.normalizarCodigo(nrc);
    if (!/^\d{5}$/.test(limpio)) {
      throw new ErrorDeNegocio("El NRC debe tener exactamente 5 dígitos numéricos (ej. 10421).", "formato_invalido");
    }
    return limpio;
  }

  // Convierte "HH:MM" a minutos desde medianoche para comparar traslapes.
  static minutosDe(hora) {
    const [hh, mm] = String(hora).split(":").map(Number);
    return hh * 60 + mm;
  }

  // Dos bloques chocan si son el mismo día y sus intervalos [inicio, fin) se traslapan.
  static bloquesChocan(a, b) {
    if (a.dia !== b.dia) return false;
    return MateriaNrc.minutosDe(a.inicio) < MateriaNrc.minutosDe(b.fin) && MateriaNrc.minutosDe(b.inicio) < MateriaNrc.minutosDe(a.fin);
  }

  seSolapaCon(otra) {
    return this.#bloques.some((b1) => otra.bloques.some((b2) => MateriaNrc.bloquesChocan(b1, b2)));
  }

  horarioEnTexto() {
    return this.#bloques.map((b) => `${b.dia} ${b.inicio}–${b.fin}`).join(" · ");
  }

  static desde(registro) {
    return new MateriaNrc(registro);
  }

  aRegistro() {
    return {
      nrc: this.#nrc,
      materia: this.#materia,
      escuela: this.#escuela,
      bloques: this.bloques,
    };
  }
}
