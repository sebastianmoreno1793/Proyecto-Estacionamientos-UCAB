// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Pruebas unitarias de modelo y servicio
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Pruebas de listado, orden y filtros
// @HU-9.4 Eliminar una incidencia · Sebastian — Pruebas de eliminación y evento en vivo
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { AlmacenEnMemoria } from "../../datos/basedatos/AlmacenEnMemoria.js";
import { EstacionamientoRepositorio } from "../../datos/repositorios/EstacionamientoRepositorio.js";
import { IncidenciaRepositorio } from "../../datos/repositorios/IncidenciaRepositorio.js";
import { Incidencia } from "../../logica/modelos/Incidencia.js";
import { EventosEnVivoServicio } from "../../logica/servicios/EventosEnVivoServicio.js";
import { IncidenciaServicio } from "../../logica/servicios/IncidenciaServicio.js";

function crearServicio() {
  AlmacenEnMemoria.reiniciarTodo();
  const eventos = new EventosEnVivoServicio();
  const emitidos = [];
  const emitirOriginal = eventos.emitir.bind(eventos);
  eventos.emitir = (tipo, carga) => {
    emitidos.push({ tipo, carga });
    return emitirOriginal(tipo, carga);
  };
  const servicio = new IncidenciaServicio({
    incidenciaRepositorio: new IncidenciaRepositorio(),
    estacionamientoRepositorio: new EstacionamientoRepositorio(),
    eventos,
  });
  return { servicio, emitidos };
}

describe("Incidencia · estados y transiciones (HU 9.2)", () => {
  test("cambia de pendiente a en_proceso y atendida registrando actualizadaEn", () => {
    const inc = new Incidencia({
      estacionamientoId: "est-playa",
      tipo: "conos_atravesados",
      reportadaEn: "2026-12-09T10:00:00.000Z",
      reportadaPor: "ana@est.ucab.edu.ve",
    });
    assert.equal(inc.estado, Incidencia.PENDIENTE);
    assert.equal(inc.nombreDelEstado(), "Pendiente");
    assert.equal(inc.actualizadaEn, null);

    inc.cambiarEstado("en_proceso", new Date("2026-12-09T10:15:00.000Z"));
    assert.equal(inc.estado, Incidencia.EN_PROCESO);
    assert.equal(inc.nombreDelEstado(), "En proceso");
    assert.equal(inc.actualizadaEn, "2026-12-09T10:15:00.000Z");

    inc.cambiarEstado("atendida", new Date("2026-12-09T10:30:00.000Z"));
    assert.equal(inc.estado, Incidencia.ATENDIDA);
    assert.equal(inc.nombreDelEstado(), "Atendida");
  });

  test("rechaza un estado desconocido con motivo «estado»", () => {
    const inc = new Incidencia({
      estacionamientoId: "est-playa",
      tipo: "conos_atravesados",
      reportadaEn: "2026-12-09T10:00:00.000Z",
      reportadaPor: "ana@est.ucab.edu.ve",
    });
    assert.throws(() => inc.cambiarEstado("archivada"), { motivo: "estado" });
  });
});

describe("IncidenciaServicio · listar, actualizarEstado y eliminar (HU 9.2, 9.3, 9.4)", () => {
  test("listar devuelve las más recientes primero, filtra por estado y estacionamiento y oculta reportadaPor", async () => {
    const { servicio } = crearServicio();
    const usuario = { correo: "sebastian.moreno@est.ucab.edu.ve" };
    const i1 = await servicio.reportar({ estacionamientoId: "est-playa", tipo: "conos_atravesados" }, usuario, new Date("2026-12-09T09:00:00Z"));
    const i2 = await servicio.reportar({ estacionamientoId: "est-cincuentenario", tipo: "bateria_descargada" }, usuario, new Date("2026-12-09T09:30:00Z"));
    await servicio.actualizarEstado(i1.id, "atendida");

    const todas = await servicio.listar();
    assert.equal(todas.length, 2);
    assert.equal(todas[0].id, i2.id);
    assert.equal(todas[1].id, i1.id);
    assert.equal(todas[0].reportadaPor, undefined);

    const atendidas = await servicio.listar({ estado: "atendida" });
    assert.equal(atendidas.length, 1);
    assert.equal(atendidas[0].id, i1.id);

    const porLugar = await servicio.listar({ estacionamientoId: "est-cincuentenario" });
    assert.equal(porLugar.length, 1);
    assert.equal(porLugar[0].id, i2.id);

    await assert.rejects(() => servicio.listar({ estado: "invalido" }), { motivo: "estado" });
  });

  test("actualizarEstado persiste el cambio, emite INCIDENCIA_ACTUALIZADA y falla con 404 si no existe", async () => {
    const { servicio, emitidos } = crearServicio();
    const creada = await servicio.reportar({ estacionamientoId: "est-playa", tipo: "vehiculo_mal_estacionado" }, { correo: "u@est.ucab.edu.ve" });

    const actualizada = await servicio.actualizarEstado(creada.id, "en_proceso", new Date("2026-12-09T11:00:00Z"));
    assert.equal(actualizada.estado, "en_proceso");
    assert.equal(actualizada.nombreEstado, "En proceso");
    assert.equal(actualizada.actualizadaEn, "2026-12-09T11:00:00.000Z");
    assert.equal(emitidos.at(-1).tipo, "INCIDENCIA_ACTUALIZADA");

    await assert.rejects(() => servicio.actualizarEstado("no-existe", "atendida"), { motivo: "no_existe" });
  });

  test("eliminar quita la incidencia del repositorio, emite INCIDENCIA_ELIMINADA y falla si no existe", async () => {
    const { servicio, emitidos } = crearServicio();
    const creada = await servicio.reportar({ estacionamientoId: "est-playa", tipo: "conos_atravesados" }, { correo: "u@est.ucab.edu.ve" });

    const borrada = await servicio.eliminar(creada.id);
    assert.equal(borrada.id, creada.id);
    assert.equal(emitidos.at(-1).tipo, "INCIDENCIA_ELIMINADA");
    assert.equal((await servicio.listar()).length, 0);

    await assert.rejects(() => servicio.eliminar(creada.id), { motivo: "no_existe" });
  });
});
