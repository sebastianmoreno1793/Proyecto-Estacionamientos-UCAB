// @HU-2.5 Cargar el catálogo de NRC · Samuel — Prueba validación JSON y CSV del catálogo administrativo
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { CatalogoNrcValidador } from "../../validadores/CatalogoNrcValidador.js";

describe("CatalogoNrcValidador (HU 2.5)", () => {
  test("analiza CSV agrupando bloques por NRC y tolerando cabecera y tildes", () => {
    const csv = [
      "NRC,Materia,Día,Inicio,Fin",
      "10421,Cálculo II,Lunes,08:00,10:00",
      "10421,Cálculo II,Miércoles,08:00,10:00",
      "10500,Física I,Viernes,14:00,16:00",
    ].join("\n");

    const r = new CatalogoNrcValidador().validar({ texto: csv });
    assert.equal(r.valido, true);
    assert.equal(r.datos.catalogo.length, 2);
    assert.equal(r.datos.catalogo[0].bloques.length, 2);
    assert.equal(r.datos.catalogo[1].nrc, "10500");
  });

  test("analiza lista JSON válida", () => {
    const json = JSON.stringify([
      { nrc: "20101", materia: "Algoritmos", bloques: [{ dia: "Martes", inicio: "09:00", fin: "11:00" }] },
    ]);
    const r = new CatalogoNrcValidador().validar({ texto: json });
    assert.equal(r.valido, true);
    assert.equal(r.datos.catalogo[0].escuela, "Ingeniería");
  });

  test("rechaza vacío, JSON inválido, NRC mal formado y horario invertido", () => {
    assert.equal(new CatalogoNrcValidador().validar({ texto: "   " }).valido, false);
    assert.equal(new CatalogoNrcValidador().validar({ texto: "[{mal json" }).valido, false);
    assert.equal(
      new CatalogoNrcValidador().validar({ texto: "123,Cálculo,Lunes,08:00,10:00" }).valido,
      false,
    );
    assert.equal(
      new CatalogoNrcValidador().validar({ texto: "10421,Cálculo,Lunes,10:00,08:00" }).valido,
      false,
    );
  });
});
