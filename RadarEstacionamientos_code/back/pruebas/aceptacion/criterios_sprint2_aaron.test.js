// @HU-3.3 Probar escenarios: hora pico, lleno y vaciado · Aaron — Prueba los escenarios por la API, como los mandaría el simulador
// @HU-4.3 Actualizar el mapa al instante · Aaron — Prueba el canal en vivo GET /api/eventos
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Prueba cuándo un estacionamiento queda «sin datos» y cuándo se recupera
// Pruebas de ACEPTACIÓN del Sprint 2 de Aaron, del lado del back: cada `describe` es una HU y cada
// `test` nombra el criterio (CA) que demuestra. Se corren con: npm test
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { AlmacenEnMemoria } from "../../datos/basedatos/AlmacenEnMemoria.js";
import { Fabrica } from "../../Fabrica.js";
import { AvisoDTO } from "../../logica/dto/AvisoDTO.js";
import { Ayuda, CLAVE_SENSOR } from "../integracion/ayuda.js";

const MIN = 60000;
const json = async (respuesta) => ({ estado: respuesta.status, ...(await respuesta.json()) });

// ---------------------------------------------------------------------------------------------
describe("HU 4.4 · Ver qué estacionamientos no tienen datos", () => {
  const ARRANQUE = new Date("2026-12-09T07:00:00-04:00");
  const despues = (minutos) => new Date(ARRANQUE.getTime() + minutos * MIN);
  let f;
  let emitidos;

  beforeEach(() => {
    AlmacenEnMemoria.reiniciarTodo();
    f = new Fabrica({ monitor: { tiempoLimiteMinutos: 30, ahora: ARRANQUE } });
    emitidos = [];
    f.servicios.eventos.suscribir((m) => emitidos.push(m));
  });

  const servicio = () => f.servicios.estacionamientoServicio;
  const aforo = () => f.servicios.aforoServicio;
  const uno = async (id, ahora) => (await servicio().listar(ahora)).find((e) => e.id === id);

  test("CA1: si un estacionamiento abierto pasa más del tiempo límite sin avisos, sale «sin datos» con hace cuánto", async () => {
    await aforo().registrar(new AvisoDTO({ estacionamientoId: "est-labs", tipo: "ENTRADA" }), despues(5));
    const labs = await uno("est-labs", despues(40)); // 35 min sin avisos
    assert.equal(labs.sinDatos.motivo, "sin_aviso");
    assert.equal(labs.sinDatos.minutosSinAviso, 35);
    assert.equal(labs.sinDatos.ultimoAviso, despues(5).toISOString());
    // Antes del límite el dato sigue siendo confiable.
    assert.equal((await uno("est-labs", despues(30))).sinDatos, null);
  });

  test("CA1: un sensor que nunca avisó cuenta desde que arrancó el servidor", async () => {
    const e = await uno("est-playa", despues(31));
    assert.equal(e.sinDatos.motivo, "sin_aviso");
    assert.equal(e.sinDatos.ultimoAviso, null);
  });

  test("CA2: un sensor marcado con falla (avisos imposibles seguidos) deja el estacionamiento «sin datos» al instante", async () => {
    // Se llena est-labs y se le mandan 3 entradas imposibles seguidas.
    const labs = await uno("est-labs", despues(1));
    for (let i = 0; i < labs.libres; i++) await aforo().registrar(new AvisoDTO({ estacionamientoId: "est-labs", tipo: "ENTRADA" }), despues(1));
    emitidos = [];
    for (let i = 0; i < 3; i++) {
      await assert.rejects(aforo().registrar(new AvisoDTO({ estacionamientoId: "est-labs", tipo: "ENTRADA" }), despues(2)));
    }
    assert.equal((await uno("est-labs", despues(2))).sinDatos.motivo, "sensor_con_falla");
    const enVivo = emitidos.find((m) => m.clase === "ESTACIONAMIENTO" && m.estacionamiento.id === "est-labs");
    assert.equal(enVivo.estacionamiento.sinDatos.motivo, "sensor_con_falla", "el mapa se entera sin esperar la revisión de cada minuto");
  });

  test("CA3: con el siguiente aviso bueno vuelve a tener datos, y el canal en vivo lo dice en ese mismo aviso", async () => {
    assert.ok((await uno("est-playa", despues(45))).sinDatos);
    emitidos = [];
    await aforo().registrar(new AvisoDTO({ estacionamientoId: "est-playa", tipo: "ENTRADA" }), despues(45));
    assert.equal((await uno("est-playa", despues(45))).sinDatos, null);
    const aviso = emitidos.find((m) => m.clase === "AVISO");
    assert.equal(aviso.estacionamiento.sinDatos, null);
  });

  test("CA4: un estacionamiento cerrado nunca sale «sin datos» (ya dice «Cerrado»)", async () => {
    await servicio().cambiar("est-playa", { activo: false });
    assert.equal((await uno("est-playa", despues(120))).sinDatos, null);
  });

  test("CA5: la revisión de cada minuto avisa por el canal en vivo solo los que cambiaron", async () => {
    const total = (await servicio().listar(despues(0))).length;
    // Todos quedan sin datos a los 31 min: se avisan todos una sola vez.
    assert.equal((await servicio().revisarDatosDeSensores(despues(31))).length, total);
    assert.equal((await servicio().revisarDatosDeSensores(despues(32))).length, 0, "no repite los que ya avisó");
    // Llega un aviso de uno: en la siguiente revisión solo ese cambia.
    await aforo().registrar(new AvisoDTO({ estacionamientoId: "est-labs", tipo: "ENTRADA" }), despues(33));
    const cambiaron = await servicio().revisarDatosDeSensores(despues(34));
    assert.deepEqual(cambiaron.map((e) => [e.id, e.sinDatos]), [["est-labs", null]]);
    assert.ok(emitidos.some((m) => m.clase === "ESTACIONAMIENTO" && m.estacionamiento.id === "est-labs" && m.estacionamiento.sinDatos === null));
  });

  test("CA6: «sin datos» no lleva datos personales: solo motivo, hora del último aviso y minutos", async () => {
    const e = await uno("est-playa", despues(31));
    assert.deepEqual(Object.keys(e.sinDatos).sort(), ["minutosSinAviso", "motivo", "ultimoAviso"]);
  });
});

