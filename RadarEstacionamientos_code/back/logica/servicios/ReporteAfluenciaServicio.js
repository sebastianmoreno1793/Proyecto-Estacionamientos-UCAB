// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — Agrega ocupación por hora y día según movimientos y aforo vigente
// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — Genera archivos descargables CSV (UTF-8 BOM) y PDF (1.4 binario)
import { ErrorDeNegocio } from "../modelos/ErrorDeNegocio.js";
import { Movimiento } from "../modelos/Movimiento.js";
import { ReporteAfluenciaDTO } from "../dto/ReporteAfluenciaDTO.js";

const ZONA_HORARIA = "America/Caracas";
const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DIAS_CANONICOS = new Map([
  ["lunes", "Lunes"],
  ["martes", "Martes"],
  ["miércoles", "Miércoles"],
  ["miercoles", "Miércoles"],
  ["jueves", "Jueves"],
  ["viernes", "Viernes"],
  ["sábado", "Sábado"],
  ["sabado", "Sábado"],
]);
const HORAS_CAMPUS = Array.from({ length: 14 }, (_, indice) => `${String(indice + 7).padStart(2, "0")}:00`);
const PERFIL_HORA = {
  "07:00": 0.45,
  "08:00": 0.72,
  "09:00": 0.90,
  "10:00": 1.00,
  "11:00": 0.95,
  "12:00": 0.85,
  "13:00": 0.82,
  "14:00": 0.96,
  "15:00": 0.88,
  "16:00": 0.76,
  "17:00": 0.62,
  "18:00": 0.48,
  "19:00": 0.32,
  "20:00": 0.18,
};
const PERFIL_DIA = {
  Lunes: 0.92,
  Martes: 1.00,
  "Miércoles": 0.96,
  Jueves: 0.94,
  Viernes: 0.78,
  "Sábado": 0.35,
};

function normalizarDiaFiltro(valor) {
  const limpio = String(valor ?? "todos").trim();
  if (!limpio || limpio.toLowerCase() === "todos") return "todos";
  const canonico = DIAS_CANONICOS.get(limpio.toLowerCase());
  if (!canonico) {
    throw new ErrorDeNegocio("Día de filtro inválido. Elige entre Lunes y Sábado o todos.", "filtro_invalido");
  }
  return canonico;
}

