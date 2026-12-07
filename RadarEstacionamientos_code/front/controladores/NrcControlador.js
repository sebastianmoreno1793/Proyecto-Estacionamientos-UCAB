// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Control de Mis NRC: valida el NRC y autocompleta desde el catálogo
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Control para asignar edificio y aula o quitar un NRC
// @HU-2.5 Cargar el catálogo de NRC · Samuel — Valida y carga el catálogo administrativo de NRC
// Controlador (front) · Mis NRC.
import { Controlador } from "./Controlador.js";
import { NrcRegistroDTO, UbicacionNrcDTO } from "../dto/NrcDTO.js";
import { NrcServicio } from "../servicios/NrcServicio.js";
import { CatalogoNrcValidador } from "../validadores/CatalogoNrcValidador.js";
import { NrcValidador } from "../validadores/NrcValidador.js";
import { UbicacionNrcValidador } from "../validadores/UbicacionNrcValidador.js";

export class NrcControlador extends Controlador {
  #servicio;

  constructor({ navegador, servicio = new NrcServicio() } = {}) {
    super({ navegador });
    this.#servicio = servicio;
  }

  catalogo() {
    return this.#servicio.catalogo();
  }

  listar() {
    return this.#servicio.listar();
  }

  // @HU-2.3 Registrar mis NRC (horario automático) · Samuel
  async buscarEnCatalogo(codigo) {
    const limpio = NrcValidador.normalizarCodigo(codigo);
    if (!NrcValidador.esCodigoValido(limpio)) return null;
    const r = await this.#servicio.buscarEnCatalogo(limpio);
    return r.ok ? r.datos.materia : null;
  }

  // @HU-2.3 Registrar mis NRC (horario automático) · Samuel
  async registrar(formulario) {
    const valores = this.leer(formulario);
    const validacion = this.valida(new NrcValidador(), valores);
    if (!validacion.valido) {
      return this.muestra("MensajeDatosNoValidos", { error: validacion.error, errores: validacion.errores, valores });
    }
    const r = await this.#servicio.registrar(new NrcRegistroDTO(validacion.datos));
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error, valores });
    return this.muestra("MensajeNrcRegistrado", {
      mensaje: `NRC ${r.datos.nrc.nrc} (${r.datos.nrc.materia}) registrado con su horario.`,
      nrc: r.datos.nrc,
    });
  }

  // @HU-2.4 Elegir edificio y aula de cada NRC · Samuel
  async asignarUbicacion(nrc, formulario) {
    const valores = this.leer(formulario);
    const validacion = this.valida(new UbicacionNrcValidador(), valores);
    if (!validacion.valido) {
      return this.muestra("MensajeDatosNoValidos", { error: validacion.error, errores: validacion.errores, valores });
    }
    const r = await this.#servicio.asignarUbicacion(nrc, new UbicacionNrcDTO(validacion.datos));
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error, valores });
    return this.muestra("MensajeHecho", {
      mensaje: `Ubicación guardada: ${r.datos.nrc.edificioNombre} · Aula ${r.datos.nrc.aula}.`,
      nrc: r.datos.nrc,
    });
  }

  async quitar(nrc) {
    const r = await this.#servicio.quitar(nrc);
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error });
    return this.muestra("MensajeHecho", { mensaje: `Se quitó el NRC ${nrc}.`, nrc: r.datos.nrc });
  }

  // @HU-2.5 Cargar el catálogo de NRC · Samuel
  async cargarCatalogo(texto) {
    const validacion = this.valida(new CatalogoNrcValidador(), { texto });
    if (!validacion.valido) {
      return this.muestra("MensajeDatosNoValidos", { error: validacion.error, errores: validacion.errores });
    }
    const r = await this.#servicio.cargarCatalogo(validacion.datos.catalogo);
    if (!r.ok) return this.muestra("MensajeDatosNoValidos", { error: r.error });
    return this.muestra("MensajeHecho", {
      mensaje: `Catálogo actualizado con ${r.datos.total} materias de Ingeniería.`,
      total: r.datos.total,
      catalogo: r.datos.catalogo,
    });
  }
}
