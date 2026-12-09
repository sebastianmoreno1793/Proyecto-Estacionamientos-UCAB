// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Prueba EstadoIncidenciaValidador
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { EstadoIncidenciaValidador } from "../../validadores/EstadoIncidenciaValidador.js";

describe("EstadoIncidenciaValidador (HU 9.2)", () => {
  test("acepta pendiente y atendida", () => {
    const validador = new EstadoIncidenciaValidador();
    for (const estado of ["pendiente", "atendida"]) {
      const r = validador.validar({ estado });
      assert.equal(r.valido, true);
      assert.equal(r.datos.estado, estado);
    }
  });

  test("rechaza estado vacío, en_proceso o fuera de la lista", () => {
    const validador = new EstadoIncidenciaValidador();
    assert.equal(validador.validar({ estado: "" }).valido, false);
    assert.equal(validador.validar({ estado: "en_proceso" }).valido, false);
    assert.equal(validador.validar({ estado: "resuelta" }).valido, false);
  });
});
