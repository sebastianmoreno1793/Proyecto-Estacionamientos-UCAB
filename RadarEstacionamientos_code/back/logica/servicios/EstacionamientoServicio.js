// @HU-4.2 Consultar el semáforo de ocupación · Aaron — Entrega cada estacionamiento con sus libres y su semáforo
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Marca los que no tienen datos confiables y avisa al instante cuando cambian
// @HU-5.1 Consultar los estacionamientos en el mapa del campus · German — Con la forma para dibujarlos
// @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — Cambia la capacidad y abre o cierra
// @HU-5.2 Ver los colores en vivo · German — Cada cambio sale por el canal en vivo con su semáforo, para que el mapa cambie de color al instante
// @HU-5.3 Ver el detalle de cada estacionamiento · German — Arma el detalle con el último movimiento, lo de hoy y las incidencias pendientes
// @HU-5.5 Crear y eliminar un estacionamiento · German — Crea uno con nombre único y elimina solo uno cerrado y vacío
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Guarda los puestos para motos y para movilidad reducida
// Servicio · Estacionamientos.
import { ErrorDeNegocio } from "../modelos/ErrorDeNegocio.js";
import { Estacionamiento } from "../modelos/Estacionamiento.js";
import { Incidencia } from "../modelos/Incidencia.js";
import { Movimiento } from "../modelos/Movimiento.js";
import { EstacionamientoDTO } from "../dto/EstacionamientoDTO.js";

export class EstacionamientoServicio {
  // «Hoy» es el día en Caracas, no en el reloj del servidor.
  static ZONA_HORARIA = "America/Caracas";

  #repositorio;
  #movimientos;
  #incidencias;
  #eventos;
  #vigia;

  // vigiaDeDatos (HU 4.4) es opcional: sin él, ningún estacionamiento se marca «sin datos».
  constructor({ estacionamientoRepositorio, movimientoRepositorio, incidenciaRepositorio, eventos, vigiaDeDatos = null }) {
    this.#repositorio = estacionamientoRepositorio;
    this.#movimientos = movimientoRepositorio;
    this.#incidencias = incidenciaRepositorio;
    this.#eventos = eventos;
    this.#vigia = vigiaDeDatos;
  }

  // El DTO de un estacionamiento con su «sin datos» (HU 4.4) ya calculado.
  aDTO(estacionamiento, { conForma = false, ahora = new Date() } = {}) {
    const sinDatos = this.#vigia ? this.#vigia.sinDatosDe(estacionamiento, ahora) : null;
    return EstacionamientoDTO.desdeModelo(estacionamiento, { conForma, sinDatos });
  }

