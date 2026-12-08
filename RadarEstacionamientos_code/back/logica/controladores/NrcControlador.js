// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Catálogo de Ingeniería y registro de NRC del usuario
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Asigna edificio y aula a un NRC registrado
// @HU-2.5 Cargar el catálogo de NRC · Samuel — Carga administrativa del catálogo de NRC (POST /api/nrc)
// Controlador · NRC.
//   GET    /api/nrc                  catálogo de Ingeniería (o ?codigo=10421)
//   POST   /api/nrc                  { "catalogo": [...] } (solo administrador)
//   GET    /api/mis-nrc              lista de NRC del usuario con sesión
//   POST   /api/mis-nrc              { "nrc": "10421", "edificioId"?: "...", "aula"?: "..." }
//   PATCH  /api/mis-nrc/:nrc         { "edificioId": "edif-aulas", "aula": "A-204" }
//   DELETE /api/mis-nrc/:nrc
import { Controlador } from "./Controlador.js";
import { NrcDTO } from "../dto/NrcDTO.js";

export class NrcControlador extends Controlador {
  #acceso;
  #servicio;

  constructor({ controlDeAcceso, nrcServicio }) {
    super();
    this.#acceso = controlDeAcceso;
    this.#servicio = nrcServicio;
  }

  estadosPorMotivo() {
    return {
      formato_invalido: 400,
      catalogo_invalido: 400,
      aula_invalida: 400,
      ubicacion_incompleta: 400,
      sin_usuario: 401,
      no_existe: 404,
      edificio_no_existe: 404,
      repetido: 409,
      choque_horario: 409,
    };
  }

  // @HU-2.3 Registrar mis NRC (horario automático) · Samuel — GET /api/nrc (catálogo o ?codigo=)
  async catalogo(peticion) {
    const url = new URL(peticion.url);
    const codigo = url.searchParams.get("codigo");
    if (codigo !== null && codigo.trim() !== "") {
      return this.atender(async () => this.responder({ materia: await this.#servicio.consultarCatalogo(codigo) }));
    }
    return this.responder({ catalogo: await this.#servicio.listarCatalogo() });
  }

  // @HU-2.5 Cargar el catálogo de NRC · Samuel — POST /api/nrc
  async cargarCatalogo(peticion) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión como administrador para cargar el catálogo.");
    if (!this.#acceso.esAdministrador(usuario)) {
      return this.sinPermiso("Solo el administrador puede cargar el catálogo de NRC.");
    }
    const cuerpo = await this.leerCuerpo(peticion);
    if (!cuerpo) return this.cuerpoInvalido();
    return this.atender(async () => this.responder(await this.#servicio.cargarCatalogo(cuerpo.catalogo)));
  }

  // @HU-2.3 Registrar mis NRC (horario automático) · Samuel — GET /api/mis-nrc
  async listar(peticion) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión para ver tus NRC.");
    return this.responder({ nrc: await this.#servicio.listarDe(usuario.correo) });
  }

  // @HU-2.3 Registrar mis NRC (horario automático) · Samuel — POST /api/mis-nrc
  async registrar(peticion) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión para registrar tus NRC.");
    const cuerpo = await this.leerCuerpo(peticion);
    if (!cuerpo) return this.cuerpoInvalido();
    return this.atender(async () =>
      this.responder({ nrc: await this.#servicio.registrar(usuario.correo, NrcDTO.desdeRegistroCuerpo(cuerpo)) }, 201),
    );
  }

  // @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — PATCH /api/mis-nrc/:nrc
  async asignarUbicacion(peticion, { params }) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión para elegir el edificio y el aula de tu NRC.");
    const { nrc } = await params;
    const cuerpo = await this.leerCuerpo(peticion);
    if (!cuerpo) return this.cuerpoInvalido();
    return this.atender(async () =>
      this.responder({ nrc: await this.#servicio.asignarUbicacion(usuario.correo, nrc, NrcDTO.desdeUbicacionCuerpo(cuerpo)) }),
    );
  }

  async quitar(peticion, { params }) {
    const usuario = await this.#acceso.usuarioDe(peticion);
    if (!usuario) return this.sinSesion("Inicia sesión para quitar un NRC.");
    const { nrc } = await params;
    return this.atender(async () => this.responder({ nrc: await this.#servicio.quitar(usuario.correo, nrc) }));
  }
}
