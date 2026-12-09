// @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — Revisa que la capacidad sea un entero entre 1 y 2000 y que «activo» sea sí o no
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Revisa que los puestos para motos y movilidad reducida sean enteros entre 0 y la capacidad
// Validador · Capacidad, estado y puestos especiales de un estacionamiento.
import { Validador } from "./Validador.js";

export class CapacidadValidador extends Validador {
  static CAPACIDAD_MAXIMA = 2000;

  revisar({ capacidad, activo, motos, movilidadReducida }, anotar) {
    const texto = this.texto(capacidad);
    let numero = null;
    if (!/^\d+$/.test(texto)) anotar("capacidad", "La capacidad debe ser un número entero de puestos.");
    else {
      numero = Number(texto);
      if (numero < 1) anotar("capacidad", "La capacidad debe ser de al menos 1 puesto. Para cerrarlo, desmarca «Activo».");
      if (numero > CapacidadValidador.CAPACIDAD_MAXIMA) {
        anotar("capacidad", `La capacidad no puede pasar de ${CapacidadValidador.CAPACIDAD_MAXIMA} puestos.`);
      }
    }
    if (typeof activo !== "boolean") anotar("activo", "«Activo» debe ser sí o no.");
    const especiales = CapacidadValidador.puestosEspeciales(this, { motos, movilidadReducida }, numero, anotar);
    return { capacidad: numero, activo, ...especiales };
  }

  // @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German
  // Los puestos para motos y movilidad reducida: opcionales (vacío = no se cambian), enteros de 0 a la capacidad.
  // También lo usa NuevoEstacionamientoValidador (HU 5.5).
  static puestosEspeciales(validador, valores, capacidad, anotar) {
    const nombres = { motos: "motos", movilidadReducida: "movilidad reducida" };
    const limpios = {};
    for (const campo of Object.keys(nombres)) {
      const texto = validador.texto(valores[campo]);
      if (texto === "") continue;
      if (!/^\d+$/.test(texto)) {
        anotar(campo, `Los puestos para ${nombres[campo]} deben ser un número entero (0 si no hay).`);
        continue;
      }
      const n = Number(texto);
      if (capacidad !== null && n > capacidad) anotar(campo, `Los puestos para ${nombres[campo]} no pueden pasar de la capacidad (${capacidad}).`);
      limpios[campo] = n;
    }
    return limpios;
  }
}
