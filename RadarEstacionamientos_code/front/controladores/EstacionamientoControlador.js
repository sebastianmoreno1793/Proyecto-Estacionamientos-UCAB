// @HU-4.2 Consultar el semáforo de ocupación · Aaron — Control del mapa y del Inicio: trae los estacionamientos y los mantiene en vivo
// @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — Control de Administrar › Puestos: valida y guarda capacidad y estado
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Los «sin datos» no suman al total ni encabezan la lista
// @HU-5.2 Ver los colores en vivo · German — Escucha también los estacionamientos nuevos y eliminados para que el mapa siempre tenga el color de ahora
// @HU-5.3 Ver el detalle de cada estacionamiento · German — Trae el detalle de uno
// @HU-5.5 Crear y eliminar un estacionamiento · German — Control de Administrar › Puestos: valida y crea, y elimina
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Filtra la lista y el mapa por tipo de puesto
// Controlador (front) · Estacionamientos.
import { Controlador } from "./Controlador.js";
import { CambioDeEstacionamientoDTO } from "../dto/CambioDeEstacionamientoDTO.js";
import { NuevoEstacionamientoDTO } from "../dto/NuevoEstacionamientoDTO.js";
import { NuevoEstacionamientoValidador } from "../validadores/NuevoEstacionamientoValidador.js";
import { EstacionamientoDTO } from "../dto/EstacionamientoDTO.js";
import { EstacionamientoServicio } from "../servicios/EstacionamientoServicio.js";
import { EventosEnVivoServicio } from "../servicios/EventosEnVivoServicio.js";
import { CapacidadValidador } from "../validadores/CapacidadValidador.js";

export class EstacionamientoControlador extends Controlador {
  static CAMBIOS = ["AVISO", "ESTACIONAMIENTO", "ESTACIONAMIENTO_NUEVO", "ESTACIONAMIENTO_ELIMINADO", "REINICIO"];
  static FILTROS = { motos: "motos", movilidad: "movilidadReducida" };

  #servicio;
  #enVivo;

  constructor({ navegador, servicio = new EstacionamientoServicio(), enVivo = new EventosEnVivoServicio() } = {}) {
    super({ navegador });
    this.#servicio = servicio;
    this.#enVivo = enVivo;
  }

  // @HU-4.2 Consultar el semáforo de ocupación · Aaron — orden de la lista «¿Dónde hay puesto?»
  // Primero los abiertos, del que tiene más libres al que tiene menos; luego los abiertos «sin datos»
  // (HU 4.4: su cifra puede ser vieja) y los cerrados al final.
  static ordenarPorLibres(estacionamientos) {
    const grupo = (e) => (!e.activo ? 2 : e.sinDatos ? 1 : 0);
    return [...estacionamientos].sort((a, b) => grupo(a) - grupo(b) || b.libres - a.libres);
  }

  // @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron
  // Cifras del campus: { total, conDatos, conPuesto, sinDatos }. Solo cuentan los abiertos con datos
  // confiables; los «sin datos» se cuentan aparte para decirlo en pantalla.
  static resumen(estacionamientos) {
    const abiertos = (estacionamientos ?? []).filter((e) => e.activo);
    const conDatos = abiertos.filter((e) => !e.sinDatos);
    return {
      total: conDatos.reduce((suma, e) => suma + e.libres, 0),
      conDatos: conDatos.length,
      conPuesto: conDatos.filter((e) => e.libres > 0).length,
      sinDatos: abiertos.length - conDatos.length,
    };
  }

  // @HU-4.2 Consultar el semáforo de ocupación · Aaron — Devuelve { ok, estacionamientos, error }.
  listar() {
    return this.#servicio.listar();
  }

  // @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German
  // necesidad: null (todos), "motos" o "movilidad". Deja solo los que tienen al menos un puesto de ese tipo.
  static filtrarPorNecesidad(estacionamientos, necesidad) {
    const campo = EstacionamientoControlador.FILTROS[necesidad];
    return campo ? estacionamientos.filter((e) => (e[campo] ?? 0) > 0) : estacionamientos;
  }

