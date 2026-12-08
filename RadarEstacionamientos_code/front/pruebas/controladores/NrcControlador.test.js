// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Prueba NrcControlador al registrar y buscar catálogo
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Prueba NrcControlador al asignar edificio+aula y quitar
// @HU-2.5 Cargar el catálogo de NRC · Samuel — Prueba NrcControlador.cargarCatalogo
// Pruebas de NrcControlador (front). Se corren con: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { NrcControlador } from "../../controladores/NrcControlador.js";
import { ServicioDePrueba, formulario } from "./ayuda.js";

describe("NrcControlador (HU 2.3 y HU 2.4)", () => {
  test("HU 2.3: registra NRC válido y muestra MensajeNrcRegistrado", async () => {
    const servicio = new ServicioDePrueba({
      registrar: { ok: true, datos: { nrc: { nrc: "10421", materia: "Ingeniería de Software" } } },
    });
    const r = await new NrcControlador({ servicio }).registrar(formulario({ nrc: " 10421 " }));
    assert.equal(servicio.llamadas[0].argumentos[0].nrc, "10421");
    assert.equal(r.interfaz, "MensajeNrcRegistrado");
    assert.ok(r.mensaje.includes("Ingeniería de Software"));
  });

  test("HU 2.3: con NRC inválido no llama al back y conserva lo escrito", async () => {
    const servicio = new ServicioDePrueba({});
    const r = await new NrcControlador({ servicio }).registrar({ nrc: "123", aula: "A-204" });
    assert.equal(r.interfaz, "MensajeDatosNoValidos");
    assert.equal(r.valores.aula, "A-204");
    assert.equal(servicio.llamadas.length, 0);
  });

  test("HU 2.4: asignarUbicacion valida edificio y aula y llama al back", async () => {
    const servicio = new ServicioDePrueba({
      asignarUbicacion: {
        ok: true,
        datos: { nrc: { nrc: "10421", edificioId: "edif-aulas", edificioNombre: "Edificio de Aulas", aula: "A-204" } },
      },
    });
    const ctl = new NrcControlador({ servicio });
    const rFail = await ctl.asignarUbicacion("10421", formulario({ edificioId: "", aula: "A-204" }));
    assert.equal(rFail.interfaz, "MensajeDatosNoValidos");
    assert.equal(servicio.llamadas.length, 0);

    const rOk = await ctl.asignarUbicacion("10421", formulario({ edificioId: "edif-aulas", aula: " A-204 " }));
    assert.equal(rOk.interfaz, "MensajeHecho");
    assert.deepEqual(
      [servicio.llamadas[0].argumentos[0], { ...servicio.llamadas[0].argumentos[1] }],
      ["10421", { edificioId: "edif-aulas", aula: "A-204" }],
    );
  });

  test("HU 2.5: cargarCatalogo valida CSV/JSON en el front y envía el catálogo parseado", async () => {
    const servicio = new ServicioDePrueba({
      cargarCatalogo: { ok: true, datos: { total: 1, catalogo: [{ nrc: "10421", materia: "Cálculo II" }] } },
    });
    const ctl = new NrcControlador({ servicio });

    const rFail = await ctl.cargarCatalogo("invalido");
    assert.equal(rFail.interfaz, "MensajeDatosNoValidos");
    assert.equal(servicio.llamadas.length, 0);

    const rOk = await ctl.cargarCatalogo("10421,Cálculo II,Lunes,08:00,10:00");
    assert.equal(rOk.interfaz, "MensajeHecho");
    assert.equal(servicio.llamadas[0].argumentos[0][0].nrc, "10421");
  });
});
