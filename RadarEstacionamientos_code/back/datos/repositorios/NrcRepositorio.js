// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Guarda los NRC registrados por cada usuario
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Guarda edificio y aula de cada NRC
// Repositorio · Inscripciones NRC.
import { Repositorio } from "./Repositorio.js";
import { InscripcionNrc } from "../../logica/modelos/InscripcionNrc.js";

export class NrcRepositorio extends Repositorio {
  constructor(almacen) {
    super("inscripcionesNrc", InscripcionNrc, almacen);
  }

  async listarDe(dueno) {
    return (await this.listar()).filter((i) => i.esDe(dueno));
  }

  async buscarDeUsuarioPorNrc(dueno, nrc) {
    return this.buscarPorId(InscripcionNrc.crearId(dueno, nrc));
  }
}
