// @HU-1.1 Crear cuenta con el correo institucional · Samuel — Crea la cuenta (sin repetir el correo), entra, sale y dice de quién es cada sesión
// @HU-1.2 Detectar si es estudiante o profesor · Samuel — Conserva y expone el rol detectado por dominio
// @HU-1.3 Mantener la sesión iniciada de forma segura · Samuel — Valida vigencia/expiración y cierra todas las sesiones de un usuario
// Servicio · Cuentas y sesiones.
import { ErrorDeNegocio } from "../modelos/ErrorDeNegocio.js";
import { Sesion } from "../modelos/Sesion.js";
import { Usuario } from "../modelos/Usuario.js";

export class CuentaServicio {
  static MENSAJE_YA_EXISTE = "Ya existe una cuenta con ese correo. Inicia sesión";
  static MENSAJE_INCORRECTOS = "Correo o contraseña incorrectos.";

  #usuarios;
  #sesiones;

  constructor({ usuarioRepositorio, sesionRepositorio }) {
    this.#usuarios = usuarioRepositorio;
    this.#sesiones = sesionRepositorio;
  }

  // @HU-1.1 Crear cuenta con el correo institucional · Samuel — paso 10.1: el correo no se repite
  // credenciales: CredencialesDTO. Devuelve el Usuario creado.
  async registrar(credenciales) {
    if (await this.#usuarios.buscarPorCorreo(credenciales.correo)) {
      throw new ErrorDeNegocio(CuentaServicio.MENSAJE_YA_EXISTE, "ya_existe");
    }
    return this.#usuarios.guardar(Usuario.crear(credenciales));
  }

  // @HU-1.1 Crear cuenta con el correo institucional · Samuel
  // Revisa correo y contraseña. Devuelve el Usuario o lanza ErrorDeNegocio («incorrectos»).
  async comprobar({ correo, contrasena }) {
    const usuario = await this.#usuarios.buscarPorCorreo(correo);
    if (!usuario || !usuario.contrasenaCorrecta(contrasena)) {
      throw new ErrorDeNegocio(CuentaServicio.MENSAJE_INCORRECTOS, "incorrectos");
    }
    return usuario;
  }

  // @HU-1.3 Mantener la sesión iniciada de forma segura · Samuel
  // Abre una sesión persistente con expiración para ese usuario y devuelve su código (va en la cookie).
  async abrirSesion(usuario, ahora = new Date(), duracionMs = Sesion.DURACION_MS) {
    const sesion = await this.#sesiones.guardar(Sesion.abrir(usuario.correo, ahora, duracionMs));
    return sesion.codigo;
  }

  async cerrarSesion(codigo) {
    if (codigo) await this.#sesiones.eliminar(codigo);
  }

  // @HU-1.3 Mantener la sesión iniciada de forma segura · Samuel
  async cerrarTodasLasSesiones(correo) {
    if (!correo) return 0;
    return this.#sesiones.eliminarPorCorreo(correo);
  }

  // @HU-1.3 Mantener la sesión iniciada de forma segura · Samuel
  // El Usuario dueño de un código de sesión vigente; si expiró la limpia y devuelve null.
  async usuarioDeLaSesion(codigo, ahora = new Date()) {
    const sesion = await this.#sesiones.buscarPorId(codigo);
    if (!sesion) return null;
    if (!sesion.estaVigente(ahora)) {
      await this.#sesiones.eliminar(sesion.codigo);
      return null;
    }
    return this.#usuarios.buscarPorCorreo(sesion.correo);
  }

  // Evita que ControlDeAcceso importe directamente datos_iniciales.
  async buscarAdministradorDePrueba() {
    const usuarios = await this.#usuarios.listar();
    return usuarios.find((u) => u.esAdministrador()) ?? null;
  }

  async buscarPorCorreo(correo) {
    return this.#usuarios.buscarPorCorreo(correo);
  }
}
