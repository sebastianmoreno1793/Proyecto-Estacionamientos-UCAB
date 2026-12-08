// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Controlador HTTP de /api/favoritos
import { Controlador } from "./Controlador.js";

export class FavoritoControlador extends Controlador {
  #servicio;
  #acceso;

  constructor({ favoritoServicio, controlDeAcceso }) {
    super();
    this.#servicio = favoritoServicio;
    this.#acceso = controlDeAcceso;
  }

  estadosPorMotivo() {
    return {
      ...super.estadosPorMotivo(),
      no_es_tuyo: 403,
      estacionamiento_invalido: 400,
      sin_usuario: 401,
      favorito_duplicado: 409,
    };
  }

  async listar(peticion) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión para ver tus estacionamientos favoritos.");
    return this.responder({ favoritos: await this.#servicio.listarDe(usuario.correo) });
  }

  async marcar(peticion) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión para guardar estacionamientos favoritos.");
    const cuerpo = await this.leerCuerpo(peticion);
    if (!cuerpo) return this.cuerpoInvalido();
    return this.atender(async () =>
      this.responder({ favorito: await this.#servicio.marcar(usuario.correo, cuerpo.estacionamientoId) }, 201),
    );
  }

  async quitar(peticion, { params }) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión para quitar estacionamientos favoritos.");
    const { id } = await params;
    return this.atender(async () => this.responder({ favorito: await this.#servicio.quitar(usuario.correo, id) }));
  }
}
