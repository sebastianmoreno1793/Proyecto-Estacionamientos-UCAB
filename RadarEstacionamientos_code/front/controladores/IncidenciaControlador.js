// @HU-9.1 Crear una incidencia · Sebastian — Control del formulario Reportar: valida, manda el reporte y decide qué mensaje mostrar
// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Valida el estado elegido y llama a PATCH /api/incidencias/:id
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Lista incidencias y estados con filtros opcionales
// @HU-9.4 Eliminar una incidencia · Sebastian — Elimina una incidencia con DELETE /api/incidencias/:id
// Controlador (front) · Incidencias. En el ejemplo de la profesora es el «ManejoProducto»:
//   FormularioIncidencia → reportar() → valida (IncidenciaValidador) → IncidenciaServicio (fetch POST /api/incidencias)
//   PantallaIncidencias  → listar() / actualizarEstado() / eliminar() → IncidenciaServicio (GET / PATCH / DELETE).
import { Controlador } from "./Controlador.js";
import { IncidenciaDTO } from "../dto/IncidenciaDTO.js";
import { EstacionamientoServicio } from "../servicios/EstacionamientoServicio.js";
import { IncidenciaServicio } from "../servicios/IncidenciaServicio.js";
import { EstadoIncidenciaValidador } from "../validadores/EstadoIncidenciaValidador.js";
import { IncidenciaValidador } from "../validadores/IncidenciaValidador.js";

export class IncidenciaControlador extends Controlador {
  #servicio;
  #estacionamientos;
  #opciones = { estacionamientos: [], tipos: [] };

  constructor({ navegador, servicio = new IncidenciaServicio(), estacionamientoServicio = new EstacionamientoServicio() } = {}) {
    super({ navegador });
    this.#servicio = servicio;
    this.#estacionamientos = estacionamientoServicio;
  }

  // @HU-9.1 Crear una incidencia · Sebastian — CA3: solo se ofrecen los estacionamientos abiertos
  // Lo que necesita el formulario: estacionamientos abiertos y los tres tipos de problema.
  async cargar() {
    const [{ estacionamientos }, tipos] = await Promise.all([this.#estacionamientos.listar(), this.#servicio.tipos()]);
    this.#opciones = { estacionamientos: estacionamientos.filter((e) => e.activo), tipos };
    return this.#opciones;
  }

  // @HU-9.1 Crear una incidencia · Sebastian
  // formulario: FormData o { estacionamientoId, tipo }. Devuelve lo que la vista debe mostrar.
  async reportar(formulario) {
    const validacion = this.valida(
      new IncidenciaValidador({ estacionamientos: this.#opciones.estacionamientos.map((e) => e.id), tipos: this.#opciones.tipos.map((t) => t.id) }),
      this.leer(formulario),
    );
    if (!validacion.valido) return this.muestra("MensajeDatosNoValidos", { error: validacion.error, errores: validacion.errores, valores: validacion.datos });

    const r = await this.#servicio.crear(new IncidenciaDTO(validacion.datos));
    if (r.estado === 409) return this.muestra("MensajeEstacionamientoCerrado", { error: r.error, valores: validacion.datos });
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error, valores: validacion.datos });
    return this.muestra("MensajeIncidenciaCreada", { incidencia: r.datos.incidencia });
  }

  // @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian
  // Devuelve { incidencias, tipos, estados, error }.
  async listar(filtros = {}) {
    const r = await this.#servicio.listar(filtros);
    if (!r.ok) return { incidencias: [], tipos: [], estados: [], error: r.error };
    return {
      incidencias: r.datos.incidencias ?? [],
      tipos: r.datos.tipos ?? [],
      estados: r.datos.estados ?? [],
      error: null,
    };
  }

  // @HU-9.2 Actualizar el estado de una incidencia · Sebastian
  // formulario: FormData o { estado }. Valida en el front y envía PATCH /api/incidencias/:id.
  async actualizarEstado(id, formulario) {
    const validacion = this.valida(new EstadoIncidenciaValidador(), this.leer(formulario));
    if (!validacion.valido) return this.muestra("MensajeDatosNoValidos", { error: validacion.error, errores: validacion.errores, valores: validacion.datos });

    const r = await this.#servicio.actualizarEstado(id, validacion.datos.estado);
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error, valores: validacion.datos });
    return this.muestra("MensajeHecho", { mensaje: "Estado actualizado.", incidencia: r.datos.incidencia });
  }

  // @HU-9.4 Eliminar una incidencia · Sebastian
  // Envía DELETE /api/incidencias/:id y avisa si se eliminó o hubo error.
  async eliminar(id) {
    const r = await this.#servicio.eliminar(id);
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error });
    return this.muestra("MensajeHecho", { mensaje: "Incidencia eliminada.", incidencia: r.datos.incidencia });
  }
}
