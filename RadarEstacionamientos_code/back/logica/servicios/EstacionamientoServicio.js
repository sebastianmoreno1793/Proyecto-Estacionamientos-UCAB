// @HU-4.2 Consultar el semáforo de ocupación · Aaron — Entrega cada estacionamiento con sus libres y su semáforo
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Marca los que no tienen datos confiables y avisa al instante cuando cambian
// @HU-5.1 Consultar los estacionamientos en el mapa del campus · German — Con la forma para dibujarlos
// @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — Cambia la capacidad y abre o cierra
// Servicio · Estacionamientos.
import { ErrorDeNegocio } from "../modelos/ErrorDeNegocio.js";
import { EstacionamientoDTO } from "../dto/EstacionamientoDTO.js";

export class EstacionamientoServicio {
  #repositorio;
  #eventos;
  #vigia;

  // vigiaDeDatos (HU 4.4) es opcional: sin él, ningún estacionamiento se marca «sin datos».
  constructor({ estacionamientoRepositorio, eventos, vigiaDeDatos = null }) {
    this.#repositorio = estacionamientoRepositorio;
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
  // cambios: { capacidad?, activo? }; lo que no viene se queda como está. 404 si no existe.
  async cambiar(id, { capacidad, activo }) {
    const estacionamiento = await this.#repositorio.buscarPorId(id);
    if (!estacionamiento) throw new ErrorDeNegocio("Ese estacionamiento no existe.", "no_existe");

    if (capacidad !== undefined) estacionamiento.cambiarCapacidad(capacidad);
    if (activo === true) estacionamiento.abrir();
    if (activo === false) estacionamiento.cerrar();
    await this.#repositorio.guardar(estacionamiento);

    const dto = this.aDTO(estacionamiento);
    this.#eventos.emitir("ESTACIONAMIENTO", { estacionamiento: dto });
    return dto;
  }
}
