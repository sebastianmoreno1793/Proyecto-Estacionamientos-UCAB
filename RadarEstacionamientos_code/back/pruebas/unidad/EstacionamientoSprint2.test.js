// @HU-5.3 Ver el detalle de cada estacionamiento · German — Prueba el detalle (último movimiento, hoy e incidencias)
// @HU-5.5 Crear y eliminar un estacionamiento · German — Prueba crear con nombre único y eliminar solo cerrado y vacío
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Prueba los puestos especiales y el filtro
// Pruebas de unidad del modelo Estacionamiento y del servicio EstacionamientoServicio (Sprint 2). Se corren con: npm test
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { AlmacenEnMemoria } from "../../datos/basedatos/AlmacenEnMemoria.js";
import { Estacionamiento } from "../../logica/modelos/Estacionamiento.js";
import { AvisoDTO } from "../../logica/dto/AvisoDTO.js";
import { IncidenciaDTO } from "../../logica/dto/IncidenciaDTO.js";
import { Fabrica } from "../../Fabrica.js";

let servicios;
beforeEach(() => {
  AlmacenEnMemoria.reiniciarTodo();
  servicios = new Fabrica().servicios;
});

const nuevo = (datos = {}) => ({ nombre: "Norte", capacidad: 30, soloProfesores: false, motos: 0, movilidadReducida: 0, poligono: [], ...datos });

describe("modelo Estacionamiento (HU 5.5 y 6.3)", () => {
  test("crear arma el id desde el nombre, sin tildes, y no lo repite", () => {
    assert.equal(Estacionamiento.crear(nuevo({ nombre: "Pádel Sur" })).id, "est-padel-sur");
    assert.equal(Estacionamiento.crear(nuevo({ nombre: "Norte" }), ["est-norte"]).id, "est-norte-2");
  });

  test("uno nuevo empieza vacío y abierto", () => {
    const e = Estacionamiento.crear(nuevo());
    assert.equal(e.ocupados, 0);
    assert.equal(e.activo, true);
    assert.equal(e.libres(), 30);
  });

  test("los puestos especiales van de 0 a la capacidad", () => {
    const e = Estacionamiento.crear(nuevo({ motos: 5, movilidadReducida: 2 }));
    assert.equal(e.motos, 5);
    assert.throws(() => e.cambiarPuestosEspeciales({ motos: 31 }), { motivo: "puestos_especiales" });
    assert.throws(() => e.cambiarPuestosEspeciales({ movilidadReducida: -1 }), { motivo: "puestos_especiales" });
  });

  test("tienePuestosPara: motos, movilidad o sin necesidad; una necesidad rara es un error", () => {
    const e = Estacionamiento.crear(nuevo({ motos: 3 }));
    assert.equal(e.tienePuestosPara("motos"), true);
    assert.equal(e.tienePuestosPara("movilidad"), false);
    assert.equal(e.tienePuestosPara(null), true);
    assert.throws(() => e.tienePuestosPara("bicicletas"), { motivo: "necesidad" });
  });

  test("solo se elimina cerrado y sin carros dentro", () => {
    const e = new Estacionamiento({ id: "x", nombre: "X", capacidad: 10, ocupados: 2 });
    assert.match(e.motivoParaNoEliminar(), /Cierra/);
    e.cerrar();
    assert.match(e.motivoParaNoEliminar(), /2 carros/);
    e.registrarSalida();
    e.registrarSalida();
    assert.equal(e.motivoParaNoEliminar(), null);
  });
});

describe("EstacionamientoServicio (HU 5.3, 5.5 y 6.3)", () => {
  test("crear lo agrega a la lista y avisa por el canal en vivo", async () => {
    const mensajes = [];
    const baja = servicios.eventos.suscribir((m) => mensajes.push(m));
    const creado = await servicios.estacionamientoServicio.crear(nuevo({ motos: 4 }));
    baja();
    assert.equal(creado.id, "est-norte");
    assert.equal(creado.motos, 4);
    assert.ok((await servicios.estacionamientoServicio.listar()).some((e) => e.id === "est-norte"));
    assert.equal(mensajes.at(-1).clase, "ESTACIONAMIENTO_NUEVO");
  });

  test("un nombre repetido (sin importar mayúsculas ni tildes) no se crea", async () => {
    await assert.rejects(servicios.estacionamientoServicio.crear(nuevo({ nombre: "PLAYA" })), { motivo: "repetido" });
  });

  test("eliminar uno abierto da error; cerrado y vacío lo quita y avisa", async () => {
    const s = servicios.estacionamientoServicio;
    await s.crear(nuevo());
    await assert.rejects(s.eliminar("est-norte"), { motivo: "no_se_puede_eliminar" });
    await s.cambiar("est-norte", { activo: false });
    const mensajes = [];
    const baja = servicios.eventos.suscribir((m) => mensajes.push(m));
    await s.eliminar("est-norte");
    baja();
    assert.ok(!(await s.listar()).some((e) => e.id === "est-norte"));
    assert.deepEqual([mensajes.at(-1).clase, mensajes.at(-1).id], ["ESTACIONAMIENTO_ELIMINADO", "est-norte"]);
    await assert.rejects(s.eliminar("est-norte"), { motivo: "no_existe" });
  });

  test("cambiar fija los puestos para motos y movilidad reducida", async () => {
    const e = await servicios.estacionamientoServicio.cambiar("est-playa", { motos: 10, movilidadReducida: 3 });
    assert.equal(e.motos, 10);
    assert.equal(e.movilidadReducida, 3);
    assert.equal(e.capacidad, 150); // lo demás se queda igual
  });

  test("el detalle trae el último movimiento, lo de hoy y las incidencias pendientes, sin datos personales", async () => {
    const ahora = new Date();
    await servicios.aforoServicio.registrar(AvisoDTO.desdeCuerpo({ estacionamientoId: "est-cincuentenario", tipo: "ENTRADA" }), ahora);
    await servicios.aforoServicio.registrar(AvisoDTO.desdeCuerpo({ estacionamientoId: "est-cincuentenario", tipo: "SALIDA" }), ahora);
    await servicios.aforoServicio.registrar(AvisoDTO.desdeCuerpo({ estacionamientoId: "est-cincuentenario", tipo: "ENTRADA" }), ahora);
    const usuario = { correo: "estudiante.prueba@est.ucab.edu.ve", rol: "estudiante" };
    await servicios.incidenciaServicio.reportar(IncidenciaDTO.desdeCuerpo({ estacionamientoId: "est-cincuentenario", tipo: "conos_atravesados" }), usuario, ahora);

    const d = await servicios.estacionamientoServicio.detalle("est-cincuentenario", ahora);
    assert.equal(d.entradasHoy, 2);
    assert.equal(d.salidasHoy, 1);
    assert.equal(d.ultimoMovimiento.tipo, "ENTRADA");
    assert.equal(d.incidenciasPendientes, 1);
    assert.ok(d.poligono.length >= 3);
    assert.ok(!JSON.stringify(d).includes("estudiante.prueba"));
  });

  test("el detalle de uno sin movimientos trae ceros, y uno que no existe da no_existe", async () => {
    const d = await servicios.estacionamientoServicio.detalle("est-labs");
    assert.deepEqual([d.ultimoMovimiento, d.entradasHoy, d.salidasHoy, d.incidenciasPendientes], [null, 0, 0, 0]);
    await assert.rejects(servicios.estacionamientoServicio.detalle("nope"), { motivo: "no_existe" });
  });
});
