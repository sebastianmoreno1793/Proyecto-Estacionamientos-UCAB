// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Registra NRC del catálogo de Ingeniería sin duplicados ni choques de horario
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Asocia edificio del catálogo UCAB y aula a un NRC registrado
// @HU-2.5 Cargar el catálogo de NRC · Samuel — Valida y reemplaza el catálogo oficial de NRC de Ingeniería
// Servicio · Mis NRC.
import { ErrorDeNegocio } from "../modelos/ErrorDeNegocio.js";
import { InscripcionNrc } from "../modelos/InscripcionNrc.js";
import { MateriaNrc } from "../modelos/MateriaNrc.js";
import { NrcDTO } from "../dto/NrcDTO.js";

const DIAS_CANONICOS = new Map([
  ["lunes", "Lunes"],
  ["martes", "Martes"],
  ["miércoles", "Miércoles"],
  ["miercoles", "Miércoles"],
  ["jueves", "Jueves"],
  ["viernes", "Viernes"],
  ["sábado", "Sábado"],
  ["sabado", "Sábado"],
]);

const HORA_VALIDA = /^([01]\d|2[0-3]):([0-5]\d)$/;

export class NrcServicio {
  #catalogo;
  #inscripciones;
  #edificios;

  constructor({ catalogoNrcRepositorio, nrcRepositorio, edificioRepositorio }) {
    this.#catalogo = catalogoNrcRepositorio;
    this.#inscripciones = nrcRepositorio;
    this.#edificios = edificioRepositorio;
  }

