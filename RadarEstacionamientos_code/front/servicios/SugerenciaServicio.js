// @HU-7.2 Sugerir el estacionamiento libre más cercano · Manuel — Pide la sugerencia para un edificio (fetch GET /api/sugerencia)
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Manda «necesito=motos|movilidad» si el usuario lo pidió
// Servicio · Sugerencia.
import { ClienteHttp } from "./ClienteHttp.js";

export class SugerenciaServicio extends ClienteHttp {
  // Devuelve { ok, datos: { edificio, sugerido, alternativas }, error }.
  sugerir(edificioId, necesidad = null) {
    const extra = necesidad ? `&necesito=${encodeURIComponent(necesidad)}` : "";
    return this.get(`/api/sugerencia?edificio=${encodeURIComponent(edificioId)}${extra}`);
  }

  sugerirPorHorario() {
    return this.get("/api/sugerencia/horario");
  }
}
