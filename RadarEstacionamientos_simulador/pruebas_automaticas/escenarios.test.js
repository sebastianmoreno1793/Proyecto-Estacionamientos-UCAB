// @HU-3.3 Probar escenarios: hora pico, lleno y vaciado · Aaron — Prueba qué avisos manda cada escenario y cómo se verifica el resultado
// Escenarios de prueba del simulador: deciden qué avisos mandar a la app base.
// Se corre con: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { Aleatorio } from "../mapa_3d/Aleatorio.js";
import { GeneradorDeEscenarios } from "../escenarios_prueba/GeneradorDeEscenarios.js";
import { VerificadorDeEscenarios as V } from "../escenarios_prueba/VerificadorDeEscenarios.js";

const conSemilla = (semilla) => new GeneradorDeEscenarios(new Aleatorio(semilla));

const CAMPUS = [
  { id: "a", activo: true, capacidad: 10, ocupados: 8 }, // 2 libres
  { id: "b", activo: true, capacidad: 5, ocupados: 0 }, // 5 libres
  { id: "c", activo: false, capacidad: 50, ocupados: 10 }, // cerrado: no cuenta
];

test("la placa de prueba tiene el formato venezolano AB123CD", () => {
  const escenarios = conSemilla(1);
  for (let i = 0; i < 20; i++) assert.match(escenarios.placaAleatoria(), /^[A-Z]{2}\d{3}[A-Z]{2}$/);
});

test("la hora pico nunca manda más llegadas que puestos libres, ni a un estacionamiento cerrado", () => {
  const ids = conSemilla(7).repartirLlegadas(CAMPUS, 100);
  assert.equal(ids.length, 7);
  assert.equal(ids.filter((id) => id === "a").length, 2);
  assert.equal(ids.filter((id) => id === "b").length, 5);
  assert.ok(!ids.includes("c"));
});

test("el fin de clases nunca saca más carros de los que hay", () => {
  const ids = conSemilla(7).repartirSalidas(CAMPUS, 100);
  assert.equal(ids.length, 8);
  assert.ok(ids.every((id) => id === "a"));
});

test("llenar manda una entrada por puesto libre y vaciar una salida por carro, intercalando estacionamientos", () => {
  const llenar = GeneradorDeEscenarios.avisosParaLlenar(CAMPUS);
  assert.equal(llenar.length, 7);
  assert.ok(llenar.every((a) => a.tipo === "ENTRADA"));
  assert.deepEqual(llenar.slice(0, 2).map((a) => a.estacionamientoId), ["a", "b"]);
  const vaciar = GeneradorDeEscenarios.avisosParaVaciar(CAMPUS);
  assert.equal(vaciar.length, 8);
  assert.ok(vaciar.every((a) => a.tipo === "SALIDA" && a.estacionamientoId === "a"));
});

test("las incidencias al azar solo caen en estacionamientos abiertos", () => {
  const tipos = [{ id: "conos_atravesados" }];
  const escenarios = conSemilla(3);
  for (let i = 0; i < 20; i++) {
    const incidencia = escenarios.incidenciaAleatoria(CAMPUS, tipos);
    assert.notEqual(incidencia.estacionamientoId, "c");
  }
  assert.equal(escenarios.incidenciaAleatoria([{ id: "x", activo: false }], tipos), null);
});

// ---------- HU 3.3 · Verificar cómo quedó el campus después de cada escenario ----------

const est = (id, capacidad, ocupados, activo = true) => ({ id, etiqueta: id.toUpperCase(), activo, capacidad, ocupados, libres: Math.max(0, capacidad - ocupados) });

test("HU 3.3 · llenar: pasa si todos los abiertos quedan sin puestos; falla y dice cuál quedó con libres", () => {
  const antes = [est("a", 10, 2), est("b", 5, 0), est("c", 50, 0, false)];
  assert.equal(V.verificar(V.LLENAR, antes, [est("a", 10, 10), est("b", 5, 5), est("c", 50, 0, false)], { cantidad: 13 }).ok, true);
  const mal = V.verificar(V.LLENAR, antes, [est("a", 10, 10), est("b", 5, 3), est("c", 50, 0, false)], { cantidad: 13 });
  assert.equal(mal.ok, false);
  assert.match(mal.fallas[0], /^B quedó con 2 libres/);
});

test("HU 3.3 · vaciar: pasa si no queda ningún carro en los abiertos", () => {
  const antes = [est("a", 10, 8)];
  assert.equal(V.verificar(V.VACIAR, antes, [est("a", 10, 0)], { cantidad: 8 }).ok, true);
  assert.equal(V.verificar(V.VACIAR, antes, [est("a", 10, 1)], { cantidad: 8 }).ok, false);
});

test("HU 3.3 · hora pico: los libres no pueden subir ni bajar más que las llegadas", () => {
  const antes = [est("a", 10, 0)];
  const r = V.verificar(V.HORA_PICO, antes, [est("a", 10, 6)], { cantidad: 6 });
  assert.equal(r.ok, true);
  assert.match(r.texto, /10 → 4 \(-6\)/);
  assert.equal(V.verificar(V.HORA_PICO, antes, [est("a", 10, 7)], { cantidad: 6 }).ok, false);
  assert.equal(V.verificar(V.HORA_PICO, [est("a", 10, 5)], [est("a", 10, 3)], { cantidad: 6 }).ok, false);
});

test("HU 3.3 · fin de clases: los libres no pueden bajar ni subir más que las salidas", () => {
  const antes = [est("a", 10, 8)];
  assert.equal(V.verificar(V.FIN_DE_CLASES, antes, [est("a", 10, 3)], { cantidad: 5 }).ok, true);
  assert.equal(V.verificar(V.FIN_DE_CLASES, antes, [est("a", 10, 2)], { cantidad: 5 }).ok, false);
});

test("HU 3.3 · siempre: nunca menos de 0 libres ni más que la capacidad, aunque el administrador haya bajado la capacidad", () => {
  const raro = { id: "a", activo: true, capacidad: 10, ocupados: 2, libres: 12 };
  assert.equal(V.verificar(V.HORA_PICO, [est("a", 10, 2)], [raro], { cantidad: 1 }).ok, false);
  // Capacidad bajada a 5 con 8 carros dentro: 0 libres es correcto.
  assert.equal(V.verificar(V.VACIAR, [est("a", 5, 8)], [est("a", 5, 0)], { cantidad: 8 }).ok, true);
  assert.equal(V.verificar(V.HORA_PICO, [est("a", 5, 8)], [{ ...est("a", 5, 8), libres: 0 }], { cantidad: 0 }).ok, true);
});
