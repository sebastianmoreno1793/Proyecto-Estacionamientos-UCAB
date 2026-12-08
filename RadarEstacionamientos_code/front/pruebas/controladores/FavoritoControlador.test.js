// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Prueba FavoritoControlador al marcar, quitar y manejar errores
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { FavoritoControlador } from "../../controladores/FavoritoControlador.js";
import { ServicioDePrueba } from "./ayuda.js";

describe("FavoritoControlador (HU 2.2)", () => {
  test("alternar llama marcar si no es favorito y quitar si ya es favorito", async () => {
    const servicio = new ServicioDePrueba({
      marcar: { ok: true, datos: { favorito: { id: "f1", estacionamientoId: "e1" } } },
      quitar: { ok: true, datos: { favorito: { id: "f1", estacionamientoId: "e1" } } },
    });
    const ctl = new FavoritoControlador({ servicio });

    const r1 = await ctl.alternar("e1", false);
    assert.equal(r1.interfaz, "MensajeFavoritoGuardado");
    assert.equal(r1.esFavorito, true);

    const r2 = await ctl.alternar("e1", true);
    assert.equal(r2.interfaz, "MensajeFavoritoQuitado");
    assert.equal(r2.esFavorito, false);
  });

  test("devuelve MensajeDatosNoValidos si el back rechaza la operación", async () => {
    const servicio = new ServicioDePrueba({
      marcar: { ok: false, error: "Ese estacionamiento no existe." },
    });
    const r = await new FavoritoControlador({ servicio }).alternar("xx", false);
    assert.equal(r.interfaz, "MensajeDatosNoValidos");
    assert.equal(r.error, "Ese estacionamiento no existe.");
  });
});
