// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Prueba validación de NRC (5 dígitos) y ubicación opcional
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Prueba validación de edificio elegido y aula
// Pruebas de NrcValidador y UbicacionNrcValidador. Se corren con: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { NrcValidador } from "../../validadores/NrcValidador.js";
import { UbicacionNrcValidador } from "../../validadores/UbicacionNrcValidador.js";

const valNrc = new NrcValidador();
const valUbicacion = new UbicacionNrcValidador();

test("NrcValidador: acepta NRC de 5 dígitos con o sin ubicación completa", () => {
  assert.deepEqual(valNrc.validar({ nrc: " 10421 " }).datos, { nrc: "10421", edificioId: "", aula: "" });
  assert.deepEqual(
    valNrc.validar({ nrc: "10421", edificioId: "edif-aulas", aula: " A-204 " }).datos,
    { nrc: "10421", edificioId: "edif-aulas", aula: "A-204" },
  );
});

test("NrcValidador: rechaza códigos que no sean 5 dígitos o ubicación a medias", () => {
  assert.ok(valNrc.validar({ nrc: "1042" }).errores.nrc);
  assert.ok(valNrc.validar({ nrc: "ABC12" }).errores.nrc);
  assert.ok(valNrc.validar({ nrc: "10421", edificioId: "edif-aulas", aula: "" }).errores.aula);
  assert.ok(valNrc.validar({ nrc: "10421", edificioId: "", aula: "A-204" }).errores.edificioId);
});

test("UbicacionNrcValidador: exige edificio de la lista y aula válida de máximo 20 caracteres", () => {
  assert.deepEqual(valUbicacion.validar({ edificioId: "edif-aulas", aula: " C-102 " }).datos, {
    edificioId: "edif-aulas",
    aula: "C-102",
  });
  assert.ok(valUbicacion.validar({ edificioId: "", aula: "C-102" }).errores.edificioId);
  assert.ok(valUbicacion.validar({ edificioId: "edif-aulas", aula: "  " }).errores.aula);
  assert.ok(valUbicacion.validar({ edificioId: "edif-aulas", aula: "x".repeat(21) }).errores.aula);
});