// ---------------------------------------------------------------------------------------------
describe("HU 4.3 · Actualizar el mapa al instante", () => {
  let a;
  let f;
  beforeEach(() => {
    a = new Ayuda();
    f = a.fabrica;
  });

  // Abre GET /api/eventos y junta los mensajes que van llegando.
  const abrirCanal = async () => {
    const corte = new AbortController();
    const respuesta = f.eventoControlador.abrir(new Request("http://localhost/api/eventos", { signal: corte.signal }));
    const lector = respuesta.body.getReader();
    const decodificador = new TextDecoder();
    const mensajes = [];
    let resto = "";
    const leer = async () => {
      const { value } = await lector.read();
      resto += decodificador.decode(value);
      const bloques = resto.split("\n\n");
      resto = bloques.pop();
      for (const b of bloques) if (b.startsWith("data: ")) mensajes.push(JSON.parse(b.slice(6)));
    };
    const esperar = async (clase) => {
      for (let i = 0; i < 20 && !mensajes.some((m) => m.clase === clase); i++) await leer();
      return mensajes.find((m) => m.clase === clase);
    };
    return { respuesta, esperar, cerrar: () => corte.abort() };
  };

  test("CA1: el canal responde como Server-Sent Events, sin caché, y saluda con CONEXION", async () => {
    const canal = await abrirCanal();
    assert.equal(canal.respuesta.headers.get("content-type"), "text/event-stream");
    assert.match(canal.respuesta.headers.get("cache-control"), /no-cache/);
    assert.ok(await canal.esperar("CONEXION"));
    canal.cerrar();
  });

  test("CA2: cuando entra un carro, a quien mira el mapa le llega el estacionamiento con sus libres y su semáforo nuevos", async () => {
    const canal = await abrirCanal();
    await canal.esperar("CONEXION");
    const antes = (await json(await f.estacionamientoControlador.listar())).estacionamientos.find((e) => e.id === "est-labs");
    await f.avisoControlador.recibir(a.peticion("/api/avisos", "POST", { estacionamientoId: "est-labs", tipo: "ENTRADA" }, CLAVE_SENSOR));
    const mensaje = await canal.esperar("AVISO");
    assert.equal(mensaje.estacionamiento.id, "est-labs");
    assert.equal(mensaje.estacionamiento.libres, antes.libres - 1);
    assert.ok(["hay", "no-hay"].includes(mensaje.estacionamiento.semaforo.nivel));
    canal.cerrar();
  });

  test("CA3: cuando el administrador cierra un estacionamiento, llega al instante en gris («Cerrado»)", async () => {
    const canal = await abrirCanal();
    await canal.esperar("CONEXION");
    await f.servicios.estacionamientoServicio.cambiar("est-playa", { activo: false });
    const mensaje = await canal.esperar("ESTACIONAMIENTO");
    assert.equal(mensaje.estacionamiento.semaforo.nivel, "cerrado");
    canal.cerrar();
  });

  test("CA4: por el canal nunca viajan placas ni correos", async () => {
    const canal = await abrirCanal();
    await canal.esperar("CONEXION");
    await f.avisoControlador.recibir(a.peticion("/api/avisos", "POST", { estacionamientoId: "est-labs", tipo: "ENTRADA" }, CLAVE_SENSOR));
    const texto = JSON.stringify(await canal.esperar("AVISO"));
    assert.doesNotMatch(texto, /placa|correo|@/i);
    canal.cerrar();
  });

  test("CA5: al cerrar el mapa, el servidor deja de mandarle mensajes (no se acumulan suscriptores)", async () => {
    const suscriptores = () => globalThis.__radarSuscriptores.size;
    const antes = suscriptores();
    const canal = await abrirCanal();
    await canal.esperar("CONEXION");
    assert.equal(suscriptores(), antes + 1);
    canal.cerrar();
    assert.equal(suscriptores(), antes);
  });
});

