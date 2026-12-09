// @HU-5.2 Ver los colores en vivo · German — Prueba los criterios de aceptación de los colores en vivo
// @HU-5.3 Ver el detalle de cada estacionamiento · German — Prueba los criterios de aceptación del detalle
// @HU-5.5 Crear y eliminar un estacionamiento · German — Prueba los criterios de aceptación de crear y eliminar
// @HU-6.2 Ver cuánto se camina hasta el edificio · German — Prueba los criterios de aceptación de la distancia caminando
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Prueba los criterios de aceptación del filtro
// Pruebas de ACEPTACIÓN del Sprint 2 (épicas 5 y 6, German), del lado del back: cada `describe` es
// una HU y cada `test` nombra el criterio (CA) que demuestra, por la API como lo haría un actor real.
// Se corren con: npm test
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Ayuda, CLAVE_SENSOR } from "../integracion/ayuda.js";

let a;
let f;
beforeEach(() => {
  a = new Ayuda();
  f = a.fabrica;
});

const json = async (respuesta) => ({ estado: respuesta.status, ...(await respuesta.json()) });
const aviso = (estacionamientoId, tipo) => f.avisoControlador.recibir(a.peticion("/api/avisos", "POST", { estacionamientoId, tipo }, CLAVE_SENSOR));
const cambiar = async (id, cuerpo, encabezados) => json(await f.estacionamientoControlador.cambiar(a.peticion("/x", "PATCH", cuerpo, encabezados), a.conId(id)));
const crear = async (cuerpo, encabezados) => json(await f.estacionamientoControlador.crear(a.peticion("/api/estacionamientos", "POST", cuerpo, encabezados)));
const eliminar = async (id, encabezados) => json(await f.estacionamientoControlador.eliminar(a.peticion("/x", "DELETE", undefined, encabezados), a.conId(id)));
const detalle = async (id) => json(await f.estacionamientoControlador.detalle(a.peticion(`/api/estacionamientos/${id}`), a.conId(id)));
const sugerir = async (consulta) => json(await f.sugerenciaControlador.sugerir(a.peticion(`/api/sugerencia?${consulta}`)));
const lista = async () => (await json(await f.estacionamientoControlador.listar(a.peticion("/api/estacionamientos")))).estacionamientos;

// Escucha el canal en vivo mientras corre `accion` y devuelve los mensajes que salieron.
async function escuchar(accion) {
  const mensajes = [];
  const baja = f.servicios.eventos.suscribir((m) => mensajes.push(m));
  try {
    await accion();
  } finally {
    baja();
  }
  return mensajes;
}

describe("HU 5.2 · Ver los colores en vivo", () => {
  test("CA1: cuando entra el carro que llena el estacionamiento, el canal en vivo lo manda en rojo («No hay puesto»)", async () => {
    // Laboratorios empieza con 38 de 40.
    const mensajes = await escuchar(async () => {
      await aviso("est-labs", "ENTRADA");
      await aviso("est-labs", "ENTRADA");
    });
    const ultimo = mensajes.filter((m) => m.clase === "AVISO").at(-1);
    assert.equal(ultimo.estacionamiento.semaforo.nivel, "no-hay");
  });

  test("CA2: cuando sale un carro de uno lleno, vuelve a verde («Hay puesto») al instante", async () => {
    await aviso("est-labs", "ENTRADA");
    await aviso("est-labs", "ENTRADA");
    const mensajes = await escuchar(() => aviso("est-labs", "SALIDA"));
    assert.equal(mensajes.find((m) => m.clase === "AVISO").estacionamiento.semaforo.nivel, "hay");
  });

  test("CA3: cuando el administrador lo cierra, el canal en vivo lo manda en gris («Cerrado»)", async () => {
    const c = await a.cookieDe();
    const mensajes = await escuchar(() => cambiar("est-playa", { activo: false }, c));
    assert.equal(mensajes.find((m) => m.clase === "ESTACIONAMIENTO").estacionamiento.semaforo.nivel, "cerrado");
  });
});

describe("HU 5.3 · Ver el detalle de cada estacionamiento", () => {
  test("CA1: el detalle trae libres, ocupación, capacidad, si es solo de profesores y los puestos especiales", async () => {
    const r = await detalle("est-playa");
    assert.equal(r.estado, 200);
    for (const campo of ["libres", "porcentaje", "capacidad", "soloProfesores", "motos", "movilidadReducida", "semaforo"]) {
      assert.ok(campo in r.estacionamiento, `falta ${campo}`);
    }
  });

  test("CA2: trae la última entrada o salida y cuántas entradas y salidas hubo hoy", async () => {
    await aviso("est-sambilito", "ENTRADA");
    await aviso("est-sambilito", "SALIDA");
    const { estacionamiento: e } = await detalle("est-sambilito");
    assert.deepEqual([e.entradasHoy, e.salidasHoy, e.ultimoMovimiento.tipo], [1, 1, "SALIDA"]);
  });

  test("CA3: trae cuántas incidencias siguen pendientes, sin decir quién las reportó", async () => {
    const c = await a.cookieDe("estudiante.prueba@est.ucab.edu.ve");
    await f.incidenciaControlador.crear(a.peticion("/api/incidencias", "POST", { estacionamientoId: "est-playa", tipo: "conos_atravesados" }, c));
    const r = await detalle("est-playa");
    assert.equal(r.estacionamiento.incidenciasPendientes, 1);
    assert.ok(!JSON.stringify(r).includes("estudiante.prueba"));
  });

  test("CA4: de un estacionamiento que no existe responde 404", async () => {
    assert.equal((await detalle("nope")).estado, 404);
  });
});

