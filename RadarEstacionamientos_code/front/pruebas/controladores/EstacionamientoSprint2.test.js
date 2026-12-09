// @HU-5.2 Ver los colores en vivo · German — Prueba que los cambios del canal en vivo se apliquen a la lista y se detecte el cambio de color
// @HU-5.3 Ver el detalle de cada estacionamiento · German — Prueba el control del detalle
// @HU-5.5 Crear y eliminar un estacionamiento · German — Prueba el control de crear y eliminar
// @HU-6.2 Ver cuánto se camina hasta el edificio · German — Prueba el texto de la caminata
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Prueba el filtro y la sugerencia con necesidad
// Se corren con: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { EstacionamientoControlador } from "../../controladores/EstacionamientoControlador.js";
import { SugerenciaControlador } from "../../controladores/SugerenciaControlador.js";
import { ProyeccionMaqueta } from "../../vistas/mapa/ProyeccionMaqueta.js";
import { Formato } from "../../vistas/comunes/Formato.js";
import { ServicioDePrueba, formulario } from "./ayuda.js";

const hay = { nivel: "hay" };
const noHay = { nivel: "no-hay" };
const lista = [
  { id: "a", libres: 1, semaforo: hay, motos: 0, movilidadReducida: 2, poligono: [[1, 1]] },
  { id: "b", libres: 5, semaforo: hay, motos: 3, movilidadReducida: 0, poligono: [[2, 2]] },
];

describe("Canal en vivo (HU 5.2)", () => {
  test("un AVISO cambia solo ese estacionamiento y se nota que cambió de color", () => {
    const nueva = EstacionamientoControlador.aplicarCambio(lista, { clase: "AVISO", estacionamiento: { id: "a", libres: 0, semaforo: noHay } });
    assert.deepEqual(nueva[0], { ...lista[0], libres: 0, semaforo: noHay });
    assert.equal(nueva[1], lista[1]);
    assert.deepEqual(EstacionamientoControlador.cambiosDeColor(lista, nueva), ["a"]);
  });

  test("ESTACIONAMIENTO_NUEVO lo agrega y ESTACIONAMIENTO_ELIMINADO lo quita (HU 5.5)", () => {
    const con = EstacionamientoControlador.aplicarCambio(lista, { clase: "ESTACIONAMIENTO_NUEVO", estacionamiento: { id: "c", nombre: "Norte", libres: 30 } });
    assert.deepEqual(con.map((e) => e.id), ["a", "b", "c"]);
    const sin = EstacionamientoControlador.aplicarCambio(con, { clase: "ESTACIONAMIENTO_ELIMINADO", id: "a" });
    assert.deepEqual(sin.map((e) => e.id), ["b", "c"]);
  });

  test("REINICIO actualiza los datos sin perder la forma", () => {
    const r = EstacionamientoControlador.aplicarCambio(lista, { clase: "REINICIO", estacionamientos: [{ id: "a", libres: 9 }] });
    assert.deepEqual([r[0].libres, r[0].poligono], [9, [[1, 1]]]);
  });
});

describe("Filtro por tipo de puesto (HU 6.3)", () => {
  test("motos o movilidad dejan solo los que tienen; sin filtro, todos", () => {
    assert.deepEqual(EstacionamientoControlador.filtrarPorNecesidad(lista, "motos").map((e) => e.id), ["b"]);
    assert.deepEqual(EstacionamientoControlador.filtrarPorNecesidad(lista, "movilidad").map((e) => e.id), ["a"]);
    assert.equal(EstacionamientoControlador.filtrarPorNecesidad(lista, null).length, 2);
  });

  test("la sugerencia manda la necesidad al servicio; una desconocida no llama al back", async () => {
    const servicio = new ServicioDePrueba({ sugerir: { ok: true, datos: {} } });
    const c = new SugerenciaControlador({ servicio, edificioServicio: new ServicioDePrueba({}) });
    await c.sugerir("edif-aulas", "motos");
    assert.deepEqual(servicio.llamadas[0].argumentos, ["edif-aulas", "motos"]);
    assert.equal((await c.sugerir("edif-aulas", "bici")).interfaz, "MensajeDatosNoValidos");
    assert.equal(servicio.llamadas.length, 1);
  });
});

