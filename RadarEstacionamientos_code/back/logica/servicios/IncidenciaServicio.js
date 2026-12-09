// @HU-9.1 Crear una incidencia · Sebastian — Registra la incidencia como «pendiente» si el estacionamiento existe y está abierto
// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Vigilancia cambia el estado (pendiente / en_proceso / atendida)
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Lista incidencias recientes con filtros opcionales
// @HU-9.4 Eliminar una incidencia · Sebastian — Elimina una incidencia existente del registro
// Servicio · Incidencias.
import { ErrorDeNegocio } from "../modelos/ErrorDeNegocio.js";
import { Incidencia } from "../modelos/Incidencia.js";
import { IncidenciaDTO } from "../dto/IncidenciaDTO.js";

export class IncidenciaServicio {
  #incidencias;
  #estacionamientos;
  #eventos;

  constructor({ incidenciaRepositorio, estacionamientoRepositorio, eventos }) {
    this.#incidencias = incidenciaRepositorio;
    this.#estacionamientos = estacionamientoRepositorio;
    this.#eventos = eventos;
  }

  // @HU-9.1 Crear una incidencia · Sebastian
  // pedido: IncidenciaDTO · usuario: modelo Usuario (la precondición ya la revisó ControlDeAcceso).
  async reportar(pedido, usuario, ahora = new Date()) {
    const estacionamiento = await this.#estacionamientos.buscarPorId(pedido.estacionamientoId);
    if (!estacionamiento) throw new ErrorDeNegocio("Ese estacionamiento no existe.", "no_existe");

    const incidencia = Incidencia.crear({ estacionamiento, tipo: pedido.tipo, reportadaPor: usuario?.correo }, ahora);
    await this.#incidencias.guardar(incidencia);

    const dto = IncidenciaDTO.desdeModelo(incidencia, estacionamiento);
    this.#eventos.emitir("INCIDENCIA", { incidencia: dto });
    return dto;
  }

  // @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian
  // Devuelve las incidencias ordenadas de la más reciente a la más antigua, con filtros opcionales
  // por estado y estacionamientoId. Nunca expone quién la reportó.
  async listar({ estado, estacionamientoId } = {}) {
    const estadoLimpio = estado ? String(estado).trim() : "";
    if (estadoLimpio && !Incidencia.nombreDeEstado(estadoLimpio)) {
      throw new ErrorDeNegocio("Ese estado de incidencia no es válido.", "estado");
    }
    const estLimpio = estacionamientoId ? String(estacionamientoId).trim() : "";

    const etiquetas = new Map((await this.#estacionamientos.listar()).map((e) => [e.id, e]));
    let lista = await this.#incidencias.listar();

    if (estadoLimpio) lista = lista.filter((i) => i.estado === estadoLimpio);
    if (estLimpio) lista = lista.filter((i) => i.estacionamientoId === estLimpio);

    return lista
      .slice()
      .reverse()
      .map((i) => IncidenciaDTO.desdeModelo(i, etiquetas.get(i.estacionamientoId)));
  }

  // @HU-9.2 Actualizar el estado de una incidencia · Sebastian
  // Cambia el estado de una incidencia existente y avisa por el canal en vivo.
  async actualizarEstado(id, estado, ahora = new Date()) {
    const incidencia = await this.#incidencias.buscarPorId(id);
    if (!incidencia) throw new ErrorDeNegocio("Esa incidencia no existe.", "no_existe");

    incidencia.cambiarEstado(estado, ahora);
    await this.#incidencias.guardar(incidencia);

    const estacionamiento = await this.#estacionamientos.buscarPorId(incidencia.estacionamientoId);
    const dto = IncidenciaDTO.desdeModelo(incidencia, estacionamiento);
    this.#eventos.emitir("INCIDENCIA_ACTUALIZADA", { incidencia: dto });
    return dto;
  }

  // @HU-9.4 Eliminar una incidencia · Sebastian
  // Quita una incidencia del registro y avisa por el canal en vivo.
  async eliminar(id) {
    const incidencia = await this.#incidencias.buscarPorId(id);
    if (!incidencia) throw new ErrorDeNegocio("Esa incidencia no existe.", "no_existe");

    const estacionamiento = await this.#estacionamientos.buscarPorId(incidencia.estacionamientoId);
    await this.#incidencias.eliminar(id);

    const dto = IncidenciaDTO.desdeModelo(incidencia, estacionamiento);
    this.#eventos.emitir("INCIDENCIA_ELIMINADA", { id: dto.id });
    return dto;
  }

  // Los tres tipos de problema (para el formulario de Reportar y el simulador).
  tipos() {
    return Incidencia.TIPOS.map((t) => ({ ...t }));
  }

  // Los tres estados posibles del ciclo de vigilancia (para filtros y selector de estado).
  estados() {
    return Incidencia.ESTADOS.map((e) => ({ ...e }));
  }
}
