// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Lee el catálogo inicial de NRC de Ingeniería
// @HU-2.5 Cargar el catálogo de NRC · Samuel — Reemplaza el catálogo de NRC en memoria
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

  // @HU-2.5 Cargar el catálogo de NRC · Samuel
  async reemplazarTodo(materias) {
    const registros = materias.map((m) => m.aRegistro());
    this.registros.splice(0, this.registros.length, ...registros);
    return this.listar();
  }

  idDe(registro) {
    return registro.nrc;
  }
}
