// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Datos de catálogo e inscripciones NRC
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Datos para asignar edificio y aula de un NRC
// DTO · NRC.
export class NrcDTO {
  constructor(datos) {
    Object.assign(this, datos);
  }

  static desdeRegistroCuerpo(cuerpo) {
    const texto = (v) => String(v ?? "").trim();
    return new NrcDTO({
      nrc: texto(cuerpo.nrc),
      edificioId: texto(cuerpo.edificioId),
      aula: texto(cuerpo.aula),
    });
  }

  static desdeUbicacionCuerpo(cuerpo) {
    const texto = (v) => String(v ?? "").trim();
    return new NrcDTO({
      edificioId: texto(cuerpo.edificioId),
      aula: texto(cuerpo.aula),
    });
  }

  static desdeCatalogo(materiaNrc) {
    const { nrc, materia, escuela, bloques } = materiaNrc.aRegistro();
    return new NrcDTO({
      nrc,
      materia,
      escuela,
      bloques,
      horarioTexto: materiaNrc.horarioEnTexto(),
    });
  }

  static desdeInscripcion(inscripcion) {
    const { id, nrc, materia, escuela, bloques, edificioId, edificioNombre, aula, registradoEn } = inscripcion.aRegistro();
    return new NrcDTO({
      id,
      nrc,
      materia,
      escuela,
      bloques,
      horarioTexto: inscripcion.horarioEnTexto(),
      edificioId,
      edificioNombre,
      aula,
      registradoEn,
    });
  }
}