// ---------------------------------------------------------------------------------------------
describe("HU 3.3 · Probar escenarios: hora pico, lleno y vaciado", () => {
  let a;
  let f;
  beforeEach(() => {
    a = new Ayuda();
    f = a.fabrica;
  });

  const lista = async () => (await json(await f.estacionamientoControlador.listar())).estacionamientos;
  const aviso = async (estacionamientoId, tipo) =>
    json(await f.avisoControlador.recibir(a.peticion("/api/avisos", "POST", { estacionamientoId, tipo }, CLAVE_SENSOR)));
  const libresTotales = (es) => es.filter((e) => e.activo).reduce((s, e) => s + e.libres, 0);

  test("CA1 (hora pico de las 10:00 a.m.): 24 llegadas repartidas bajan exactamente 24 puestos libres y ninguno queda bajo cero", async () => {
    const antes = await lista();
    const cupos = antes.filter((e) => e.activo && e.libres > 0);
    for (let i = 0; i < 24; i++) await aviso(cupos[i % cupos.length].id, "ENTRADA");
    const despues = await lista();
    assert.equal(libresTotales(despues), libresTotales(antes) - 24);
    assert.ok(despues.every((e) => e.libres >= 0 && e.libres <= e.capacidad));
  });

  test("CA2 (lleno): una entrada por cada puesto libre deja todo el campus en rojo, y una entrada más se rechaza sin romper el aforo", async () => {
    for (const e of await lista()) for (let i = 0; i < e.libres; i++) await aviso(e.id, "ENTRADA");
    const lleno = await lista();
    assert.ok(lleno.filter((e) => e.activo).every((e) => e.libres === 0 && e.semaforo.nivel === "no-hay"));
    const extra = await aviso(lleno[0].id, "ENTRADA");
    assert.equal(extra.estado, 409);
    assert.equal((await lista())[0].libres, 0);
  });

  test("CA3 (vaciado, fin de clases de las 2:00 p.m.): una salida por cada carro deja todo en verde con los libres igual a la capacidad", async () => {
    for (const e of await lista()) for (let i = 0; i < e.ocupados; i++) await aviso(e.id, "SALIDA");
    const vacio = await lista();
    assert.ok(vacio.filter((e) => e.activo).every((e) => e.libres === e.capacidad && e.semaforo.nivel === "hay"));
    const extra = await aviso(vacio[0].id, "SALIDA");
    assert.equal(extra.estado, 409);
  });

  test("CA4: después de cada escenario, cada entrada y salida aceptada quedó registrada con su hora", async () => {
    const cupos = (await lista()).filter((e) => e.activo && e.libres > 0).slice(0, 3);
    for (const e of cupos) await aviso(e.id, "ENTRADA");
    const movimientos = await f.servicios.aforoServicio.ultimosMovimientos(10);
    assert.equal(movimientos.length, 3);
    assert.ok(movimientos.every((m) => m.tipo === "ENTRADA" && !Number.isNaN(Date.parse(m.hora))));
  });
});
