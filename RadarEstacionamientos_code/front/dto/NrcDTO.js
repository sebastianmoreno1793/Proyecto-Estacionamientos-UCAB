// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Datos enviados al registrar un NRC
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Datos enviados para elegir edificio y aula
// DTO · NRC del front.
export class NrcRegistroDTO {
  constructor({ nrc, edificioId = "", aula = "" }) {
    Object.assign(this, { nrc, edificioId, aula });
  }
}

export class UbicacionNrcDTO {
  constructor({ edificioId, aula }) {
    Object.assign(this, { edificioId, aula });
  }
}
