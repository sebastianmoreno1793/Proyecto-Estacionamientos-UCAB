// @HU-5.5 Crear y eliminar un estacionamiento · German — Ubica en la imagen de la maqueta un estacionamiento recién creado
// La imagen de la maqueta trae los puntos ya calculados de los estacionamientos que existían (maqueta.json).
// Para uno nuevo, se calcula una transformación afín (latitud, longitud) → (x, y) con mínimos cuadrados,
// usando las esquinas de los estacionamientos conocidos: su esquina en el mapa real ↔ su esquina en la imagen.
export class ProyeccionMaqueta {
  #coef; // [[a, b, c], [d, e, f]]: x = a·u + b·v + c ; y = d·u + e·v + f
  #origen; // u y v son la latitud y la longitud medidas desde el centro, en diezmilésimas de grado

  // conocidos: [{ poligono: [[lat, lon]...], puntos: [[x, y]...], pisos }]. Cada esquina del polígono
  // corresponde a la misma esquina en la imagen (la maqueta se hizo con cámara ortográfica: es afín).
  constructor(conocidos) {
    const usables = conocidos.filter((c) => c.poligono?.length && c.poligono.length === c.puntos?.length && !c.pisos); // los de varios pisos se ven más arriba
    const esquinas = usables.flatMap((c) => c.poligono);
    this.#origen = esquinas.length ? ProyeccionMaqueta.centro(esquinas) : [0, 0];
    const pares = usables.flatMap((c) => c.poligono.map((p, i) => [this.#local(p), c.puntos[i]]));
    this.#coef = pares.length >= 3 ? [0, 1].map((eje) => ProyeccionMaqueta.#ajustar(pares, eje)) : null;
  }

  // Sin centrar, las cuentas pierden precisión: lat y lon cambian muy poco dentro del campus.
  #local([lat, lon]) {
    return [(lat - this.#origen[0]) * 1e4, (lon - this.#origen[1]) * 1e4];
  }

  get sePuede() {
    return this.#coef !== null;
  }

  // Un punto [lat, lon] → [x, y] en la imagen.
  punto(latLon) {
    const [u, v] = this.#local(latLon);
    const [[a, b, c], [d, e, f]] = this.#coef;
    return [a * u + b * v + c, d * u + e * v + f].map((v) => Math.round(v * 10) / 10);
  }

  // Un polígono [[lat, lon]...] → { puntos, etiqueta } como los de maqueta.json; null si no se puede.
  proyectar(poligono) {
    if (!this.sePuede || !poligono || poligono.length < 3) return null;
    const puntos = poligono.map((p) => this.punto(p));
    return { puntos, etiqueta: ProyeccionMaqueta.centro(puntos) };
  }

  static centro(puntos) {
    const n = puntos.length;
    return [puntos.reduce((s, p) => s + p[0], 0) / n, puntos.reduce((s, p) => s + p[1], 0) / n];
  }

  // Mínimos cuadrados de salida[eje] = a·lat + b·lon + c (ecuaciones normales 3×3, resueltas por Cramer).
  static #ajustar(pares, eje) {
    const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const v = [0, 0, 0];
    for (const [[u, v2], salida] of pares) {
      const fila = [u, v2, 1];
      for (let i = 0; i < 3; i++) {
        v[i] += fila[i] * salida[eje];
        for (let j = 0; j < 3; j++) m[i][j] += fila[i] * fila[j];
      }
    }
    const det = (a) =>
      a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
    const d = det(m);
    return [0, 1, 2].map((k) => det(m.map((fila, i) => fila.map((x, j) => (j === k ? v[i] : x)))) / d);
  }
}
