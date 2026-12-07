// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Inscripción de un NRC por usuario con horario automático
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Asocia edificio del catálogo UCAB y aula a cada NRC
// Modelo · Inscripción de NRC de un usuario.
import { ErrorDeNegocio } from "./ErrorDeNegocio.js";
import { MateriaNrc } from "./MateriaNrc.js";
import { Usuario } from "./Usuario.js";

export class InscripcionNrc {
  static LARGO_MAXIMO_AULA = 20;

  #id;
  #dueno;
  #nrc;
  #materia;
  #escuela;
  #bloques;
  #edificioId;
  #edificioNombre;
  #aula;
  #registradoEn;

  constructor({
    id,
    dueno,
    nrc,
    materia,
    escuela = "Ingeniería",
    bloques = [],
    edificioId = null,
    edificioNombre = null,
    aula = null,
    registradoEn,
  }) {
    this.#id = id ?? InscripcionNrc.crearId(dueno, nrc);
    this.#dueno = Usuario.normalizarCorreo(dueno);
    this.#nrc = MateriaNrc.normalizarCodigo(nrc);
    this.#materia = materia;
    this.#escuela = escuela;
    this.#bloques = bloques.map((b) => ({ ...b }));
    this.#edificioId = edificioId ?? null;
    this.#edificioNombre = edificioNombre ?? null;
    this.#aula = aula ?? null;
    this.#registradoEn = registradoEn;
  }

  get id() { return this.#id; }
  get dueno() { return this.#dueno; }
  get nrc() { return this.#nrc; }
  get materia() { return this.#materia; }
  get escuela() { return this.#escuela; }
  get bloques() { return this.#bloques.map((b) => ({ ...b })); }
  get edificioId() { return this.#edificioId; }
  get edificioNombre() { return this.#edificioNombre; }
  get aula() { return this.#aula; }
  get registradoEn() { return this.#registradoEn; }

  static crearId(dueno, nrc) {
    return `${Usuario.normalizarCorreo(dueno)}::${MateriaNrc.normalizarCodigo(nrc)}`;
  }

  esDe(correo) {
    return this.#dueno === Usuario.normalizarCorreo(correo);
  }

  tieneUbicacion() {
    return Boolean(this.#edificioId && this.#aula);
  }

  horarioEnTexto() {
    return this.#bloques.map((b) => `${b.dia} ${b.inicio}–${b.fin}`).join(" · ");
  }

  // Revisa si el horario de este NRC choca con otro NRC ya inscrito por el usuario.
  chocaCon(otra) {
    return this.#bloques.some((b1) => otra.bloques.some((b2) => MateriaNrc.bloquesChocan(b1, b2)));
  }

  // @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — el aula la indica el usuario eligiendo el edificio de la lista
  asignarUbicacion({ edificio, aula }) {
    if (!edificio) throw new ErrorDeNegocio("Elige un edificio de la lista.", "edificio_no_existe");
    const aulaLimpia = InscripcionNrc.validarAula(aula);
    this.#edificioId = edificio.id;
    this.#edificioNombre = edificio.nombre;
    this.#aula = aulaLimpia;
  }

  static validarAula(aula) {
    const texto = String(aula ?? "").trim();
    if (!texto || !/[\p{L}\p{N}]/u.test(texto)) {
      throw new ErrorDeNegocio("Indica el aula de este NRC (por ejemplo A-204).", "aula_invalida");
    }
    if (texto.length > InscripcionNrc.LARGO_MAXIMO_AULA) {
      throw new ErrorDeNegocio(`El aula no puede tener más de ${InscripcionNrc.LARGO_MAXIMO_AULA} caracteres.`, "aula_invalida");
    }
    return texto;
  }

  // @HU-2.3 Registrar mis NRC (horario automático) · Samuel — siempre ligado a un usuario y al catálogo de Ingeniería
  static crear(dueno, materiaCatalogo, ubicacion = null, ahora = new Date()) {
    if (!dueno) throw new ErrorDeNegocio("Inicia sesión para registrar tus NRC.", "sin_usuario");
    const correo = Usuario.normalizarCorreo(dueno);
    const modelo = new InscripcionNrc({
      dueno: correo,
      nrc: materiaCatalogo.nrc,
      materia: materiaCatalogo.materia,
      escuela: materiaCatalogo.escuela,
      bloques: materiaCatalogo.bloques,
      registradoEn: ahora.toISOString(),
    });
    if (ubicacion) modelo.asignarUbicacion(ubicacion);
    return modelo;
  }

  static desde(registro) {
    return new InscripcionNrc(registro);
  }

  aRegistro() {
    return {
      id: this.#id,
      dueno: this.#dueno,
      nrc: this.#nrc,
      materia: this.#materia,
      escuela: this.#escuela,
      bloques: this.bloques,
      edificioId: this.#edificioId,
      edificioNombre: this.#edificioNombre,
      aula: this.#aula,
      registradoEn: this.#registradoEn,
    };
  }
}
