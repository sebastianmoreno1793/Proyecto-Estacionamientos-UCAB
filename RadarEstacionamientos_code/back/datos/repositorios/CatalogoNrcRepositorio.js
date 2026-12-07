// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Lee el catálogo inicial de NRC de Ingeniería
// Repositorio · Catálogo de NRC.
import { Repositorio } from "./Repositorio.js";
import { MateriaNrc } from "../../logica/modelos/MateriaNrc.js";

export class CatalogoNrcRepositorio extends Repositorio {
  constructor(almacen) {
    super("catalogoNrc", MateriaNrc, almacen);
  }

  async buscarPorNrc(nrc) {
    return this.buscarPorId(MateriaNrc.normalizarCodigo(nrc));
  }

  idDe(registro) {
    return registro.nrc;
  }
}
