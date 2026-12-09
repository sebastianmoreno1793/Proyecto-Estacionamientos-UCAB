// @HU-4.2 Consultar el semáforo de ocupación · Aaron — Lo que cualquiera puede ver: libres, porcentaje y semáforo, sin datos personales
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Dice si sus libres pueden estar viejos (campo sinDatos)
// @HU-5.1 Consultar los estacionamientos en el mapa del campus · German — Con la forma (polígono y pisos) para dibujarlo
// @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — Los cambios que manda el administrador
// @HU-5.3 Ver el detalle de cada estacionamiento · German — El detalle: último movimiento, entradas y salidas de hoy e incidencias pendientes
// @HU-5.5 Crear y eliminar un estacionamiento · German — Lo que manda el administrador para crear uno
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Cuántos puestos para motos y para movilidad reducida tiene
// DTO · Estacionamiento. Nunca sale el modelo «bruto»: va al mapa, a la API y al canal en vivo.
export class EstacionamientoDTO {
  constructor(datos) {
    Object.assign(this, datos);
  }

  // conForma: añade polígono y pisos (GET /api/estacionamientos, para el mapa).
  // sinDatos (HU 4.4): null si el dato es confiable, o { motivo, ultimoAviso, minutosSinAviso } (VigiaDeDatos).
  static desdeModelo(e, { conForma = false, sinDatos = null } = {}) {
    return new EstacionamientoDTO({
      id: e.id,
      nombre: e.nombre,
      etiqueta: e.etiqueta,
      soloProfesores: e.soloProfesores,
      capacidad: e.capacidad,
      ocupados: e.ocupados,
      libres: e.libres(),
      porcentaje: e.porcentaje(),
      activo: e.activo,
      semaforo: e.semaforo().aJSON(),
      motos: e.motos,
      movilidadReducida: e.movilidadReducida,
      sinDatos,
      ...(conForma ? { poligono: e.poligono } : {}),
      ...(conForma && e.pisos ? { pisos: e.pisos } : {}),
    });
  }

  // PATCH /api/estacionamientos/:id { capacidad?, activo? }: lo que no viene se queda como está.
  // Solo pasa la capacidad a número y toma «activo» si es true o false (el formato lo revisa el front).
  static cambiosDesdeCuerpo(cuerpo) {
    return {
      capacidad: EstacionamientoDTO.#numero(cuerpo.capacidad),
      activo: typeof cuerpo.activo === "boolean" ? cuerpo.activo : undefined,
      motos: EstacionamientoDTO.#numero(cuerpo.motos),
      movilidadReducida: EstacionamientoDTO.#numero(cuerpo.movilidadReducida),
    };
  }

  // @HU-5.5 Crear y eliminar un estacionamiento · German
  // POST /api/estacionamientos { nombre, capacidad, soloProfesores?, motos?, movilidadReducida?, poligono? }.
  // Solo convierte los tipos; el formato lo revisa el front (NuevoEstacionamientoValidador).
  static nuevoDesdeCuerpo(cuerpo) {
    return {
      nombre: String(cuerpo.nombre ?? "").replace(/\s+/g, " ").trim(),
      capacidad: EstacionamientoDTO.#numero(cuerpo.capacidad),
      soloProfesores: cuerpo.soloProfesores === true,
      motos: EstacionamientoDTO.#numero(cuerpo.motos) ?? 0,
      movilidadReducida: EstacionamientoDTO.#numero(cuerpo.movilidadReducida) ?? 0,
      poligono: Array.isArray(cuerpo.poligono) ? cuerpo.poligono.map((p) => [Number(p?.[0]), Number(p?.[1])]) : [],
    };
  }

  // @HU-5.3 Ver el detalle de cada estacionamiento · German
  // El estacionamiento con su forma y lo que pasó hoy: { ...estacionamiento, ultimoMovimiento, entradasHoy, salidasHoy, incidenciasPendientes }.
  static detalle(e, { ultimoMovimiento = null, entradasHoy = 0, salidasHoy = 0, incidenciasPendientes = 0 }) {
    return new EstacionamientoDTO({
      ...EstacionamientoDTO.desdeModelo(e, { conForma: true }),
      ultimoMovimiento: ultimoMovimiento ? { tipo: ultimoMovimiento.tipo, hora: ultimoMovimiento.hora } : null,
      entradasHoy,
      salidasHoy,
      incidenciasPendientes,
    });
  }

  static #numero(valor) {
    return valor === undefined || valor === null || valor === "" ? undefined : Number(valor);
  }
}
