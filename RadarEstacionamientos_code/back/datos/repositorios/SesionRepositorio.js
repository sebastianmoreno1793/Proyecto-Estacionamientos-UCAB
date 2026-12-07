// @HU-1.1 Crear cuenta con el correo institucional · Samuel — Guarda las sesiones abiertas
// @HU-1.3 Mantener la sesión iniciada de forma segura · Samuel — Permite cerrar todas las sesiones de un correo
// Repositorio · Sesiones. El id es el código de la cookie.
import { Repositorio } from "./Repositorio.js";
import { Sesion } from "../../logica/modelos/Sesion.js";
import { Usuario } from "../../logica/modelos/Usuario.js";

export class SesionRepositorio extends Repositorio {
  constructor(almacen) {
    super("sesiones", Sesion, almacen);
  }

  // @HU-1.3 Mantener la sesión iniciada de forma segura · Samuel
  async eliminarPorCorreo(correo) {
    const objetivo = Usuario.normalizarCorreo(correo);
    const activas = (await this.listar()).filter((s) => Usuario.normalizarCorreo(s.correo) === objetivo);
    for (const sesion of activas) await this.eliminar(sesion.codigo);
    return activas.length;
  }

  idDe(registro) {
    return registro.codigo;
  }
}
