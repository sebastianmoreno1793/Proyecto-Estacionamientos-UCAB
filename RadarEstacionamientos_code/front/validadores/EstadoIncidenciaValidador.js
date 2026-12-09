// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Revisa que el estado elegido sea válido antes de llamar al back
// Validador · Cambio de estado de una incidencia (vigilancia / administración).
import { Validador } from "./Validador.js";

export class EstadoIncidenciaValidador extends Validador {
  static ESTADOS_POR_DEFECTO = ["pendiente", "en_proceso", "atendida"];
  #estados;

  constructor({ estados = EstadoIncidenciaValidador.ESTADOS_POR_DEFECTO } = {}) {
    super();
    this.#estados = estados;
  }

  revisar({ estado }, anotar) {
    const limpio = String(estado ?? "").trim();
    if (!this.#estados.includes(limpio)) anotar("estado", "un estado válido (Pendiente, En proceso o Atendida)");
    return { estado: limpio };
  }

  resumir(faltan) {
    return faltan.length ? `Elige ${faltan.join(" y ")}.` : null;
  }
}