  // @HU-5.2 Ver los colores en vivo · German
  // Aplica un mensaje del canal en vivo a la lista que tiene la vista y devuelve la lista nueva.
  // Así el mapa y la lista cambian de color sin recargar, y también aparecen o desaparecen estacionamientos.
  static aplicarCambio(lista, mensaje) {
    const porId = (arreglo) => new Map(arreglo.map((e) => [e.id, e]));
    if (mensaje.clase === "ESTACIONAMIENTO_ELIMINADO") return lista.filter((e) => e.id !== mensaje.id);
    if (mensaje.clase === "REINICIO") {
      const nuevos = porId(mensaje.estacionamientos ?? []);
      return lista.map((e) => ({ ...e, ...nuevos.get(e.id) }));
    }
    const cambio = mensaje.estacionamiento;
    if (!cambio) return lista;
    // Lo que llega solo trae lo que cambió: se mezcla con lo que ya había (forma, pisos…).
    if (porId(lista).has(cambio.id)) return lista.map((e) => (e.id === cambio.id ? { ...e, ...cambio } : e));
    return [...lista, EstacionamientoDTO.desde(cambio)];
  }

  // @HU-5.2 Ver los colores en vivo · German
  // Los ids cuyo color (nivel del semáforo) cambió entre dos listas: el mapa los resalta un momento.
  static cambiosDeColor(antes, despues) {
    const nivelAntes = new Map(antes.map((e) => [e.id, e.semaforo?.nivel]));
    return despues.filter((e) => nivelAntes.has(e.id) && nivelAntes.get(e.id) !== e.semaforo?.nivel).map((e) => e.id);
  }

  // @HU-5.3 Ver el detalle de cada estacionamiento · German — Devuelve MensajeDetalle { estacionamiento } o MensajeError.
  async detalle(id) {
    const r = await this.#servicio.detalle(id);
    if (!r.ok) return this.muestra("MensajeError", { error: r.error });
    return this.muestra("MensajeDetalle", { estacionamiento: r.estacionamiento });
  }

  // Canal en vivo (HU 4.3): cuando entra o sale un carro, o cambia un estacionamiento, llama a alCambiar(mensaje).
  // estadoDeConexion: { alConectar, alCortarse }. Devuelve la función para dejar de escuchar.
  escucharCambios(alCambiar, estadoDeConexion = {}) {
    return this.#enVivo.escuchar(EstacionamientoControlador.CAMBIOS, alCambiar, estadoDeConexion);
  }

  // @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian
  // formulario: FormData de FilaPuesto (capacidad y la casilla «activo»).
  // @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — también motos y movilidadReducida (opcionales).
  async cambiar(id, formulario) {
    const datos = this.leer(formulario);
    const valores = { capacidad: datos.capacidad, activo: datos.activo === "on" || datos.activo === true, motos: datos.motos, movilidadReducida: datos.movilidadReducida };
    const validacion = this.valida(new CapacidadValidador(), valores);
    if (!validacion.valido) return this.muestra("MensajeDatosNoValidos", { error: validacion.error, valores });

    const r = await this.#servicio.cambiar(id, new CambioDeEstacionamientoDTO(validacion.datos));
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error, valores });
    return this.muestra("MensajeCambiosGuardados", { mensaje: "Cambios guardados.", estacionamiento: r.datos.estacionamiento });
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German
  // formulario: FormData de NuevoEstacionamiento. Valida el formato aquí; que el nombre no se repita lo dice el back (409).
  async crear(formulario) {
    const valores = this.leer(formulario);
    const validacion = this.valida(new NuevoEstacionamientoValidador(), valores);
    if (!validacion.valido) return this.muestra("MensajeDatosNoValidos", { error: validacion.error, errores: validacion.errores, valores });

    const r = await this.#servicio.crear(new NuevoEstacionamientoDTO(validacion.datos));
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error, valores });
    return this.muestra("MensajeHecho", { mensaje: `Se creó "${r.datos.estacionamiento.nombre}".`, estacionamiento: r.datos.estacionamiento });
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German
  // El back solo deja eliminar uno cerrado y vacío; si no, devuelve el motivo (409) y se muestra.
  async eliminar(id) {
    const r = await this.#servicio.eliminar(id);
    if (!r.ok) return this.muestra("MensajeError", { error: r.error });
    return this.muestra("MensajeHecho", { mensaje: `Se eliminó "${r.datos.estacionamiento.nombre}".`, id });
  }
}
