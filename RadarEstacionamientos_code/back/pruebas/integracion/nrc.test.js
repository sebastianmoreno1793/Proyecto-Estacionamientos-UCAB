// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Prueba GET /api/nrc y GET/POST /api/mis-nrc
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Prueba PATCH y DELETE /api/mis-nrc/:nrc
// @HU-2.5 Cargar el catálogo de NRC · Samuel — Prueba POST /api/nrc (solo administrador)
// Pruebas de integración de las rutas HTTP de Mis NRC. Se corren con: npm test
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Ayuda } from "./ayuda.js";

let ayuda;
beforeEach(() => {
  ayuda = new Ayuda();
});

const conNrc = (nrc) => ({ params: Promise.resolve({ nrc }) });

describe("GET /api/nrc (HU 2.3 · catálogo)", () => {
  test("lista el catálogo de Ingeniería y permite consultar por código con horario automático", async () => {
    const resLista = await ayuda.fabrica.nrcControlador.catalogo(ayuda.peticion("/api/nrc"));
    assert.equal(resLista.status, 200);
    const bodyLista = await resLista.json();
    assert.ok(bodyLista.catalogo.length >= 6);

    const resUno = await ayuda.fabrica.nrcControlador.catalogo(ayuda.peticion("/api/nrc?codigo=10421"));
    assert.equal(resUno.status, 200);
    const { materia } = await resUno.json();
    assert.equal(materia.materia, "Ingeniería de Software");

    const resInvalido = await ayuda.fabrica.nrcControlador.catalogo(ayuda.peticion("/api/nrc?codigo=abc"));
    assert.equal(resInvalido.status, 400);

    const resFalta = await ayuda.fabrica.nrcControlador.catalogo(ayuda.peticion("/api/nrc?codigo=99999"));
    assert.equal(resFalta.status, 404);
  });
});

describe("GET / POST / PATCH / DELETE /api/mis-nrc (HU 2.3 y HU 2.4)", () => {
  test("sin sesión responde 401 en todas las operaciones privadas", async () => {
    const ctl = ayuda.fabrica.nrcControlador;
    assert.equal((await ctl.listar(ayuda.peticion("/api/mis-nrc"))).status, 401);
    assert.equal((await ctl.registrar(ayuda.peticion("/api/mis-nrc", "POST", { nrc: "10421" }))).status, 401);
    assert.equal((await ctl.asignarUbicacion(ayuda.peticion("/api/mis-nrc/10421", "PATCH", { edificioId: "edif-aulas", aula: "A-1" }), conNrc("10421"))).status, 401);
    assert.equal((await ctl.quitar(ayuda.peticion("/api/mis-nrc/10421", "DELETE"), conNrc("10421"))).status, 401);
  });

  test("flujo completo: registra NRC (201), rechaza choque/repetido (409), asigna edificio+aula (200) y quita", async () => {
    const headers = await ayuda.cookieDe("estudiante.prueba@est.ucab.edu.ve", "123456789");
    const ctl = ayuda.fabrica.nrcControlador;

    const rPost = await ctl.registrar(ayuda.peticion("/api/mis-nrc", "POST", { nrc: "10421" }, headers));
    assert.equal(rPost.status, 201);
    const { nrc } = await rPost.json();
    assert.equal(nrc.materia, "Ingeniería de Software");

    const rRep = await ctl.registrar(ayuda.peticion("/api/mis-nrc", "POST", { nrc: "10421" }, headers));
    assert.equal(rRep.status, 409);

    const rChoque = await ctl.registrar(ayuda.peticion("/api/mis-nrc", "POST", { nrc: "10509" }, headers));
    assert.equal(rChoque.status, 409);

    const rPatch = await ctl.asignarUbicacion(
      ayuda.peticion("/api/mis-nrc/10421", "PATCH", { edificioId: "edif-aulas", aula: "A-204" }, headers),
      conNrc("10421"),
    );
    assert.equal(rPatch.status, 200);
    const bodyPatch = await rPatch.json();
    assert.deepEqual([bodyPatch.nrc.edificioId, bodyPatch.nrc.edificioNombre, bodyPatch.nrc.aula], ["edif-aulas", "Edificio de Aulas", "A-204"]);

    const rLista = await ctl.listar(ayuda.peticion("/api/mis-nrc", "GET", undefined, headers));
    assert.equal((await rLista.json()).nrc.length, 1);

    const rDel = await ctl.quitar(ayuda.peticion("/api/mis-nrc/10421", "DELETE", undefined, headers), conNrc("10421"));
    assert.equal(rDel.status, 200);
    const rListaDespues = await ctl.listar(ayuda.peticion("/api/mis-nrc", "GET", undefined, headers));
    assert.equal((await rListaDespues.json()).nrc.length, 0);
  });
});

describe("POST /api/nrc (HU 2.5 · catálogo administrativo)", () => {
  const nuevoCatalogo = {
    catalogo: [
      { nrc: "30001", materia: "Redes de Computadoras", bloques: [{ dia: "Lunes", inicio: "08:00", fin: "10:00" }] },
    ],
  };

  test("solo el administrador puede actualizar el catálogo de NRC (401 sin sesión, 403 estudiante, 200 admin)", async () => {
    const ctl = ayuda.fabrica.nrcControlador;
    assert.equal((await ctl.cargarCatalogo(ayuda.peticion("/api/nrc", "POST", nuevoCatalogo))).status, 401);

    const cookieEst = await ayuda.cookieDe("estudiante.prueba@est.ucab.edu.ve", "123456789");
    assert.equal((await ctl.cargarCatalogo(ayuda.peticion("/api/nrc", "POST", nuevoCatalogo, cookieEst))).status, 403);

    const cookieAdmin = await ayuda.cookieDe("admin.prueba@ucab.edu.ve", "123456789");
    assert.equal((await ctl.cargarCatalogo(ayuda.peticion("/api/nrc", "POST", { catalogo: [] }, cookieAdmin))).status, 400);

    const rOk = await ctl.cargarCatalogo(ayuda.peticion("/api/nrc", "POST", nuevoCatalogo, cookieAdmin));
    assert.equal(rOk.status, 200);
    const body = await rOk.json();
    assert.equal(body.total, 1);
    assert.equal(body.catalogo[0].nrc, "30001");
  });
});
