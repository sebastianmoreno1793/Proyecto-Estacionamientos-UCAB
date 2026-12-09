// @HU-4.3 Actualizar el mapa al instante · Aaron — Prueba que el canal en vivo se pone al día al volver a la pestaña
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Prueba cómo se muestran y se cuentan los «sin datos»
// Pruebas del front (sin navegador): EstacionamientoControlador, ColoresSemaforo, Formato y
// EventosEnVivoServicio con un EventSource y un document de mentira. Se corren con: npm test
import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { EstacionamientoControlador } from "../../controladores/EstacionamientoControlador.js";
import { EventosEnVivoServicio } from "../../servicios/EventosEnVivoServicio.js";
import { ColoresSemaforo } from "../../vistas/comunes/ColoresSemaforo.js";
import { Formato } from "../../vistas/comunes/Formato.js";

const SIN_AVISO = { motivo: "sin_aviso", ultimoAviso: "2026-12-09T11:05:00.000Z", minutosSinAviso: 42 };
const est = (id, libres, { activo = true, sinDatos = null } = {}) => ({
  id,
  libres,
  activo,
  sinDatos,
  semaforo: { nivel: !activo ? "cerrado" : libres > 0 ? "hay" : "no-hay" },
});

describe("HU 4.4 · Ver qué estacionamientos no tienen datos (front)", () => {
  test("un abierto «sin datos» no se pinta verde ni rojo, aunque su último dato diga que hay puesto", () => {
    assert.equal(ColoresSemaforo.de(est("a", 10, { sinDatos: SIN_AVISO })).nivel, "sin-datos");
    assert.equal(ColoresSemaforo.de(est("a", 10)).nivel, "hay");
  });

  test("un cerrado sigue diciendo «Cerrado» aunque traiga sinDatos", () => {
    assert.equal(ColoresSemaforo.de(est("a", 0, { activo: false, sinDatos: SIN_AVISO })).nivel, "cerrado");
  });

  test("la leyenda del mapa explica «Sin datos»", () => {
    assert.ok(ColoresSemaforo.LEYENDA.some((n) => n.texto === "Sin datos"));
  });

  test("el total del campus solo suma los abiertos con datos, y cuenta aparte los «sin datos»", () => {
    const r = EstacionamientoControlador.resumen([est("a", 10), est("b", 0), est("c", 30, { sinDatos: SIN_AVISO }), est("d", 50, { activo: false })]);
    assert.deepEqual(r, { total: 10, conDatos: 2, conPuesto: 1, sinDatos: 1 });
  });

  test("la lista pone primero los que tienen datos, después los «sin datos» y al final los cerrados", () => {
    const orden = EstacionamientoControlador.ordenarPorLibres([
      est("cerrado", 99, { activo: false }),
      est("viejo", 80, { sinDatos: SIN_AVISO }),
      est("pocos", 2),
      est("muchos", 20),
    ]).map((e) => e.id);
    assert.deepEqual(orden, ["muchos", "pocos", "viejo", "cerrado"]);
  });

  test("dice en palabras por qué no hay datos", () => {
    assert.equal(Formato.sinDatos(SIN_AVISO), "Sin avisos del sensor hace 42 min");
    assert.equal(Formato.sinDatos({ ...SIN_AVISO, minutosSinAviso: 125 }), "Sin avisos del sensor hace 2 h 5 min");
    assert.equal(Formato.sinDatos({ motivo: "sensor_con_falla", ultimoAviso: null, minutosSinAviso: 0 }), "El sensor está mandando avisos imposibles");
    assert.equal(Formato.sinDatos({ motivo: "sin_aviso", ultimoAviso: null, minutosSinAviso: 31 }), "El sensor no ha avisado desde que arrancó el sistema");
  });
});

// EventSource y document de mentira para probar el servicio sin navegador.
class CanalDePrueba {
  static CLOSED = 2;
  static abiertos = [];
  readyState = 1;
  constructor(url) {
    this.url = url;
    CanalDePrueba.abiertos.push(this);
  }
  close() {
    this.readyState = CanalDePrueba.CLOSED;
  }
  recibir(mensaje) {
    this.onmessage({ data: JSON.stringify(mensaje) });
  }
}

class DocumentoDePrueba {
  visibilityState = "visible";
  oyentes = new Set();
  addEventListener(_tipo, f) {
    this.oyentes.add(f);
  }
  removeEventListener(_tipo, f) {
    this.oyentes.delete(f);
  }
  cambiarA(estado) {
    this.visibilityState = estado;
    for (const f of this.oyentes) f();
  }
}

describe("HU 4.3 · Actualizar el mapa al instante (front)", () => {
  afterEach(() => {
    delete globalThis.EventSource;
    delete globalThis.document;
    CanalDePrueba.abiertos = [];
  });

  const preparar = () => {
    globalThis.EventSource = CanalDePrueba;
    globalThis.document = new DocumentoDePrueba();
    return globalThis.document;
  };

  test("solo pasa los mensajes de las clases pedidas", () => {
    preparar();
    const recibidos = [];
    new EventosEnVivoServicio().escuchar(["AVISO"], (m) => recibidos.push(m.clase));
    const [canal] = CanalDePrueba.abiertos;
    canal.recibir({ clase: "AVISO" });
    canal.recibir({ clase: "LECTURA_GARITA" });
    assert.deepEqual(recibidos, ["AVISO"]);
  });

  test("al volver a la pestaña se pone al día; si el canal se cerró mientras tanto, abre otro", () => {
    const documento = preparar();
    let vueltas = 0;
    new EventosEnVivoServicio().escuchar(["AVISO"], () => {}, { alVolver: () => vueltas++ });
    documento.cambiarA("hidden");
    assert.equal(vueltas, 0, "escondida no hace nada");
    documento.cambiarA("visible");
    assert.equal(vueltas, 1);
    assert.equal(CanalDePrueba.abiertos.length, 1, "el canal seguía abierto: no se duplica");
    CanalDePrueba.abiertos[0].close();
    documento.cambiarA("visible");
    assert.equal(vueltas, 2);
    assert.equal(CanalDePrueba.abiertos.length, 2, "el canal se había cerrado: abre uno nuevo");
  });

  test("dejar de escuchar cierra el canal y ya no reacciona al volver a la pestaña", () => {
    const documento = preparar();
    let vueltas = 0;
    const dejar = new EventosEnVivoServicio().escuchar(["AVISO"], () => {}, { alVolver: () => vueltas++ });
    dejar();
    assert.equal(CanalDePrueba.abiertos[0].readyState, CanalDePrueba.CLOSED);
    documento.cambiarA("visible");
    assert.equal(vueltas, 0);
  });
});
