// @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel — Elige el estacionamiento abierto con puestos libres más cercano al edificio
// Servicio · Sugerencia. Criterio de aceptación (Issue #9): «el usuario elige el edificio al que va y
// el sistema le sugiere el estacionamiento con puestos libres más cercano a ese edificio, sin tomar
// en cuenta todavía su horario». El horario es la HU 7.1 y los puestos docentes la 7.3 (R2).
// @HU-6.2 Ver cuánto se camina hasta el edificio · German — Cada candidato lleva los metros y minutos caminando
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Con «necesito», solo los que tienen esos puestos
import { ErrorDeNegocio } from "../modelos/ErrorDeNegocio.js";
import { Estacionamiento } from "../modelos/Estacionamiento.js";
import { Usuario } from "../modelos/Usuario.js";
import { SugerenciaDTO } from "../dto/SugerenciaDTO.js";
import { distanciaEnMetros } from "../utilidades/geografia.js";

export class SugerenciaServicio {
  static RADIO_DE_LA_TIERRA_M = 6371000;
  static ZONA_HORARIA_CAMPUS = "America/Caracas";

  #edificios;
  #estacionamientos;
  #inscripciones;
  #ventanaAnticipacionMinutos;

  constructor({ edificioRepositorio, estacionamientoRepositorio, nrcRepositorio, ventanaAnticipacionMinutos = 30 }) {
    this.#edificios = edificioRepositorio;
    this.#estacionamientos = estacionamientoRepositorio;
    this.#inscripciones = nrcRepositorio;
    this.#ventanaAnticipacionMinutos = ventanaAnticipacionMinutos;
  }