  // @HU-2.3 Registrar mis NRC (horario automático) · Samuel
  async listarCatalogo() {
    return (await this.#catalogo.listar()).map(NrcDTO.desdeCatalogo);
  }

  // @HU-2.3 Registrar mis NRC (horario automático) · Samuel
  async consultarCatalogo(codigo) {
    const limpio = MateriaNrc.validarCodigo(codigo);
    const materia = await this.#catalogo.buscarPorNrc(limpio);
    if (!materia) {
      throw new ErrorDeNegocio("Ese NRC no existe en el catálogo de la Escuela de Ingeniería.", "no_existe");
    }
    return NrcDTO.desdeCatalogo(materia);
  }

  async listarDe(dueno) {
    return (await this.#inscripciones.listarDe(dueno)).map(NrcDTO.desdeInscripcion);
  }

  // @HU-2.3 Registrar mis NRC (horario automático) · Samuel
  // Reglas estrictas: 5 dígitos en catálogo de Ingeniería, no repetir NRC del mismo usuario,
  // no chocar en horario con otro NRC suyo; edificio y aula son opcionales al crear pero si vienen van juntos.
  async registrar(dueno, { nrc, edificioId = "", aula = "" }, ahora = new Date()) {
    if (!dueno) throw new ErrorDeNegocio("Inicia sesión para registrar tus NRC.", "sin_usuario");
    const codigo = MateriaNrc.validarCodigo(nrc);
    const materia = await this.#catalogo.buscarPorNrc(codigo);
    if (!materia) {
      throw new ErrorDeNegocio("Ese NRC no existe en el catálogo de la Escuela de Ingeniería.", "no_existe");
    }

    const actuales = await this.#inscripciones.listarDe(dueno);
    if (actuales.some((i) => i.nrc === codigo)) {
      throw new ErrorDeNegocio("Ya tienes registrado ese NRC.", "repetido");
    }

    const choque = actuales.find((i) => i.chocaCon(materia));
    if (choque) {
      throw new ErrorDeNegocio(`Ese NRC choca en horario con «${choque.materia}» (${choque.nrc}).`, "choque_horario");
    }

    const ubicacion = await this.#resolverUbicacionOpcional(edificioId, aula);
    const inscripcion = InscripcionNrc.crear(dueno, materia, ubicacion, ahora);
    return NrcDTO.desdeInscripcion(await this.#inscripciones.guardar(inscripcion));
  }

  // @HU-2.4 Elegir edificio y aula de cada NRC · Samuel
  async asignarUbicacion(dueno, nrc, { edificioId, aula }) {
    if (!dueno) throw new ErrorDeNegocio("Inicia sesión para actualizar la ubicación de tu NRC.", "sin_usuario");
    const codigo = MateriaNrc.validarCodigo(nrc);
    const inscripcion = await this.#inscripciones.buscarDeUsuarioPorNrc(dueno, codigo);
    if (!inscripcion) {
      throw new ErrorDeNegocio("No tienes registrado ese NRC.", "no_existe");
    }
    const edificio = await this.#edificioValido(edificioId);
    inscripcion.asignarUbicacion({ edificio, aula });
    return NrcDTO.desdeInscripcion(await this.#inscripciones.guardar(inscripcion));
  }

  async quitar(dueno, nrc) {
    if (!dueno) throw new ErrorDeNegocio("Inicia sesión para quitar un NRC.", "sin_usuario");
    const codigo = MateriaNrc.validarCodigo(nrc);
    const eliminada = await this.#inscripciones.eliminar(InscripcionNrc.crearId(dueno, codigo));
    if (!eliminada) throw new ErrorDeNegocio("No tienes registrado ese NRC.", "no_existe");
    return NrcDTO.desdeInscripcion(eliminada);
  }

  async #resolverUbicacionOpcional(edificioId, aula) {
    const edif = String(edificioId ?? "").trim();
    const salon = String(aula ?? "").trim();
    if (!edif && !salon) return null;
    if (!edif || !salon) {
      throw new ErrorDeNegocio("Si indicas ubicación al registrar, debes elegir el edificio y escribir el aula.", "ubicacion_incompleta");
    }
    return { edificio: await this.#edificioValido(edif), aula: salon };
  }

  async #edificioValido(edificioId) {
    const id = String(edificioId ?? "").trim();
    const edificio = id ? await this.#edificios.buscarPorId(id) : null;
    if (!edificio) throw new ErrorDeNegocio("Ese edificio no existe en el catálogo UCAB.", "edificio_no_existe");
    return edificio;
  }

  // @HU-2.5 Cargar el catálogo de NRC · Samuel
  async cargarCatalogo(entradas) {
    if (!Array.isArray(entradas) || entradas.length === 0) {
      throw new ErrorDeNegocio("El catálogo debe incluir al menos un NRC de Ingeniería.", "catalogo_invalido");
    }

    const vistos = new Set();
    const materias = entradas.map((entrada, indice) => {
      const fila = indice + 1;
      const nrc = MateriaNrc.normalizarCodigo(entrada?.nrc);
      if (!/^\d{5}$/.test(nrc)) {
        throw new ErrorDeNegocio(`Fila ${fila}: el NRC debe tener exactamente 5 dígitos.`, "catalogo_invalido");
      }
      if (vistos.has(nrc)) {
        throw new ErrorDeNegocio(`El NRC ${nrc} está repetido en el catálogo.`, "catalogo_invalido");
      }
      vistos.add(nrc);

      const materia = String(entrada?.materia ?? "").trim();
      if (!materia) {
        throw new ErrorDeNegocio(`NRC ${nrc}: falta el nombre de la materia.`, "catalogo_invalido");
      }

      const escuela = String(entrada?.escuela ?? "Ingeniería").trim();
      if (escuela.toLowerCase() !== "ingeniería" && escuela.toLowerCase() !== "ingenieria") {
        throw new ErrorDeNegocio(`NRC ${nrc}: solo se admite la Escuela de Ingeniería.`, "catalogo_invalido");
      }

      if (!Array.isArray(entrada?.bloques) || entrada.bloques.length === 0) {
        throw new ErrorDeNegocio(`NRC ${nrc}: debe tener al menos un bloque horario.`, "catalogo_invalido");
      }

      const bloques = entrada.bloques.map((b) => {
        const dia = DIAS_CANONICOS.get(String(b?.dia ?? "").trim().toLowerCase());
        const inicio = String(b?.inicio ?? "").trim();
        const fin = String(b?.fin ?? "").trim();
        if (!dia || !HORA_VALIDA.test(inicio) || !HORA_VALIDA.test(fin)) {
          throw new ErrorDeNegocio(`NRC ${nrc}: bloque horario inválido (usa día y horas HH:MM).`, "catalogo_invalido");
        }
        if (MateriaNrc.minutosDe(inicio) >= MateriaNrc.minutosDe(fin)) {
          throw new ErrorDeNegocio(`NRC ${nrc}: la hora de inicio (${inicio}) debe ser menor que la de fin (${fin}).`, "catalogo_invalido");
        }
        return { dia, inicio, fin };
      });

      return new MateriaNrc({ nrc, materia, escuela: "Ingeniería", bloques });
    });

    const cargadas = await this.#catalogo.reemplazarTodo(materias);
    const catalogo = cargadas.map(NrcDTO.desdeCatalogo);
    return { total: catalogo.length, catalogo };
  }
}
