// @HU-6.2 Ver cuánto se camina hasta el edificio · German — Convierte la distancia en línea recta en metros y minutos caminando
// Modelo · Caminata desde un estacionamiento hasta un edificio.
//
// Todavía no hay un mapa de los caminos del campus, así que la distancia caminando se estima a
// partir de la línea recta: por las escaleras, rampas y pasillos se camina más que en línea recta.
// Los dos valores se ajustan aquí, en un solo lugar, cuando se midan en la visita al campus.
export class Caminata {
  // Cuánto más se camina que la línea recta (30 % más).
  static FACTOR_DE_RODEO = 1.3;
  // Paso normal de una persona: 75 metros por minuto (4,5 km/h).
  static METROS_POR_MINUTO = 75;

  #metros;

  constructor(metros) {
    this.#metros = metros;
  }

  // @HU-6.2 Ver cuánto se camina hasta el edificio · German
  // REGLA: metros caminando = línea recta × 1,3, redondeado a la decena.
  static desdeLineaRecta(metrosEnLineaRecta) {
    return new Caminata(Math.round((Math.max(0, metrosEnLineaRecta) * Caminata.FACTOR_DE_RODEO) / 10) * 10);
  }

  get metros() {
    return this.#metros;
  }

  // @HU-6.2 Ver cuánto se camina hasta el edificio · German
  // REGLA: minutos redondeados hacia arriba y nunca menos de 1.
  get minutos() {
    return Math.max(1, Math.ceil(this.#metros / Caminata.METROS_POR_MINUTO));
  }

  aJSON() {
    return { metros: this.metros, minutos: this.minutos };
  }
}
