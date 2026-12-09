// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Integración PATCH /api/incidencias/:id
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Integración GET /api/incidencias con filtros
// @HU-9.4 Eliminar una incidencia · Sebastian — Integración DELETE /api/incidencias/:id
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Ayuda } from "./ayuda.js";

describe("GET, PATCH y DELETE /api/incidencias (HU 9.2, 9.3 y 9.4)", () => {
  test("PATCH y DELETE exigen sesión (401) y rol de administrador/vigilancia (403)", async () => {
    const h = new Ayuda();
    const estCookie = await h.cookieDe("estudiante.prueba@est.ucab.edu.ve", "123456789");
    const creada = await h.fabrica.incidenciaControlador.crear(
      h.peticion("/api/incidencias", "POST", { estacionamientoId: "est-playa", tipo: "conos_atravesados" }, estCookie),
    );
    const { id } = (await creada.json()).incidencia;

    // Sin sesión -> 401
    const sinSesionPatch = await h.fabrica.incidenciaControlador.actualizarEstado(
      h.peticion(`/api/incidencias/${id}`, "PATCH", { estado: "en_proceso" }),
      h.conId(id),
    );
    assert.equal(sinSesionPatch.status, 401);

    const sinSesionDel = await h.fabrica.incidenciaControlador.eliminar(
      h.peticion(`/api/incidencias/${id}`, "DELETE"),
      h.conId(id),
    );
    assert.equal(sinSesionDel.status, 401);

    // Con estudiante -> 403
    const estPatch = await h.fabrica.incidenciaControlador.actualizarEstado(
      h.peticion(`/api/incidencias/${id}`, "PATCH", { estado: "en_proceso" }, estCookie),
      h.conId(id),
    );
    assert.equal(estPatch.status, 403);

    const estDel = await h.fabrica.incidenciaControlador.eliminar(
      h.peticion(`/api/incidencias/${id}`, "DELETE", undefined, estCookie),
      h.conId(id),
    );
    assert.equal(estDel.status, 403);
  });

  test("flujo completo CRUD: crea, consulta con filtros, actualiza estado y elimina", async () => {
    const h = new Ayuda();
    const admin = await h.cookieDe();
    const estudiante = await h.cookieDe("estudiante.prueba@est.ucab.edu.ve", "123456789");

    const r1 = await h.fabrica.incidenciaControlador.crear(
      h.peticion("/api/incidencias", "POST", { estacionamientoId: "est-playa", tipo: "conos_atravesados" }, estudiante),
    );
    const r2 = await h.fabrica.incidenciaControlador.crear(
      h.peticion("/api/incidencias", "POST", { estacionamientoId: "est-cincuentenario", tipo: "bateria_descargada" }, estudiante),
    );
    const id1 = (await r1.json()).incidencia.id;
    const id2 = (await r2.json()).incidencia.id;

    // PATCH estado inválido -> 400; inexistente -> 404
    const malEstado = await h.fabrica.incidenciaControlador.actualizarEstado(
      h.peticion(`/api/incidencias/${id1}`, "PATCH", { estado: "cerrada" }, admin),
      h.conId(id1),
    );
    assert.equal(malEstado.status, 400);

    const noExiste = await h.fabrica.incidenciaControlador.actualizarEstado(
      h.peticion("/api/incidencias/fantasma", "PATCH", { estado: "atendida" }, admin),
      h.conId("fantasma"),
    );
    assert.equal(noExiste.status, 404);

    // PATCH válido -> 200
    const patchOk = await h.fabrica.incidenciaControlador.actualizarEstado(
      h.peticion(`/api/incidencias/${id1}`, "PATCH", { estado: "en_proceso" }, admin),
      h.conId(id1),
    );
    assert.equal(patchOk.status, 200);
    const cuerpoPatch = await patchOk.json();
    assert.equal(cuerpoPatch.incidencia.estado, "en_proceso");
    assert.equal(cuerpoPatch.incidencia.nombreEstado, "En proceso");
    assert.equal(cuerpoPatch.incidencia.reportadaPor, undefined);

    // GET con filtro ?estado=en_proceso (estudiante también puede consultar)
    const getFiltrado = await h.fabrica.incidenciaControlador.listar(
      h.peticion("/api/incidencias?estado=en_proceso", "GET", undefined, estudiante),
    );
    assert.equal(getFiltrado.status, 200);
    const datosFiltrados = await getFiltrado.json();
    assert.equal(datosFiltrados.incidencias.length, 1);
    assert.equal(datosFiltrados.incidencias[0].id, id1);
    assert.equal(datosFiltrados.estados.length, 3);

    // DELETE válido -> 200 y desaparece de la lista
    const delOk = await h.fabrica.incidenciaControlador.eliminar(
      h.peticion(`/api/incidencias/${id2}`, "DELETE", undefined, admin),
      h.conId(id2),
    );
    assert.equal(delOk.status, 200);

    const delRepetido = await h.fabrica.incidenciaControlador.eliminar(
      h.peticion(`/api/incidencias/${id2}`, "DELETE", undefined, admin),
      h.conId(id2),
    );
    assert.equal(delRepetido.status, 404);

    const getFinal = await h.fabrica.incidenciaControlador.listar(
      h.peticion("/api/incidencias", "GET", undefined, estudiante),
    );
    const { incidencias } = await getFinal.json();
    assert.equal(incidencias.length, 1);
    assert.equal(incidencias[0].id, id1);
  });
});
