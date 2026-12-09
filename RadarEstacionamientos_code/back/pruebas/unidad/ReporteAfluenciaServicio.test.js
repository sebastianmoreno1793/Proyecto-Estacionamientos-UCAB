// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — Prueba agregación por hora/día y filtros
// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — Prueba generación CSV (UTF-8 BOM) y PDF 1.4 binario
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { AlmacenEnMemoria } from "../../datos/basedatos/AlmacenEnMemoria.js";
import { Fabrica } from "../../Fabrica.js";
import { Movimiento } from "../../logica/modelos/Movimiento.js";

let fabrica;

beforeEach(() => {
  AlmacenEnMemoria.reiniciarTodo();
  fabrica = new Fabrica();
});

describe("ReporteAfluenciaServicio (HU 10.2 y HU 10.3)", () => {
  test("HU 10.2: agrega ocupación por hora y día con movimientos reales y soporta filtros", async () => {
    const movRepo = fabrica.servicios.reporteAfluenciaServicio;
    // Registra movimientos vía AforoServicio o repositorio para verificar agrupación
    const ahoraLunes10 = new Date("2026-12-07T14:15:00.000Z"); // 10:15 America/Caracas (Lunes)
    const ahoraMartes14 = new Date("2026-12-08T18:30:00.000Z"); // 14:30 America/Caracas (Martes)
    const aforo = fabrica.servicios.aforoServicio;
    await aforo.registrar({ idAviso: "rep-1", estacionamientoId: "est-playa", tipo: Movimiento.ENTRADA }, ahoraLunes10);
    await aforo.registrar({ idAviso: "rep-2", estacionamientoId: "est-playa", tipo: Movimiento.ENTRADA }, ahoraLunes10);
    await aforo.registrar({ idAviso: "rep-3", estacionamientoId: "est-labs", tipo: Movimiento.ENTRADA }, ahoraMartes14);

    const completo = await movRepo.consultar();
    assert.equal(completo.porHora.length, 14);
    assert.equal(completo.porDia.length, 6);
    assert.equal(completo.resumen.movimientosRegistrados, 3);
    assert.equal(completo.resumen.horaPico, "10:00");
    assert.equal(completo.resumen.diaPico, "Lunes");

    const filtrado = await movRepo.consultar({ estacionamientoId: "est-playa", dia: "Lunes" });
    assert.equal(filtrado.porEstacionamiento.length, 1);
    assert.equal(filtrado.porDia.length, 1);
    assert.equal(filtrado.porDia[0].dia, "Lunes");
    assert.equal(filtrado.resumen.entradas, 2);
  });

  test("HU 10.2: rechaza estacionamiento o día inválidos", async () => {
    const svc = fabrica.servicios.reporteAfluenciaServicio;
    await assert.rejects(svc.consultar({ estacionamientoId: "inexistente" }), { motivo: "no_existe" });
    await assert.rejects(svc.consultar({ dia: "Domingo" }), { motivo: "filtro_invalido" });
  });

  test("HU 10.3: genera CSV válido y PDF 1.4 binario válido", async () => {
    const svc = fabrica.servicios.reporteAfluenciaServicio;
    const csv = await svc.exportarCsv({ estacionamientoId: "est-playa" });
    assert.ok(csv.tipoContenido.includes("text/csv"));
    assert.ok(csv.contenido.startsWith("\uFEFFReporte de Afluencia UCAB"));
    assert.ok(csv.contenido.includes("Hora,Entradas,Salidas,Movimientos,Ocupacion (%)"));

    const pdf = await svc.exportarPdf({ estacionamientoId: "est-playa" });
    assert.equal(pdf.tipoContenido, "application/pdf");
    assert.ok(Buffer.isBuffer(pdf.contenido));
    const textoPdf = pdf.contenido.toString("latin1");
    assert.ok(textoPdf.startsWith("%PDF-1.4"));
    assert.ok(textoPdf.includes("%%EOF"));
    assert.ok(textoPdf.includes("RADAR DE ESTACIONAMIENTOS UCAB"));
  });
});
