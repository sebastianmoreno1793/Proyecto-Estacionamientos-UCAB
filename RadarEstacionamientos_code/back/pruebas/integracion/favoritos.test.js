// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Prueba GET/POST /api/favoritos y DELETE /api/favoritos/:id
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Ayuda } from "./ayuda.js";

let ayuda;
beforeEach(() => {
  ayuda = new Ayuda();
});

const conId = (id) => ({ params: Promise.resolve({ id }) });

describe("GET / POST / DELETE /api/favoritos (HU 2.2)", () => {
  test("sin sesión responde 401 en todas las operaciones", async () => {
    const ctl = ayuda.fabrica.favoritoControlador;
    assert.equal((await ctl.listar(ayuda.peticion("/api/favoritos"))).status, 401);
    assert.equal((await ctl.marcar(ayuda.peticion("/api/favoritos", "POST", { estacionamientoId: "x" }))).status, 401);
    assert.equal((await ctl.quitar(ayuda.peticion("/api/favoritos/x", "DELETE"), conId("x"))).status, 401);
  });

  test("flujo completo: marca favorito (201), rechaza duplicado (409), protege entre usuarios (403) y quita (200)", async () => {
    const ests = await ayuda.fabrica.servicios.estacionamientoServicio.listar();
    const idEst = ests[0].id;
    const headersAna = await ayuda.cookieDe("estudiante.prueba@est.ucab.edu.ve", "123456789");
    const headersProf = await ayuda.cookieDe("profesor.prueba@ucab.edu.ve", "123456789");
    const ctl = ayuda.fabrica.favoritoControlador;

    const rPost = await ctl.marcar(ayuda.peticion("/api/favoritos", "POST", { estacionamientoId: idEst }, headersAna));
    assert.equal(rPost.status, 201);
    const { favorito } = await rPost.json();
    assert.equal(favorito.estacionamientoId, idEst);

    const rDup = await ctl.marcar(ayuda.peticion("/api/favoritos", "POST", { estacionamientoId: idEst }, headersAna));
    assert.equal(rDup.status, 409);

    const rLista = await ctl.listar(ayuda.peticion("/api/favoritos", "GET", undefined, headersAna));
    assert.equal(rLista.status, 200);
    assert.equal((await rLista.json()).favoritos.length, 1);

    const rAjeno = await ctl.quitar(ayuda.peticion(`/api/favoritos/${favorito.id}`, "DELETE", undefined, headersProf), conId(favorito.id));
    assert.equal(rAjeno.status, 403);

    const rDel = await ctl.quitar(ayuda.peticion(`/api/favoritos/${favorito.id}`, "DELETE", undefined, headersAna), conId(favorito.id));
    assert.equal(rDel.status, 200);

    const rListaDespues = await ctl.listar(ayuda.peticion("/api/favoritos", "GET", undefined, headersAna));
    assert.equal((await rListaDespues.json()).favoritos.length, 0);
  });
});
