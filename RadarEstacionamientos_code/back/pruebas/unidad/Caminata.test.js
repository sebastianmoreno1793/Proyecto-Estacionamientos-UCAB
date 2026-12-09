// @HU-6.2 Ver cuánto se camina hasta el edificio · German — Prueba los metros y minutos caminando
// Pruebas de unidad del modelo Caminata. Se corren con: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { Caminata } from "../../logica/modelos/Caminata.js";

test("se camina un 30 % más que la línea recta, redondeado a la decena", () => {
  assert.equal(Caminata.desdeLineaRecta(100).metros, 130);
  assert.equal(Caminata.desdeLineaRecta(233).metros, 300);
});

test("los minutos se redondean hacia arriba a 75 m por minuto, y nunca son menos de 1", () => {
  assert.equal(Caminata.desdeLineaRecta(0).minutos, 1);
  assert.equal(Caminata.desdeLineaRecta(100).minutos, 2); // 130 m
  assert.equal(Caminata.desdeLineaRecta(400).minutos, 7); // 520 m
});

test("aJSON trae metros y minutos", () => {
  assert.deepEqual(Caminata.desdeLineaRecta(100).aJSON(), { metros: 130, minutos: 2 });
});
