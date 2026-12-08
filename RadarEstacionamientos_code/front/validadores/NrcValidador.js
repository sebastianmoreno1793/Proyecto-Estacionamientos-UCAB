// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Revisa el código NRC de 5 dígitos y ubicación opcional conjunta
// Validador · Registro de NRC.
import { Validador } from "./Validador.js";

export class NrcValidador extends Validador {
  static LARGO_MAXIMO_AULA = 20;

  static normalizarCodigo(nrc) {
    return String(nrc ?? "").trim();
  }

  static esCodigoValido(nrc) {
    return /^\d{5}$/.test(NrcValidador.normalizarCodigo(nrc));
  }

  revisar({ nrc, edificioId = "", aula = "" }, anotar) {
    const codigo = NrcValidador.normalizarCodigo(nrc);
    if (!NrcValidador.esCodigoValido(codigo)) {
      anotar("nrc", "El NRC debe tener exactamente 5 dígitos numéricos (ej. 10421).");
    }

    const edificio = this.texto(edificioId);
    const salon = this.texto(aula);
    if ((edificio && !salon) || (!edificio && salon)) {
      const campo = edificio ? "aula" : "edificioId";
      anotar(campo, "Si agregas ubicación al registrar, elige el edificio e indica el aula.");
    } else if (salon && salon.length > NrcValidador.LARGO_MAXIMO_AULA) {
      anotar("aula", `El aula no puede tener más de ${NrcValidador.LARGO_MAXIMO_AULA} caracteres.`);
    }

    return { nrc: codigo, edificioId: edificio, aula: salon };
  }
}
