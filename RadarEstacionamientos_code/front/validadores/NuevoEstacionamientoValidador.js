// @HU-5.5 Crear y eliminar un estacionamiento · German — Revisa el nombre, la capacidad, los puestos especiales y que el contorno quede dentro del campus
// Validador · Estacionamiento nuevo. Que el nombre no se repita es una regla de negocio: la revisa el back.
import { Validador } from "./Validador.js";
import { CapacidadValidador } from "./CapacidadValidador.js";
import { EdificioValidador } from "./EdificioValidador.js";

export class NuevoEstacionamientoValidador extends Validador {
  static LARGO_MINIMO_NOMBRE = 2;
  static LARGO_MAXIMO_NOMBRE = 60;
  static PUNTOS_MINIMOS = 3;

  // poligono: texto con un punto por línea, «latitud, longitud» (por ejemplo 10.4651, -66.9760). Puede ir vacío.
  revisar({ nombre, capacidad, soloProfesores, motos, movilidadReducida, poligono }, anotar) {
    const limpio = String(nombre ?? "").replace(/\s+/g, " ").trim();
    if (limpio.length < NuevoEstacionamientoValidador.LARGO_MINIMO_NOMBRE) anotar("nombre", "Escribe el nombre del estacionamiento.");
    else if (!/[a-z0-9]/i.test(limpio.normalize("NFD"))) anotar("nombre", "El nombre debe tener letras o números.");
    else if (limpio.length > NuevoEstacionamientoValidador.LARGO_MAXIMO_NOMBRE) {
      anotar("nombre", `El nombre no puede pasar de ${NuevoEstacionamientoValidador.LARGO_MAXIMO_NOMBRE} caracteres.`);
    }

    const texto = this.texto(capacidad);
    let numero = null;
    if (!/^\d+$/.test(texto)) anotar("capacidad", "La capacidad debe ser un número entero de puestos.");
    else {
      numero = Number(texto);
      if (numero < 1) anotar("capacidad", "La capacidad debe ser de al menos 1 puesto.");
      else if (numero > CapacidadValidador.CAPACIDAD_MAXIMA) anotar("capacidad", `La capacidad no puede pasar de ${CapacidadValidador.CAPACIDAD_MAXIMA} puestos.`);
    }

    const especiales = CapacidadValidador.puestosEspeciales(this, { motos, movilidadReducida }, numero, anotar);
    return {
      nombre: limpio,
      capacidad: numero,
      soloProfesores: soloProfesores === true || soloProfesores === "on",
      motos: especiales.motos ?? 0,
      movilidadReducida: especiales.movilidadReducida ?? 0,
      poligono: this.#leerPoligono(poligono, anotar),
    };
  }

  // Cada línea «lat, lon» (o «lat lon»). Vacío = sin contorno (el mapa lo pone como un punto).
  #leerPoligono(valor, anotar) {
    const lineas = this.texto(valor).split(/\n+/).map((l) => l.trim()).filter(Boolean);
    if (lineas.length === 0) return [];
    const puntos = [];
    for (const linea of lineas) {
      const m = linea.match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
      if (!m) {
        anotar("poligono", `No entiendo el punto «${linea}». Escribe «latitud, longitud», uno por línea.`);
        return [];
      }
      puntos.push([Number(m[1]), Number(m[2])]);
    }
    if (puntos.length < NuevoEstacionamientoValidador.PUNTOS_MINIMOS) {
      anotar("poligono", "El contorno necesita al menos 3 puntos (o déjalo vacío).");
      return [];
    }
    const [lat0, lon0] = EdificioValidador.CENTRO_CAMPUS;
    const max = EdificioValidador.DISTANCIA_MAXIMA_GRADOS;
    if (puntos.some(([la, lo]) => Math.abs(la - lat0) > max || Math.abs(lo - lon0) > max)) {
      anotar("poligono", "Algún punto del contorno queda fuera del Campus Montalbán.");
      return [];
    }
    return puntos;
  }
}
