// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — Prueba GET /api/reportes/afluencia
// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — Prueba GET /api/reportes/afluencia/exportar?formato=csv|pdf
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Ayuda } from "./ayuda.js";

let ayuda;
beforeEach(() => {
  ayuda = new Ayuda();
});

describe("GET /api/reportes/afluencia y exportar (HU 10.2 y HU 10.3)", () => {
  test("restringe el acceso al rol administrador (401 sin sesión, 403 estudiante)", async () => {
    const ctl = ayuda.fabrica.reporteControlador;
    assert.equal((await ctl.afluencia(ayuda.peticion("/api/reportes/afluencia"))).status, 401);
    assert.equal((await ctl.exportar(ayuda.peticion("/api/reportes/afluencia/exportar?formato=csv"))).status, 401);

    const est = await ayuda.cookieDe("estudiante.prueba@est.ucab.edu.ve", "123456789");
    assert.equal((await ctl.afluencia(ayuda.peticion("/api/reportes/afluencia", "GET", undefined, est))).status, 403);
    assert.equal((await ctl.exportar(ayuda.peticion("/api/reportes/afluencia/exportar?formato=pdf", "GET", undefined, est))).status, 403);
  });

  test("administrador consulta JSON de gráficos (200) y descarga CSV y PDF válidos", async () => {
    const admin = await ayuda.cookieDe("admin.prueba@ucab.edu.ve", "123456789");
    const ctl = ayuda.fabrica.reporteControlador;

    const rJson = await ctl.afluencia(ayuda.peticion("/api/reportes/afluencia", "GET", undefined, admin));
    assert.equal(rJson.status, 200);
    const body = await rJson.json();
    assert.equal(body.porHora.length, 14);
    assert.equal(body.porDia.length, 6);
    assert.ok(body.porEstacionamiento.length >= 1);

    const rBad = await ctl.exportar(ayuda.peticion("/api/reportes/afluencia/exportar?formato=xlsx", "GET", undefined, admin));
    assert.equal(rBad.status, 400);

    const rCsv = await ctl.exportar(ayuda.peticion("/api/reportes/afluencia/exportar?formato=csv&dia=Lunes", "GET", undefined, admin));
    assert.equal(rCsv.status, 200);
    assert.ok(rCsv.headers.get("content-type").includes("text/csv"));
    assert.ok(rCsv.headers.get("content-disposition").includes("reporte-afluencia-ucab.csv"));
    assert.ok((await rCsv.text()).includes("Filtro dia,Lunes"));

    const rPdf = await ctl.exportar(ayuda.peticion("/api/reportes/afluencia/exportar?formato=pdf", "GET", undefined, admin));
    assert.equal(rPdf.status, 200);
    assert.equal(rPdf.headers.get("content-type"), "application/pdf");
    const bytes = Buffer.from(await rPdf.arrayBuffer());
    assert.ok(bytes.toString("latin1").startsWith("%PDF-1.4"));
  });
});