  // @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel
  // @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — necesidad: «motos», «movilidad» o nada
  // @HU-7.3 Priorizar puestos docentes · Manuel — prioriza puestos exclusivos cuando el usuario es profesor
  // Devuelve un SugerenciaDTO o lanza ErrorDeNegocio («no_existe», «sin_ubicacion», «sin_puestos», «necesidad»).
  async sugerir(edificioId, opcionesOUsuario = null) {
    const { necesidad, usuario } = this.#normalizarOpciones(opcionesOUsuario);
    const edificio = await this.#edificios.buscarPorId(edificioId);
    const candidatos = this.candidatos(edificio, await this.#estacionamientos.listar(), { necesidad, usuario });
    const esFallbackDocente = usuario?.rol === Usuario.PROFESOR && !candidatos[0].estacionamiento.soloProfesores;
    return SugerenciaDTO.desde(edificio, candidatos, { fallbackDocente: esFallbackDocente });
  }

  // @HU-7.1 Recomendar por horario · Selecciona la siguiente clase de hoy y su estacionamiento
  // sugerido. La fecha se recibe para que las pruebas no dependan del reloj del servidor.
  async sugerirPorHorario(usuario, fechaActual = new Date()) {
    const dueno = typeof usuario === "string" ? usuario : usuario?.correo;
    if (!dueno) throw new ErrorDeNegocio("Inicia sesión para recomendar un estacionamiento según tu horario.", "sin_usuario");

    const inscripciones = await this.#inscripciones.listarDe(dueno);
    if (!Array.isArray(inscripciones) || inscripciones.length === 0) {
      throw new ErrorDeNegocio("No tienes horario cargado. Registra tus NRC para recibir una recomendación.", "sin_horario");
    }

    const siguiente = this.seleccionarProximaClase(inscripciones, fechaActual);
    if (!siguiente) {
      throw new ErrorDeNegocio("No tienes más clases programadas para hoy.", "sin_clases");
    }

    const { inscripcion, bloque, minutosParaEmpezar, enCurso } = siguiente;
    if (!inscripcion.edificioId) {
      throw new ErrorDeNegocio("La siguiente clase no tiene un edificio asignado. Asigna su ubicación para recomendarte un estacionamiento.", "sin_ubicacion");
    }

    const edificio = await this.#edificios.buscarPorId(inscripcion.edificioId);
    const candidatos = this.candidatos(edificio, await this.#estacionamientos.listar(), { usuario });
    const fallbackDocente = usuario?.rol === Usuario.PROFESOR && !candidatos[0].estacionamiento.soloProfesores;
    const sugerencia = SugerenciaDTO.desde(edificio, candidatos, { fallbackDocente });
    return {
      ...sugerencia,
      clase: {
        materia: inscripcion.materia,
        nrc: inscripcion.nrc,
        aula: inscripcion.aula,
        dia: bloque.dia,
        inicio: bloque.inicio,
        fin: bloque.fin,
        enCurso,
        minutosParaEmpezar,
        porEmpezar: !enCurso && minutosParaEmpezar <= this.#ventanaAnticipacionMinutos,
      },
    };
  }

  // Devuelve la clase en curso o la próxima que empieza hoy; null cuando ya no quedan clases.
  seleccionarProximaClase(inscripciones, fechaActual = new Date()) {
    if (!(fechaActual instanceof Date) || Number.isNaN(fechaActual.getTime())) {
      throw new ErrorDeNegocio("La fecha actual no es válida.", "fecha_invalida");
    }

    const partes = new Intl.DateTimeFormat("es-VE", {
      timeZone: SugerenciaServicio.ZONA_HORARIA_CAMPUS,
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(fechaActual);
    const diaHoy = partes.find((parte) => parte.type === "weekday")?.value;
    const hora = Number(partes.find((parte) => parte.type === "hour")?.value);
    const minuto = Number(partes.find((parte) => parte.type === "minute")?.value);
    const minutosActuales = hora * 60 + minuto;
    const normalizar = (dia) => String(dia ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const diaNormalizado = normalizar(diaHoy);
    const opciones = [];

    if (!Array.isArray(inscripciones)) return null;
    for (const inscripcion of inscripciones) {
      if (!inscripcion || !Array.isArray(inscripcion.bloques)) continue;
      for (const bloque of inscripcion.bloques) {
        if (!bloque || typeof bloque !== "object") continue;
        if (normalizar(bloque.dia) !== diaNormalizado) continue;
        const [horaInicio, minutoInicio] = String(bloque.inicio).split(":").map(Number);
        const [horaFin, minutoFin] = String(bloque.fin).split(":").map(Number);
        const inicio = horaInicio * 60 + minutoInicio;
        const fin = horaFin * 60 + minutoFin;
        if (!Number.isInteger(inicio) || !Number.isInteger(fin) || fin <= inicio) continue;
        const enCurso = inicio <= minutosActuales && minutosActuales < fin;
        if (!enCurso && inicio < minutosActuales) continue;
        opciones.push({
          inscripcion,
          bloque,
          inicio,
          fin,
          enCurso,
          minutosParaEmpezar: enCurso ? 0 : inicio - minutosActuales,
        });
      }
    }

    opciones.sort((a, b) => Number(b.enCurso) - Number(a.enCurso) || a.inicio - b.inicio);
    return opciones[0] ?? null;
  }

  // @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel
  // REGLA: solo abiertos (HU 5.4), con puestos libres (D-009) y con ubicación. Los profesores
  // reciben primero el grupo exclusivo si está disponible; dentro del grupo se ordena por cercanía
  // y, en empate, por puestos libres. Si no hay puestos exclusivos, se usa el grupo general.
  // Los demás roles nunca reciben estacionamientos exclusivos. Devuelve [{ estacionamiento, distancia }].
  candidatos(edificio, estacionamientos, opcionesOUsuario = null) {
    const { necesidad, usuario } = this.#normalizarOpciones(opcionesOUsuario);
    if (necesidad && !Estacionamiento.NECESIDADES[necesidad]) {
      throw new ErrorDeNegocio("Esa necesidad no existe. Usa «motos» o «movilidad».", "necesidad");
    }
    if (!edificio) throw new ErrorDeNegocio("Ese edificio no existe.", "no_existe");
    if (!edificio.tieneUbicacion()) {
      throw new ErrorDeNegocio(`«${edificio.nombre}» todavía no tiene ubicación. Pídele al administrador que la agregue.`, "sin_ubicacion");
    }
    const disponibles = estacionamientos
      .filter((e) => e.estaAbierto() && e.libres() > 0 && this.poligonoValido(e.poligono) && e.tienePuestosPara(necesidad))
      .map((e) => ({ estacionamiento: e, distancia: this.distanciaEnMetros(edificio.ubicacion, this.centroDelPoligono(e.poligono)) }));
    const esDocente = usuario?.rol === Usuario.PROFESOR;
    const lista = this.#seleccionarPorRol(disponibles, esDocente)
      .sort((a, b) => a.distancia - b.distancia || b.estacionamiento.libres() - a.estacionamiento.libres());
    if (lista.length === 0) {
      const para = { motos: " con puestos para motos", movilidad: " con puestos para movilidad reducida" }[necesidad] ?? "";
      throw new ErrorDeNegocio(`Ahora mismo no hay puestos libres en ningún estacionamiento abierto${para}.`, "sin_puestos");
    }
    return lista;
  }

  #normalizarOpciones(opcionesOUsuario) {
    if (!opcionesOUsuario) return { necesidad: null, usuario: null };
    if ("necesidad" in opcionesOUsuario || "usuario" in opcionesOUsuario) {
      return {
        necesidad: opcionesOUsuario.necesidad ?? null,
        usuario: opcionesOUsuario.usuario ?? null,
      };
    }
    return { necesidad: null, usuario: opcionesOUsuario };
  }

  #seleccionarPorRol(candidatos, esDocente) {
    if (!esDocente) return candidatos.filter(({ estacionamiento }) => !estacionamiento.soloProfesores);
    const exclusivos = candidatos.filter(({ estacionamiento }) => estacionamiento.soloProfesores);
    return exclusivos.length
      ? exclusivos
      : candidatos.filter(({ estacionamiento }) => !estacionamiento.soloProfesores);
  }

  poligonoValido(poligono) {
    return Array.isArray(poligono)
      && poligono.length >= 3
      && poligono.every((punto) =>
        Array.isArray(punto)
        && punto.length >= 2
        && Number.isFinite(punto[0])
        && Number.isFinite(punto[1])
        && Math.abs(punto[0]) <= 90
        && Math.abs(punto[1]) <= 180,
      );
  }

  // Distancia en línea recta, en metros, entre dos puntos [latitud, longitud] (fórmula de Haversine).
  // La distancia caminando la estima el modelo Caminata (HU 6.2).
  distanciaEnMetros([lat1, lon1], [lat2, lon2]) {
    return distanciaEnMetros([lat1, lon1], [lat2, lon2]);
  }

  // Centro aproximado de un estacionamiento: el promedio de las esquinas de su polígono.
  centroDelPoligono(poligono) {
    const suma = poligono.reduce(([la, lo], [lat, lon]) => [la + lat, lo + lon], [0, 0]);
    return [suma[0] / poligono.length, suma[1] / poligono.length];
  }
}