  // @HU-4.2 Consultar el semáforo de ocupación · Aaron
  // @HU-5.1 Consultar los estacionamientos en el mapa del campus · German
  // @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — cada uno sale con su campo sinDatos
  async listar(ahora = new Date()) {
    return (await this.#repositorio.listar()).map((e) => this.aDTO(e, { conForma: true, ahora }));
  }

  // @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron
  // Revisa si algún estacionamiento entró o salió de «sin datos» y lo avisa por el canal en vivo
  // (clase ESTACIONAMIENTO), así el mapa cambia sin recargar. La Fábrica lo corre cada minuto.
  // Devuelve los DTO que cambiaron.
  async revisarDatosDeSensores(ahora = new Date()) {
    if (!this.#vigia) return [];
    const cambiaron = this.#vigia.cambiosDesdeLaUltimaRevision(await this.#repositorio.listar(), ahora);
    const dtos = cambiaron.map((e) => this.aDTO(e, { ahora }));
    for (const estacionamiento of dtos) this.#eventos.emitir("ESTACIONAMIENTO", { estacionamiento });
    return dtos;
  }

  // @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian
  // @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — también motos y movilidadReducida
  // cambios: { capacidad?, activo?, motos?, movilidadReducida? }; lo que no viene se queda como está. 404 si no existe.
  async cambiar(id, { capacidad, activo, motos, movilidadReducida }) {
    const estacionamiento = await this.#exigirQueExista(id);

    if (capacidad !== undefined) estacionamiento.cambiarCapacidad(capacidad);
    if (activo === true) estacionamiento.abrir();
    if (activo === false) estacionamiento.cerrar();
    if (motos !== undefined || movilidadReducida !== undefined) estacionamiento.cambiarPuestosEspeciales({ motos, movilidadReducida });
    await this.#repositorio.guardar(estacionamiento);

    // @HU-5.2 Ver los colores en vivo · German — el DTO lleva el semáforo nuevo: el mapa cambia de color al instante
    const dto = this.aDTO(estacionamiento);
    this.#eventos.emitir("ESTACIONAMIENTO", { estacionamiento: dto });
    return dto;
  }

  // @HU-5.3 Ver el detalle de cada estacionamiento · German
  // El estacionamiento con su última entrada o salida, las entradas y salidas de hoy y las incidencias
  // que siguen pendientes. Es información pública: no lleva placas ni quién reportó. 404 si no existe.
  async detalle(id, ahora = new Date()) {
    const estacionamiento = await this.#exigirQueExista(id);
    const movimientos = (await this.#movimientos.listar()).filter((m) => m.estacionamientoId === id);
    const hoy = this.#dia(ahora);
    const deHoy = movimientos.filter((m) => this.#dia(new Date(m.hora)) === hoy);
    const incidencias = (await this.#incidencias.listar()).filter((i) => i.estacionamientoId === id && i.estado === Incidencia.PENDIENTE);
    return EstacionamientoDTO.detalle(estacionamiento, {
      ultimoMovimiento: movimientos.at(-1) ?? null,
      entradasHoy: deHoy.filter((m) => m.tipo === Movimiento.ENTRADA).length,
      salidasHoy: deHoy.filter((m) => m.tipo === Movimiento.SALIDA).length,
      incidenciasPendientes: incidencias.length,
    });
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German
  // datos: { nombre, capacidad, soloProfesores, motos, movilidadReducida, poligono }. REGLA: el nombre
  // no se repite (sin importar mayúsculas ni tildes). Avisa al mapa por el canal en vivo.
  async crear(datos) {
    const existentes = await this.#repositorio.listar();
    if (existentes.some((e) => Estacionamiento.mismoNombre(e.nombre, datos.nombre))) {
      throw new ErrorDeNegocio("Ya hay un estacionamiento con ese nombre.", "repetido");
    }
    const nuevo = await this.#repositorio.guardar(Estacionamiento.crear(datos, existentes.map((e) => e.id)));
    const dto = EstacionamientoDTO.desdeModelo(nuevo, { conForma: true });
    this.#eventos.emitir("ESTACIONAMIENTO_NUEVO", { estacionamiento: dto });
    return dto;
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German
  // REGLA: solo uno cerrado y sin carros dentro (Estacionamiento.motivoParaNoEliminar). Los movimientos
  // e incidencias de antes se conservan como historial. Avisa al mapa para que lo quite.
  async eliminar(id) {
    const estacionamiento = await this.#exigirQueExista(id);
    const motivo = estacionamiento.motivoParaNoEliminar();
    if (motivo) throw new ErrorDeNegocio(motivo, "no_se_puede_eliminar");
    await this.#repositorio.eliminar(id);
    this.#eventos.emitir("ESTACIONAMIENTO_ELIMINADO", { id });
    return EstacionamientoDTO.desdeModelo(estacionamiento);
  }

  async #exigirQueExista(id) {
    const estacionamiento = await this.#repositorio.buscarPorId(id);
    if (!estacionamiento) throw new ErrorDeNegocio("Ese estacionamiento no existe.", "no_existe");
    return estacionamiento;
  }

  // La fecha (AAAA-MM-DD) de ese momento en Caracas.
  #dia(fecha) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: EstacionamientoServicio.ZONA_HORARIA }).format(fecha);
  }
}
