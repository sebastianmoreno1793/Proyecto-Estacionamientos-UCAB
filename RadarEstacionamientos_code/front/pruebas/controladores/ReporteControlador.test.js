// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — Prueba ReporteControlador.consultar
// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — Prueba ReporteControlador.urlDescarga
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { ReporteControlador } from "../../controladores/ReporteControlador.js";
import { ServicioDePrueba } from "./ayuda.js";

describe("ReporteControlador (HU 10.2 y HU 10.3)", () => {
  test("consultar devuelve MensajeReporte con datos o MensajeError si falla", async () => {
    const ctlOk = new ReporteControlador({
      servicio: new ServicioDePrueba({ consultar: { ok: true, datos: { resumen: { porcentajeActual: 40 } } } }),
    });
    const rOk = await ctlOk.consultar({ estacionamientoId: "est-playa", dia: "Lunes" });
    assert.equal(rOk.interfaz, "MensajeReporte");
    assert.equal(rOk.reporte.resumen.porcentajeActual, 40);

    const ctlErr = new ReporteControlador({
      servicio: new ServicioDePrueba({ consultar: { ok: false, error: "Sin permiso" } }),
    });
    const rErr = await ctlErr.consultar();
    assert.equal(rErr.interfaz, "MensajeError");
  });

  test("urlDescarga valida csv/pdf y arma la ruta de exportación", () => {
    const ctl = new ReporteControlador();
    const bad = ctl.urlDescarga("xls");
    assert.equal(bad.interfaz, "MensajeDatosNoValidos");

    const ok = ctl.urlDescarga("PDF", { estacionamientoId: "est-labs", dia: "Martes" });
    assert.equal(ok.interfaz, "UrlDescarga");
    assert.ok(ok.url.includes("formato=pdf"));
    assert.ok(ok.url.includes("estacionamientoId=est-labs"));
  });
});
