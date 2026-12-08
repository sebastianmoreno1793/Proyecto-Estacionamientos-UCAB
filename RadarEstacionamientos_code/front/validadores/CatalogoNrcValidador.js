// @HU-2.5 Cargar el catálogo de NRC · Samuel — Valida y convierte JSON o CSV del catálogo de NRC de Ingeniería
import { Validador } from "./Validador.js";

const DIAS_VALIDOS = new Map([
  ["lunes", "Lunes"],
  ["martes", "Martes"],
  ["miércoles", "Miércoles"],
  ["miercoles", "Miércoles"],
  ["jueves", "Jueves"],
  ["viernes", "Viernes"],
  ["sábado", "Sábado"],
  ["sabado", "Sábado"],
]);

const HORA_VALIDA = /^([01]\d|2[0-3]):([0-5]\d)$/;

function aMinutos(hora) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

export class CatalogoNrcValidador extends Validador {
  revisar(datos = {}, anotar) {
    const crudo = this.texto(datos.texto);
    if (!crudo) {
      anotar("texto", "Pega o selecciona un archivo JSON o CSV con los NRC de Ingeniería.");
      return { catalogo: [] };
    }

    if (crudo.startsWith("[") || crudo.startsWith("{")) {
      let lista;
      try {
        const analizado = JSON.parse(crudo);
        lista = Array.isArray(analizado) ? analizado : analizado?.catalogo;
      } catch {
        anotar("texto", "El JSON del catálogo no tiene un formato válido.");
        return { catalogo: [] };
      }
      if (!Array.isArray(lista)) {
        anotar("texto", "El JSON debe ser una lista de materias o un objeto con «catalogo».");
        return { catalogo: [] };
      }
      return { catalogo: this.#validarLista(lista, anotar) };
    }

    return { catalogo: this.#analizarCsv(crudo, anotar) };
  }

  #analizarCsv(crudo, anotar) {
    const lineas = crudo
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lineas.length === 0) {
      anotar("texto", "El archivo está vacío.");
      return [];
    }

    const separador = lineas[0].includes(";") ? ";" : ",";
    const primera = lineas[0].split(separador).map((c) => c.trim().toLowerCase());
    const empiezaConCabecera = primera[0] === "nrc" || primera[1] === "materia";
    const filas = empiezaConCabecera ? lineas.slice(1) : lineas;

    if (filas.length === 0) {
      anotar("texto", "El CSV solo tiene cabecera y ningún NRC.");
      return [];
    }

    const porNrc = new Map();
    for (let i = 0; i < filas.length; i++) {
      const columnas = filas[i].split(separador).map((c) => c.trim());
      if (columnas.length < 5) {
        anotar(
          "texto",
          `Línea ${i + 1}: usa 5 columnas separadas por coma o punto y coma (NRC,Materia,Día,Inicio,Fin).`,
        );
        return [];
      }
      const [nrc, materia, diaCrudo, inicio, fin] = columnas;
      const dia = DIAS_VALIDOS.get(diaCrudo.toLowerCase());
      if (!/^\d{5}$/.test(nrc)) {
        anotar("texto", `Línea ${i + 1}: el NRC «${nrc}» debe tener 5 dígitos.`);
        return [];
      }
      if (!materia) {
        anotar("texto", `Línea ${i + 1}: falta el nombre de la materia.`);
        return [];
      }
      if (!dia || !HORA_VALIDA.test(inicio) || !HORA_VALIDA.test(fin) || aMinutos(inicio) >= aMinutos(fin)) {
        anotar("texto", `Línea ${i + 1}: horario inválido («${diaCrudo} ${inicio}-${fin}»).`);
        return [];
      }

      if (!porNrc.has(nrc)) {
        porNrc.set(nrc, { nrc, materia, escuela: "Ingeniería", bloques: [] });
      } else if (porNrc.get(nrc).materia !== materia) {
        anotar("texto", `El NRC ${nrc} aparece con nombres de materia distintos.`);
        return [];
      }
      porNrc.get(nrc).bloques.push({ dia, inicio, fin });
    }

    return [...porNrc.values()];
  }

  #validarLista(lista, anotar) {
    if (lista.length === 0) {
      anotar("texto", "El catálogo debe incluir al menos un NRC.");
      return [];
    }
    const normalizada = [];
    const vistos = new Set();

    for (let i = 0; i < lista.length; i++) {
      const item = lista[i];
      const nrc = this.texto(item?.nrc);
      const materia = this.texto(item?.materia);
      const escuela = this.texto(item?.escuela || "Ingeniería");

      if (!/^\d{5}$/.test(nrc)) {
        anotar("texto", `Elemento ${i + 1}: el NRC debe tener 5 dígitos.`);
        return [];
      }
      if (vistos.has(nrc)) {
        anotar("texto", `El NRC ${nrc} está duplicado en la lista.`);
        return [];
      }
      vistos.add(nrc);
      if (!materia) {
        anotar("texto", `NRC ${nrc}: falta el nombre de la materia.`);
        return [];
      }
      if (escuela.toLowerCase() !== "ingeniería" && escuela.toLowerCase() !== "ingenieria") {
        anotar("texto", `NRC ${nrc}: solo se admite la Escuela de Ingeniería.`);
        return [];
      }
      if (!Array.isArray(item?.bloques) || item.bloques.length === 0) {
        anotar("texto", `NRC ${nrc}: debe tener al menos un bloque horario.`);
        return [];
      }

      const bloques = [];
      for (const b of item.bloques) {
        const dia = DIAS_VALIDOS.get(this.texto(b?.dia).toLowerCase());
        const inicio = this.texto(b?.inicio);
        const fin = this.texto(b?.fin);
        if (!dia || !HORA_VALIDA.test(inicio) || !HORA_VALIDA.test(fin) || aMinutos(inicio) >= aMinutos(fin)) {
          anotar("texto", `NRC ${nrc}: bloque horario inválido (${inicio}-${fin}).`);
          return [];
        }
        bloques.push({ dia, inicio, fin });
      }

      normalizada.push({ nrc, materia, escuela: "Ingeniería", bloques });
    }

    return normalizada;
  }
}
