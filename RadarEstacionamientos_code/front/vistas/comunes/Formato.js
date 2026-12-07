// Vista · Cómo se escriben las cifras y fechas en pantalla (no decide nada del negocio).
export class Formato {
  static #hora = new Intl.DateTimeFormat("es-VE", { timeZone: "America/Caracas", dateStyle: "short", timeStyle: "short" });

  // «1 libre», «12 libres».
  static libres(n) {
    return `${n} ${n === 1 ? "libre" : "libres"}`;
  }

  // «350 m» o «1,2 km».
  static distancia(metros) {
    return metros < 1000 ? `${metros} m` : `${(metros / 1000).toFixed(1).replace(".", ",")} km`;
  }

  static #soloHora = new Intl.DateTimeFormat("es-VE", { timeZone: "America/Caracas", timeStyle: "short" });

  // @HU-5.2 Ver los colores en vivo · German — Fecha ISO → solo la hora de Caracas («3:45 p. m.»).
  static hora(iso) {
    return Formato.#soloHora.format(new Date(iso));
  }

  // @HU-6.2 Ver cuánto se camina hasta el edificio · German — { metros, minutos } → «≈ 4 min caminando (290 m)».
  static caminando(caminando) {
    return caminando ? `≈ ${caminando.minutos} min caminando (${Formato.distancia(caminando.metros)})` : "";
  }

  // Fecha ISO → fecha y hora cortas de Caracas.
  static fechaHora(iso) {
    return Formato.#hora.format(new Date(iso));
  }

  // Nombre corto de un edificio para los chips del Inicio: «Edificio de Aulas» → «Aulas».
  static nombreCorto(nombre) {
    return String(nombre ?? "").replace(/^Edificio\s+(de\s+)?/i, "") || nombre;
  }
}
