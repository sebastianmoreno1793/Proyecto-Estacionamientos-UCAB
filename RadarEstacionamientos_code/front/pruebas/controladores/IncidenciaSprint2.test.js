// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Prueba IncidenciaControlador.actualizarEstado
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Prueba IncidenciaControlador.listar
// @HU-9.4 Eliminar una incidencia · Sebastian — Prueba IncidenciaControlador.eliminar
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { IncidenciaControlador } from "../../controladores/IncidenciaControlador.js";
import { ServicioDePrueba } from "./ayuda.js";

describe("IncidenciaControlador · Sprint 2 (HU 9.2, 9.3 y 9.4)", () => {
  test("listar devuelve incidencias, tipos y estados cuando el back responde ok", async () => {
    const servicio = new ServicioDePrueba({
      listar: {
        ok: true,
        datos: {
          incidencias: [{ id: "i1", estado: "pendiente", nombreEstado: "Pendiente" }],
          tipos: [{ id: "conos_atravesados", nombre: "Conos atravesados" }],
          estados: [{ id: "pendiente", nombre: "Pendiente" }],
        },
      },
    });
    const r = await new IncidenciaControlador({ servicio }).listar({ estado: "pendiente" });
    assert.equal(r.error, null);
    assert.equal(r.incidencias.length, 1);
    assert.equal(r.estados.length, 1);
  });

  test("actualizarEstado valida en el front y devuelve MensajeHecho cuando el back acepta", async () => {
    const servicio = new ServicioDePrueba({
      actualizarEstado: { ok: true, datos: { incidencia: { id: "i1", estado: "atendida" } } },
    });
    const ctl = new IncidenciaControlador({ servicio });

    const invalido = await ctl.actualizarEstado("i1", { estado: "otro" });
    assert.equal(invalido.interfaz, "MensajeDatosNoValidos");

    const ok = await ctl.actualizarEstado("i1", { estado: "atendida" });
    assert.equal(ok.interfaz, "MensajeHecho");
    assert.equal(ok.incidencia.estado, "atendida");
  });

  test("eliminar devuelve MensajeHecho o MensajeDatosNoValidos si falla", async () => {
    const okCtl = new IncidenciaControlador({
      servicio: new ServicioDePrueba({
        eliminar: { ok: true, datos: { incidencia: { id: "i1" } } },
      }),
    });
    const rOk = await okCtl.eliminar("i1");
    assert.equal(rOk.interfaz, "MensajeHecho");

    const errCtl = new IncidenciaControlador({
      servicio: new ServicioDePrueba({
        eliminar: { ok: false, error: "Esa incidencia no existe." },
      }),
    });
    const rErr = await errCtl.eliminar("xx");
    assert.equal(rErr.interfaz, "MensajeDatosNoValidos");
    assert.equal(rErr.error, "Esa incidencia no existe.");
  });
});
