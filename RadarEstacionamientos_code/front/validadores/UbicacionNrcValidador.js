// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Valida el edificio elegido de la lista y el aula de la materia
// Validador · Edificio y aula de un NRC.
import { Validador } from "./Validador.js";

export class UbicacionNrcValidador extends Validador {
  static LARGO_MAXIMO_AULA = 20;

  revisar({ edificioId, aula }, anotar) {
    const edificio = this.texto(edificioId);
    const salon = this.texto(aula);

    if (!edificio) anotar("edificioId", "Elige el edificio de la lista.");
    if (!salon) anotar("aula", "Indica el aula de este NRC (ej. A-204).");
    else if (!/[\p{L}\p{N}]/u.test(salon)) anotar("aula", "El aula debe tener letras o números.");
    else if (salon.length > UbicacionNrcValidador.LARGO_MAXIMO_AULA) {
      anotar("aula", `El aula no puede tener más de ${UbicacionNrcValidador.LARGO_MAXIMO_AULA} caracteres.`);
    }

    return { edificioId: edificio, aula: salon };
  }
}