describe("HU 5.5 · Crear y eliminar un estacionamiento", () => {
  const norte = { nombre: "Norte", capacidad: 30, motos: 4, movilidadReducida: 2, poligono: [[10.465, -66.976], [10.465, -66.9758], [10.4648, -66.9758]] };

  test("CA1: el administrador crea uno (201) y aparece en el mapa, vacío y abierto", async () => {
    const r = await crear(norte, await a.cookieDe());
    assert.equal(r.estado, 201);
    const e = (await lista()).find((x) => x.id === r.estacionamiento.id);
    assert.deepEqual([e.nombre, e.capacidad, e.libres, e.activo], ["Norte", 30, 30, true]);
  });

  test("CA2: con un nombre que ya existe responde 409 y no lo crea", async () => {
    const r = await crear({ ...norte, nombre: "playa" }, await a.cookieDe());
    assert.equal(r.estado, 409);
  });

  test("CA3: solo el administrador crea o elimina (403 para un estudiante)", async () => {
    const c = await a.cookieDe("estudiante.prueba@est.ucab.edu.ve");
    assert.equal((await crear(norte, c)).estado, 403);
    assert.equal((await eliminar("est-labs", c)).estado, 403);
  });

  test("CA4: uno abierto o con carros no se elimina (409); cerrado y vacío sí, y sale del mapa", async () => {
    const c = await a.cookieDe();
    const { estacionamiento } = await crear(norte, c);
    assert.equal((await eliminar(estacionamiento.id, c)).estado, 409);
    await cambiar(estacionamiento.id, { activo: false }, c);
    assert.equal((await eliminar(estacionamiento.id, c)).estado, 200);
    assert.ok(!(await lista()).some((e) => e.id === estacionamiento.id));
  });
});

describe("HU 6.2 · Ver cuánto se camina hasta el edificio", () => {
  test("CA1: la sugerencia dice cuántos metros y minutos se caminan hasta el edificio", async () => {
    const r = await sugerir("edificio=edif-aulas");
    assert.equal(r.estado, 200);
    const { distancia, caminando } = r.sugerido;
    assert.ok(caminando.metros >= distancia, "caminando no puede ser menos que la línea recta");
    assert.equal(caminando.minutos, Math.max(1, Math.ceil(caminando.metros / 75)));
  });

  test("CA2: las alternativas también traen la caminata", async () => {
    const r = await sugerir("edificio=edif-aulas");
    assert.ok(r.alternativas.every((x) => x.caminando.minutos >= 1));
  });
});

describe("HU 6.3 · Filtrar por puestos para motos o movilidad reducida", () => {
  test("CA1: con «necesito=motos» solo sugiere estacionamientos que tienen puestos para motos", async () => {
    const c = await a.cookieDe();
    await cambiar("est-cincuentenario", { motos: 8 }, c);
    const r = await sugerir("edificio=edif-aulas&necesito=motos");
    assert.equal(r.estado, 200);
    assert.ok(r.sugerido.motos > 0);
    assert.ok(r.alternativas.every((x) => x.motos > 0));
  });

  test("CA2: si ninguno tiene puestos para movilidad reducida, responde 409 y lo dice", async () => {
    const c = await a.cookieDe();
    const { estacionamientos } = await (await f.estacionamientoControlador.listar()).json();
    for (const e of estacionamientos) {
      if (e.movilidadReducida > 0) await cambiar(e.id, { movilidadReducida: 0 }, c);
    }
    const r = await sugerir("edificio=edif-aulas&necesito=movilidad");
    assert.equal(r.estado, 409);
    assert.match(r.error, /movilidad reducida/);
  });

  test("CA3: el administrador fija los puestos especiales; fuera de 0 a la capacidad responde 400", async () => {
    const c = await a.cookieDe();
    assert.equal((await cambiar("est-labs", { motos: 3, movilidadReducida: 1 }, c)).estacionamiento.motos, 3);
    assert.equal((await cambiar("est-labs", { motos: 999 }, c)).estado, 400);
  });

  test("CA4: una necesidad que no existe responde 400", async () => {
    assert.equal((await sugerir("edificio=edif-aulas&necesito=bicicletas")).estado, 400);
  });
});