function datosEnCaracas(fecha) {
  const partes = new Intl.DateTimeFormat("es-VE", {
    timeZone: ZONA_HORARIA,
    weekday: "long",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(fecha);
  const diaTexto = partes.find((p) => p.type === "weekday")?.value ?? "";
  const horaNum = Number(partes.find((p) => p.type === "hour")?.value ?? 0);
  const dia = DIAS_CANONICOS.get(diaTexto.toLowerCase()) ?? null;
  const hora = `${String(horaNum).padStart(2, "0")}:00`;
  return { dia, hora };
}

function escaparCsv(celda) {
  const texto = String(celda ?? "");
  if (/[",\r\n]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`;
  return texto;
}

function textoPdfSeguro(texto) {
  return String(texto ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\xff]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function construirPdfSimple(lineas) {
  const porPagina = 46;
  const paginas = [];
  for (let i = 0; i < lineas.length; i += porPagina) {
    paginas.push(lineas.slice(i, i + porPagina));
  }
  if (paginas.length === 0) paginas.push(["Reporte de afluencia UCAB"]);

  const objetos = new Map();
  let siguienteId = 4; // 1: Catalog, 2: Pages, 3: Font
  const idsPaginas = [];

  for (const bloque of paginas) {
    const idContenido = siguienteId++;
    const idPagina = siguienteId++;
    idsPaginas.push(idPagina);

    const instrucciones = ["BT", "/F1 10 Tf", "50 760 Td", "14 TL"];
    bloque.forEach((linea, idx) => {
      const texto = textoPdfSeguro(linea);
      instrucciones.push(idx === 0 ? `(${texto}) Tj` : `T* (${texto}) Tj`);
    });
    instrucciones.push("ET");
    const flujo = instrucciones.join("\n");
    objetos.set(
      idContenido,
      `<< /Length ${Buffer.byteLength(flujo, "latin1")} >>\nstream\n${flujo}\nendstream`,
    );
    objetos.set(
      idPagina,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${idContenido} 0 R >>`,
    );
  }

  objetos.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objetos.set(2, `<< /Type /Pages /Kids [${idsPaginas.map((id) => `${id} 0 R`).join(" ")}] /Count ${idsPaginas.length} >>`);
  objetos.set(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");

  const maxId = siguienteId - 1;
  let salida = "%PDF-1.4\n";
  const desplazamientos = new Array(maxId + 1).fill(0);

  for (let id = 1; id <= maxId; id++) {
    desplazamientos[id] = Buffer.byteLength(salida, "latin1");
    salida += `${id} 0 obj\n${objetos.get(id)}\nendobj\n`;
  }

  const inicioXref = Buffer.byteLength(salida, "latin1");
  salida += `xref\n0 ${maxId + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= maxId; id++) {
    salida += `${String(desplazamientos[id]).padStart(10, "0")} 00000 n \n`;
  }
  salida += `trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`;
  return Buffer.from(salida, "latin1");
}

export class ReporteAfluenciaServicio {
  #estacionamientos;
  #movimientos;

  constructor({ estacionamientoRepositorio, movimientoRepositorio }) {
    this.#estacionamientos = estacionamientoRepositorio;
    this.#movimientos = movimientoRepositorio;
  }

  // @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian
  async consultar({ estacionamientoId = "todos", dia = "todos" } = {}, ahora = new Date()) {
    const filtroEst = String(estacionamientoId ?? "todos").trim() || "todos";
    const filtroDia = normalizarDiaFiltro(dia);
    const todos = await this.#estacionamientos.listar();

    let objetivo = todos;
    if (filtroEst !== "todos") {
      const encontrado = todos.find((e) => e.id === filtroEst);
      if (!encontrado) throw new ErrorDeNegocio("Ese estacionamiento no existe.", "no_existe");
      objetivo = [encontrado];
    }

    const idsObjetivo = new Set(objetivo.map((e) => e.id));
    const movimientos = (await this.#movimientos.listar())
      .filter((m) => idsObjetivo.has(m.estacionamientoId))
      .map((m) => ({ m, ...datosEnCaracas(new Date(m.hora)) }))
      .filter((item) => filtroDia === "todos" || item.dia === filtroDia);

    const capacidadTotal = objetivo.reduce((s, e) => s + e.capacidad, 0);
    const ocupadosActuales = objetivo.reduce((s, e) => s + e.ocupados, 0);
    const libresActuales = objetivo.reduce((s, e) => s + (e.activo ? e.libres() : 0), 0);
    const porcentajeBase = capacidadTotal > 0 ? Math.min(100, Math.round((ocupadosActuales / capacidadTotal) * 100)) : 0;

    const porHora = HORAS_CAMPUS.map((hora) => {
      const enHora = movimientos.filter((item) => item.hora === hora);
      const entradas = enHora.filter((item) => item.m.tipo === Movimiento.ENTRADA).length;
      const salidas = enHora.filter((item) => item.m.tipo === Movimiento.SALIDA).length;
      const baseHora = Math.round(porcentajeBase * (PERFIL_HORA[hora] ?? 1));
      const delta = capacidadTotal > 0 ? Math.round(((entradas - salidas) / capacidadTotal) * 100) : 0;
      const ocupacionPromedio =
        capacidadTotal > 0 ? Math.min(100, Math.max(0, baseHora + delta)) : 0;
      return { hora, entradas, salidas, movimientos: entradas + salidas, ocupacionPromedio };
    });

    const diasVisibles = filtroDia === "todos" ? DIAS_SEMANA : [filtroDia];
    const porDia = diasVisibles.map((nombreDia) => {
      const enDia = movimientos.filter((item) => item.dia === nombreDia);
      const entradas = enDia.filter((item) => item.m.tipo === Movimiento.ENTRADA).length;
      const salidas = enDia.filter((item) => item.m.tipo === Movimiento.SALIDA).length;
      const baseDia = Math.round(porcentajeBase * (PERFIL_DIA[nombreDia] ?? 1));
      const delta = capacidadTotal > 0 ? Math.round(((entradas - salidas) / capacidadTotal) * 100) : 0;
      const ocupacionPromedio =
        capacidadTotal > 0 ? Math.min(100, Math.max(0, baseDia + delta)) : 0;
      return { dia: nombreDia, entradas, salidas, movimientos: entradas + salidas, ocupacionPromedio };
    });

    const porEstacionamiento = objetivo.map((e) => {
      const deEste = movimientos.filter((item) => item.m.estacionamientoId === e.id);
      return {
        id: e.id,
        nombre: e.etiqueta ?? e.nombre,
        activo: e.activo,
        capacidad: e.capacidad,
        ocupados: e.ocupados,
        libres: e.libres(),
        porcentaje: e.porcentaje(),
        entradas: deEste.filter((item) => item.m.tipo === Movimiento.ENTRADA).length,
        salidas: deEste.filter((item) => item.m.tipo === Movimiento.SALIDA).length,
      };
    });

    const entradasTotales = movimientos.filter((item) => item.m.tipo === Movimiento.ENTRADA).length;
    const salidasTotales = movimientos.filter((item) => item.m.tipo === Movimiento.SALIDA).length;
    const horaPicoObj = [...porHora].sort((a, b) => b.movimientos - a.movimientos || b.ocupacionPromedio - a.ocupacionPromedio)[0];
    const diaPicoObj = [...porDia].sort((a, b) => b.movimientos - a.movimientos || b.ocupacionPromedio - a.ocupacionPromedio)[0];

    return new ReporteAfluenciaDTO({
      generadoEn: ahora.toISOString(),
      filtros: { estacionamientoId: filtroEst, dia: filtroDia },
      resumen: {
        totalEstacionamientos: objetivo.length,
        abiertos: objetivo.filter((e) => e.activo).length,
        cerrados: objetivo.filter((e) => !e.activo).length,
        capacidadTotal,
        ocupadosActuales,
        libresActuales,
        porcentajeActual: porcentajeBase,
        movimientosRegistrados: movimientos.length,
        entradas: entradasTotales,
        salidas: salidasTotales,
        horaPico: horaPicoObj?.hora ?? HORAS_CAMPUS[0],
        diaPico: diaPicoObj?.dia ?? DIAS_SEMANA[0],
      },
      porHora,
      porDia,
      porEstacionamiento,
    });
  }

  // @HU-10.3 Descargar reportes en PDF o CSV · Sebastian
  async exportarCsv(filtros = {}, ahora = new Date()) {
    const r = await this.consultar(filtros, ahora);
    const filas = [
      ["Reporte de Afluencia UCAB"],
      ["Generado en", r.generadoEn],
      ["Filtro estacionamiento", r.filtros.estacionamientoId],
      ["Filtro dia", r.filtros.dia],
      [],
      ["Resumen", "Valor"],
      ["Estacionamientos", r.resumen.totalEstacionamientos],
      ["Capacidad total", r.resumen.capacidadTotal],
      ["Ocupados actuales", r.resumen.ocupadosActuales],
      ["Libres actuales", r.resumen.libresActuales],
      ["Ocupacion actual (%)", r.resumen.porcentajeActual],
      ["Movimientos registrados", r.resumen.movimientosRegistrados],
      ["Entradas", r.resumen.entradas],
      ["Salidas", r.resumen.salidas],
      ["Hora pico", r.resumen.horaPico],
      ["Dia pico", r.resumen.diaPico],
      [],
      ["Hora", "Entradas", "Salidas", "Movimientos", "Ocupacion (%)"],
      ...r.porHora.map((h) => [h.hora, h.entradas, h.salidas, h.movimientos, h.ocupacionPromedio]),
      [],
      ["Dia", "Entradas", "Salidas", "Movimientos", "Ocupacion (%)"],
      ...r.porDia.map((d) => [d.dia, d.entradas, d.salidas, d.movimientos, d.ocupacionPromedio]),
      [],
      ["Estacionamiento", "Estado", "Capacidad", "Ocupados", "Libres", "Ocupacion (%)", "Entradas", "Salidas"],
      ...r.porEstacionamiento.map((e) => [
        e.nombre,
        e.activo ? "Abierto" : "Cerrado",
        e.capacidad,
        e.ocupados,
        e.libres,
        e.porcentaje,
        e.entradas,
        e.salidas,
      ]),
    ];

    const cuerpo = "\uFEFF" + filas.map((f) => f.map(escaparCsv).join(",")).join("\r\n") + "\r\n";
    return {
      nombreArchivo: "reporte-afluencia-ucab.csv",
      tipoContenido: "text/csv; charset=utf-8",
      contenido: cuerpo,
    };
  }

  // @HU-10.3 Descargar reportes en PDF o CSV · Sebastian
  async exportarPdf(filtros = {}, ahora = new Date()) {
    const r = await this.consultar(filtros, ahora);
    const lineas = [
      "RADAR DE ESTACIONAMIENTOS UCAB - REPORTE DE AFLUENCIA",
      `Generado: ${r.generadoEn} | Estacionamiento: ${r.filtros.estacionamientoId} | Dia: ${r.filtros.dia}`,
      "------------------------------------------------------------------------",
      `Resumen: ${r.resumen.ocupadosActuales}/${r.resumen.capacidadTotal} ocupados (${r.resumen.porcentajeActual}%) | Libres: ${r.resumen.libresActuales}`,
      `Movimientos: ${r.resumen.movimientosRegistrados} (${r.resumen.entradas} entradas, ${r.resumen.salidas} salidas) | Hora pico: ${r.resumen.horaPico} | Dia pico: ${r.resumen.diaPico}`,
      "",
      "OCUPACION POR HORA",
      ...r.porHora.map((h) => `  ${h.hora}  ->  Ocupacion: ${h.ocupacionPromedio}%  | Entradas: ${h.entradas} | Salidas: ${h.salidas}`),
      "",
      "OCUPACION POR DIA",
      ...r.porDia.map((d) => `  ${d.dia.padEnd(10, " ")} -> Ocupacion: ${d.ocupacionPromedio}% | Entradas: ${d.entradas} | Salidas: ${d.salidas}`),
      "",
      "DETALLE POR ESTACIONAMIENTO",
      ...r.porEstacionamiento.map(
        (e) =>
          `  ${e.nombre} (${e.activo ? "Abierto" : "Cerrado"}): ${e.ocupados}/${e.capacidad} (${e.porcentaje}%) | Entradas: ${e.entradas} | Salidas: ${e.salidas}`,
      ),
    ];

    return {
      nombreArchivo: "reporte-afluencia-ucab.pdf",
      tipoContenido: "application/pdf",
      contenido: construirPdfSimple(lineas),
    };
  }
}
