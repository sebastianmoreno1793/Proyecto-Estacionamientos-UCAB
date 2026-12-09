// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Criterios de aceptación Sprint 2
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Criterios de aceptación Sprint 2
// @HU-9.4 Eliminar una incidencia · Sebastian — Criterios de aceptación Sprint 2
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Ayuda } from "../integracion/ayuda.js";

describe("HU 9.2 · Actualizar el estado de una incidencia (vigilancia)", () => {
  test("CA1: vigilancia/administración cambia el estado a En proceso y Atendida con hora de actualización", async () => {
    const h = new Ayuda();
    const admin = await h.cookieDe();
    const estudiante = await h.cookieDe("estudiante.prueba@est.ucab.edu.ve", "123456789");

    const creada = await h.fabrica.incidenciaControlador.crear(
      h.peticion("/api/incidencias", "POST", { estacionamientoId: "est-playa", tipo: "vehiculo_mal_estacionado" }, estudiante),
    );
    const { id } = (await creada.json()).incidencia;

    const r1 = await h.fabrica.incidenciaControlador.actualizarEstado(
      h.peticion(`/api/incidencias/${id}`, "PATCH", { estado: "en_proceso" }, admin),
      h.conId(id),
    );
    assert.equal(r1.status, 200);
    const d1 = await r1.json();
    assert.equal(d1.incidencia.estado, "en_proceso");
    assert.ok(d1.incidencia.actualizadaEn);

    const r2 = await h.fabrica.incidenciaControlador.actualizarEstado(
      h.peticion(`/api/incidencias/${id}`, "PATCH", { estado: "atendida" }, admin),
      h.conId(id),
    );
    assert.equal(r2.status, 200);
    assert.equal((await r2.json()).incidencia.estado, "atendida");
  });

  test("CA2: un estudiante o profesor no puede cambiar el estado (403) y un estado inválido se rechaza (400)", async () => {
    const h = new Ayuda();
    const admin = await h.cookieDe();
    const profesor = await h.cookieDe("profesor.prueba@ucab.edu.ve", "123456789");

    const creada = await h.fabrica.incidenciaControlador.crear(
      h.peticion("/api/incidencias", "POST", { estacionamientoId: "est-playa", tipo: "conos_atravesados" }, profesor),
    );
    const { id } = (await creada.json()).incidencia;

    const denegado = await h.fabrica.incidenciaControlador.actualizarEstado(
      h.peticion(`/api/incidencias/${id}`, "PATCH", { estado: "atendida" }, profesor),
      h.conId(id),
    );
    assert.equal(denegado.status, 403);

    const invalido = await h.fabrica.incidenciaControlador.actualizarEstado(
      h.peticion(`/api/incidencias/${id}`, "PATCH", { estado: "cancelada" }, admin),
      h.conId(id),
    );
    assert.equal(invalido.status, 400);
  });
});

describe("HU 9.3 · Consultar el listado y el estado de las incidencias", () => {
  test("CA1 y CA2: cualquier usuario con sesión ve las incidencias con su estado actual y puede filtrar, sin ver correos", async () => {
    const h = new Ayuda();
    const admin = await h.cookieDe();
    const estudiante = await h.cookieDe("estudiante.prueba@est.ucab.edu.ve", "123456789");

    const r1 = await h.fabrica.incidenciaControlador.crear(
      h.peticion("/api/incidencias", "POST", { estacionamientoId: "est-playa", tipo: "bateria_descargada" }, estudiante),
    );
    const { id } = (await r1.json()).incidencia;
    await h.fabrica.incidenciaControlador.actualizarEstado(
      h.peticion(`/api/incidencias/${id}`, "PATCH", { estado: "atendida" }, admin),
      h.conId(id),
    );

    const listado = await h.fabrica.incidenciaControlador.listar(
      h.peticion("/api/incidencias?estado=atendida", "GET", undefined, estudiante),
    );
    assert.equal(listado.status, 200);
    const datos = await listado.json();
    assert.equal(datos.incidencias.length, 1);
    assert.equal(datos.incidencias[0].nombreEstado, "Atendida");
    assert.equal(datos.incidencias[0].reportadaPor, undefined);
  });
});

describe("HU 9.4 · Eliminar una incidencia", () => {
  test("CA1 y CA2: solo administración/vigilancia elimina una incidencia existente y deja de aparecer en el listado", async () => {
    const h = new Ayuda();
    const admin = await h.cookieDe();
    const estudiante = await h.cookieDe("estudiante.prueba@est.ucab.edu.ve", "123456789");

    const creada = await h.fabrica.incidenciaControlador.crear(
      h.peticion("/api/incidencias", "POST", { estacionamientoId: "est-playa", tipo: "conos_atravesados" }, estudiante),
    );
    const { id } = (await creada.json()).incidencia;

    const noAutorizado = await h.fabrica.incidenciaControlador.eliminar(
      h.peticion(`/api/incidencias/${id}`, "DELETE", undefined, estudiante),
      h.conId(id),
    );
    assert.equal(noAutorizado.status, 403);

    const eliminada = await h.fabrica.incidenciaControlador.eliminar(
      h.peticion(`/api/incidencias/${id}`, "DELETE", undefined, admin),
      h.conId(id),
    );
    assert.equal(eliminada.status, 200);

    const consulta = await h.fabrica.incidenciaControlador.listar(
      h.peticion("/api/incidencias", "GET", undefined, admin),
    );
    assert.equal((await consulta.json()).incidencias.length, 0);
  });
});
