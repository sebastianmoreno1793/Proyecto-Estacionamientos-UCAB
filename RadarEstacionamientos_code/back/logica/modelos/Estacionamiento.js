// @HU-4.1 Actualizar el aforo con cada entrada o salida · Aaron — Una entrada ocupa un puesto y una salida lo libera; nunca menos de 0 ni más que la capacidad
// @HU-4.2 Consultar el semáforo de ocupación · Aaron — Calcula los libres, el porcentaje y el semáforo
// @HU-5.1 Consultar los estacionamientos en el mapa del campus · German — Guarda la forma (polígono y pisos) para dibujarlo
// @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — Cambia la capacidad y abre o cierra; si la capacidad queda por debajo de los ocupados, hay 0 libres
// @HU-5.5 Crear y eliminar un estacionamiento · German — Crea uno nuevo con id único y dice si se puede eliminar (cerrado y vacío)
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Guarda cuántos puestos especiales tiene y si sirve para una necesidad
// Modelo · Un estacionamiento del campus. Su estado es privado y solo cambia con sus métodos.
import { ErrorDeNegocio } from "./ErrorDeNegocio.js";
import { Movimiento } from "./Movimiento.js";
import { Semaforo } from "./Semaforo.js";

export class Estacionamiento {
  #id;
  #nombre;
  #etiqueta;
  #soloProfesores;
  #capacidad;
  #ocupados;
  #activo;
  #poligono;
  #pisos;
  #motos;
  #movilidadReducida;

  // @HU-6.3 · German — necesidades por las que se puede filtrar y el campo que las cuenta
  static NECESIDADES = { motos: "motos", movilidad: "movilidadReducida" };