describe("Detalle, crear y eliminar (HU 5.3 y 5.5)", () => {
  test("detalle muestra MensajeDetalle, o MensajeError si no existe", async () => {
    const servicio = new ServicioDePrueba({ detalle: (id) => (id === "a" ? { ok: true, estacionamiento: { id } } : { ok: false, error: "Ese estacionamiento no existe." }) });
    const c = new EstacionamientoControlador({ servicio });
    assert.equal((await c.detalle("a")).interfaz, "MensajeDetalle");
    assert.equal((await c.detalle("x")).error, "Ese estacionamiento no existe.");
  });

  test("crear valida, manda números y muestra MensajeHecho", async () => {
    const servicio = new ServicioDePrueba({ crear: { ok: true, datos: { estacionamiento: { id: "est-norte", nombre: "Norte" } } } });
    const r = await new EstacionamientoControlador({ servicio }).crear(formulario({ nombre: "Norte", capacidad: "30", motos: "2" }));
    assert.deepEqual({ ...servicio.llamadas[0].argumentos[0] }, { nombre: "Norte", capacidad: 30, soloProfesores: false, motos: 2, movilidadReducida: 0, poligono: [] });
    assert.deepEqual([r.interfaz, r.mensaje], ["MensajeHecho", 'Se creó "Norte".']);
  });

  test("crear con datos malos no llama al back; un nombre repetido lo dice el back", async () => {
    const servicio = new ServicioDePrueba({ crear: { ok: false, estado: 409, error: "Ya hay un estacionamiento con ese nombre." } });
    const c = new EstacionamientoControlador({ servicio });
    assert.equal((await c.crear(formulario({ nombre: "", capacidad: "30" }))).interfaz, "MensajeDatosNoValidos");
    assert.equal(servicio.llamadas.length, 0);
    assert.equal((await c.crear(formulario({ nombre: "Playa", capacidad: "30" }))).error, "Ya hay un estacionamiento con ese nombre.");
  });

  test("eliminar muestra el motivo del back si no se puede", async () => {
    const servicio = new ServicioDePrueba({ eliminar: { ok: false, estado: 409, error: "Cierra Norte antes de eliminarlo." } });
    const r = await new EstacionamientoControlador({ servicio }).eliminar("est-norte");
    assert.deepEqual([r.interfaz, r.error], ["MensajeError", "Cierra Norte antes de eliminarlo."]);
  });

  test("cambiar también manda los puestos para motos y movilidad reducida (HU 6.3)", async () => {
    const servicio = new ServicioDePrueba({ cambiar: { ok: true, datos: {} } });
    await new EstacionamientoControlador({ servicio }).cambiar("a", formulario({ capacidad: "40", activo: "on", motos: "3", movilidadReducida: "1" }));
    assert.deepEqual({ ...servicio.llamadas[0].argumentos[1] }, { capacidad: 40, activo: true, motos: 3, movilidadReducida: 1 });
  });
});

describe("Mapa y caminata", () => {
  test("ProyeccionMaqueta ubica un polígono nuevo con la misma transformación que los conocidos (HU 5.5)", () => {
    // Una transformación afín inventada: x = 1000·(lon + 67) , y = -1000·(lat - 10.5)
    const aImagen = ([lat, lon]) => [1000 * (lon + 67), -1000 * (lat - 10.5)];
    const conocido = (poligono) => ({ poligono, puntos: poligono.map(aImagen) });
    const p = new ProyeccionMaqueta([
      conocido([[10.46, -66.98], [10.47, -66.98], [10.47, -66.97]]),
      conocido([[10.465, -66.975], [10.466, -66.976], [10.464, -66.974]]),
    ]);
    const nuevo = [[10.462, -66.977], [10.463, -66.977], [10.463, -66.976]];
    nuevo.forEach((q) => p.punto(q).forEach((v, i) => assert.ok(Math.abs(v - aImagen(q)[i]) < 0.2)));
  });

  test("Formato.caminando escribe minutos y metros (HU 6.2)", () => {
    assert.equal(Formato.caminando({ metros: 290, minutos: 4 }), "≈ 4 min caminando (290 m)");
    assert.equal(Formato.caminando(undefined), "");
  });
});
