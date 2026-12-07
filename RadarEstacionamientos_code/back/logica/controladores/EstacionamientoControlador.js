// @HU-4.2 Consultar el semáforo de ocupación · Aaron — Entrega la ocupación y el semáforo de cada estacionamiento (GET)
// @HU-5.1 Consultar los estacionamientos en el mapa del campus · German — Con su forma para dibujarlos (GET)
// @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — Recibe el cambio de capacidad o estado (PATCH, solo administrador)
// @HU-5.3 Ver el detalle de cada estacionamiento · German — Entrega el detalle de uno (GET /api/estacionamientos/:id)
// @HU-5.5 Crear y eliminar un estacionamiento · German — Crea (POST) y elimina (DELETE), solo administrador
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — El PATCH acepta también motos y movilidadReducida
// Controlador · Estacionamientos.
//   GET    /api/estacionamientos
//   POST   /api/estacionamientos           { "nombre": "Norte", "capacidad": 30, "soloProfesores": false, "motos": 4, "movilidadReducida": 2, "poligono": [[lat, lon], …] }
//   GET    /api/estacionamientos/est-labs  (detalle)
//   PATCH  /api/estacionamientos/est-labs  { "capacidad": 40, "activo": false, "motos": 4, "movilidadReducida": 2 }   (lo que no se envía se queda igual)
//   DELETE /api/estacionamientos/est-labs  (solo si está cerrado y vacío)
import { Controlador } from "./Controlador.js";
import { EstacionamientoDTO } from "../dto/EstacionamientoDTO.js";

export class EstacionamientoControlador extends Controlador {
  #acceso;
  #servicio;

  constructor({ controlDeAcceso, estacionamientoServicio }) {
    super();
    this.#acceso = controlDeAcceso;
    this.#servicio = estacionamientoServicio;
  }

  estadosPorMotivo() {
    return { ...super.estadosPorMotivo(), repetido: 409, no_se_puede_eliminar: 409 };
  }

  // @HU-4.2 Consultar el semáforo de ocupación · Aaron
  // @HU-5.1 Consultar los estacionamientos en el mapa del campus · German
  // GET /api/estacionamientos · Responde 200. [api] [postman] [simulador]
  async listar() {
    return this.responder({ estacionamientos: await this.#servicio.listar() });
  }

  // @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian
  // PATCH /api/estacionamientos/:id · Responde 200, 400, 403 o 404. [api] [postman] [simulador] [en-vivo]
  async cambiar(peticion, { params }) {
    if (!this.#acceso.esAdministrador(await this.#acceso.usuarioDe(peticion))) {
      return this.sinPermiso("Solo el administrador puede cambiar los estacionamientos.");
    }
    const { id } = await params;
    const cuerpo = await this.leerCuerpo(peticion);
    if (!cuerpo) return this.cuerpoInvalido();
    return this.atender(async () =>
      this.responder({ estacionamiento: await this.#servicio.cambiar(id, EstacionamientoDTO.cambiosDesdeCuerpo(cuerpo)) }),
    );
  }

  // @HU-5.3 Ver el detalle de cada estacionamiento · German
  // GET /api/estacionamientos/:id · Responde 200 o 404. Público, como el mapa. [api] [postman]
  async detalle(_peticion, { params }) {
    const { id } = await params;
    return this.atender(async () => this.responder({ estacionamiento: await this.#servicio.detalle(id) }));
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German
  // POST /api/estacionamientos · Responde 201, 400, 403 o 409 (nombre repetido). [api] [postman] [en-vivo]
  async crear(peticion) {
    if (!this.#acceso.esAdministrador(await this.#acceso.usuarioDe(peticion))) {
      return this.sinPermiso("Solo el administrador puede crear estacionamientos.");
    }
    const cuerpo = await this.leerCuerpo(peticion);
    if (!cuerpo) return this.cuerpoInvalido();
    return this.atender(async () =>
      this.responder({ estacionamiento: await this.#servicio.crear(EstacionamientoDTO.nuevoDesdeCuerpo(cuerpo)) }, 201),
    );
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German
  // DELETE /api/estacionamientos/:id · Responde 200, 403, 404 o 409 (abierto o con carros). [api] [postman] [en-vivo]
  async eliminar(peticion, { params }) {
    if (!this.#acceso.esAdministrador(await this.#acceso.usuarioDe(peticion))) {
      return this.sinPermiso("Solo el administrador puede eliminar estacionamientos.");
    }
    const { id } = await params;
    return this.atender(async () => this.responder({ estacionamiento: await this.#servicio.eliminar(id) }));
  }
}