  constructor({
    id,
    nombre,
    etiqueta = nombre,
    soloProfesores = false,
    capacidad,
    ocupados = 0,
    activo = true,
    poligono = [],
    pisos = null,
    motos = 0,
    movilidadReducida = 0,
  }) {
    this.#id = id;
    this.#nombre = nombre;
    this.#etiqueta = etiqueta;
    this.#soloProfesores = soloProfesores;
    this.#capacidad = capacidad;
    this.#ocupados = ocupados;
    this.#activo = activo;
    this.#poligono = poligono.map((p) => [...p]);
    this.#pisos = pisos;
    this.#motos = motos;
    this.#movilidadReducida = movilidadReducida;
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  get etiqueta() { return this.#etiqueta; }
  get soloProfesores() { return this.#soloProfesores; }
  get capacidad() { return this.#capacidad; }
  get ocupados() { return this.#ocupados; }
  get activo() { return this.#activo; }
  get poligono() { return this.#poligono.map((p) => [...p]); }
  get pisos() { return this.#pisos; }
  get motos() { return this.#motos; }
  get movilidadReducida() { return this.#movilidadReducida; }

  // @HU-4.2 Consultar el semáforo de ocupación · Aaron
  // @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian
  // REGLA: capacidad menos ocupados, nunca menos de 0 ni más que la capacidad.
  libres() {
    return Math.min(this.#capacidad, Math.max(0, this.#capacidad - this.#ocupados));
  }

  // @HU-4.2 Consultar el semáforo de ocupación · Aaron
  // Porcentaje de ocupación, entre 0 y 100.
  porcentaje() {
    if (!(this.#capacidad > 0)) return 100;
    return Math.round((Math.min(this.#capacidad, Math.max(0, this.#ocupados)) / this.#capacidad) * 100);
  }

  // @HU-4.2 Consultar el semáforo de ocupación · Aaron
  semaforo() {
    return Semaforo.segun({ libres: this.libres(), activo: this.#activo });
  }

  estaAbierto() {
    return this.#activo;
  }

  // @HU-4.1 Actualizar el aforo con cada entrada o salida · Aaron — dice por qué un aviso no se puede aplicar
  // REGLA DE NEGOCIO: devuelve el motivo por el que no se puede registrar el movimiento
  // («tipo», «lleno» o «vacio») o null si sí se puede. Un estacionamiento cerrado también cuenta
  // sus avisos: los carros siguen entrando y saliendo aunque no se muestre.
  motivoDeRechazo(tipo) {
    if (!Movimiento.TIPOS.includes(tipo)) return "tipo";
    if (tipo === Movimiento.ENTRADA && this.#ocupados >= this.#capacidad) return "lleno";
    if (tipo === Movimiento.SALIDA && this.#ocupados <= 0) return "vacio";
    return null;
  }

  // Texto del rechazo para quien mandó el aviso.
  mensajeDeRechazo(motivo) {
    const mensajes = {
      tipo: "El tipo debe ser ENTRADA o SALIDA.",
      lleno: `${this.#etiqueta} está lleno.`,
      vacio: `En ${this.#etiqueta} no hay carros para salir.`,
    };
    return mensajes[motivo] ?? "Aviso rechazado.";
  }

  // @HU-4.1 Actualizar el aforo con cada entrada o salida · Aaron — entrada ocupa un puesto
  registrarEntrada() {
    this.#exigirQueSePueda(Movimiento.ENTRADA);
    this.#ocupados += 1;
  }

  // @HU-4.1 Actualizar el aforo con cada entrada o salida · Aaron — salida libera un puesto
  registrarSalida() {
    this.#exigirQueSePueda(Movimiento.SALIDA);
    this.#ocupados -= 1;
  }

  // Aplica una ENTRADA o una SALIDA.
  registrarMovimiento(tipo) {
    if (tipo === Movimiento.SALIDA) this.registrarSalida();
    else this.registrarEntrada();
  }

  #exigirQueSePueda(tipo) {
    const motivo = this.motivoDeRechazo(tipo);
    if (motivo) throw new ErrorDeNegocio(this.mensajeDeRechazo(motivo), motivo);
  }

  // @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian
  // Fija la capacidad nueva. Si queda por debajo de los carros que ya están dentro, los libres
  // quedan en 0 (y el semáforo en rojo) hasta que salgan.
  cambiarCapacidad(capacidad) {
    this.#capacidad = capacidad;
  }

  // @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian
  abrir() {
    this.#activo = true;
  }

  // @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — un cerrado no se sugiere ni se reporta
  cerrar() {
    this.#activo = false;
  }

  // @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German
  // Cambia cuántos puestos para motos y para movilidad reducida tiene (lo que no viene se queda igual).
  // REGLA: no pueden ser negativos ni pasar de la capacidad.
  cambiarPuestosEspeciales({ motos, movilidadReducida }) {
    const nuevos = { motos: motos ?? this.#motos, movilidadReducida: movilidadReducida ?? this.#movilidadReducida };
    for (const [campo, valor] of Object.entries(nuevos)) {
      if (!Number.isInteger(valor) || valor < 0 || valor > this.#capacidad) {
        const nombre = campo === "motos" ? "para motos" : "para movilidad reducida";
        throw new ErrorDeNegocio(`Los puestos ${nombre} deben estar entre 0 y la capacidad (${this.#capacidad}).`, "puestos_especiales");
      }
    }
    this.#motos = nuevos.motos;
    this.#movilidadReducida = nuevos.movilidadReducida;
  }

  // @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German
  // ¿Sirve para esa necesidad («motos» o «movilidad»)? Sin necesidad, sirve cualquiera.
  tienePuestosPara(necesidad) {
    if (!necesidad) return true;
    const campo = Estacionamiento.NECESIDADES[necesidad];
    if (!campo) throw new ErrorDeNegocio("Esa necesidad no existe. Usa «motos» o «movilidad».", "necesidad");
    return (campo === "motos" ? this.#motos : this.#movilidadReducida) > 0;
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German
  // REGLA: solo se elimina uno cerrado (HU 5.4) y sin carros dentro, para no borrarlo por error ni
  // perder carros que todavía están adentro. Devuelve el motivo o null si se puede.
  motivoParaNoEliminar() {
    if (this.#activo) return `Cierra ${this.#etiqueta} antes de eliminarlo.`;
    if (this.#ocupados > 0) return `Todavía hay ${this.#ocupados} ${this.#ocupados === 1 ? "carro" : "carros"} dentro de ${this.#etiqueta}.`;
    return null;
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German
  // Uno nuevo, vacío y abierto. El id sale del nombre («Nuevo Norte» → est-nuevo-norte) y no se repite.
  static crear({ nombre, capacidad, soloProfesores = false, motos = 0, movilidadReducida = 0, poligono = [], pisos = null }, idsExistentes = []) {
    const base =
      "est-" +
      String(nombre)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    let id = base;
    for (let n = 2; idsExistentes.includes(id); n += 1) id = `${base}-${n}`;
    const nuevo = new Estacionamiento({ id, nombre, soloProfesores, capacidad, ocupados: 0, activo: true, poligono, pisos });
    nuevo.cambiarPuestosEspeciales({ motos, movilidadReducida });
    return nuevo;
  }

  // @HU-5.5 · German — dos nombres son el mismo si solo cambian mayúsculas, tildes o espacios
  static mismoNombre(a, b) {
    const limpio = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
    return limpio(a) === limpio(b);
  }

  // Algunos lugares tienen varias zonas con el mismo nombre (Presambilito, Pádel). La etiqueta
  // añade la zona sacada del id: la zona cuyo id es la base de las demás es la «principal»
  // (est-padel) y el resto toma lo que sigue (est-padel-norte → «norte»).
  static etiquetasUnicas(lista) {
    return lista.map((e) => {
      const grupo = lista.filter((o) => o.nombre === e.nombre);
      if (grupo.length === 1) return e.nombre;
      const base = grupo.find((b) => grupo.every((o) => o === b || o.id.startsWith(`${b.id}-`)));
      const zona = !base ? e.id : e === base ? "principal" : e.id.slice(base.id.length + 1);
      return `${e.nombre} (${zona})`;
    });
  }

  // Del registro guardado al modelo y de vuelta (lo usa EstacionamientoRepositorio).
  static desde(registro) {
    return new Estacionamiento(registro);
  }

  aRegistro() {
    return {
      id: this.#id,
      nombre: this.#nombre,
      etiqueta: this.#etiqueta,
      soloProfesores: this.#soloProfesores,
      capacidad: this.#capacidad,
      ocupados: this.#ocupados,
      activo: this.#activo,
      poligono: this.poligono,
      pisos: this.#pisos,
      motos: this.#motos,
      movilidadReducida: this.#movilidadReducida,
    };
  }
}
