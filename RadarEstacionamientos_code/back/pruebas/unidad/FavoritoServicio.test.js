// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Prueba reglas de negocio de FavoritoServicio
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { AlmacenEnMemoria } from "../../datos/basedatos/AlmacenEnMemoria.js";
import { Fabrica } from "../../Fabrica.js";

let servicio;
let unId;
let otroId;
const ANA = "ana.perez@est.ucab.edu.ve";
const JOSE = "jose.gomez@ucab.edu.ve";

beforeEach(async () => {
  AlmacenEnMemoria.reiniciarTodo();
  const fabrica = new Fabrica();
  servicio = fabrica.servicios.favoritoServicio;
  const estacionamientos = await fabrica.servicios.estacionamientoServicio.listar();
  unId = estacionamientos[0].id;
  otroId = estacionamientos[1].id;
});

test("HU 2.2: marca un estacionamiento favorito y lo devuelve en la lista del usuario con sus datos", async () => {
  assert.deepEqual(await servicio.listarDe(ANA), []);

  const guardado = await servicio.marcar(ANA, unId);
  assert.equal(guardado.estacionamientoId, unId);
  assert.ok(guardado.estacionamiento);
  assert.equal(guardado.estacionamiento.id, unId);

  const lista = await servicio.listarDe(ANA);
  assert.equal(lista.length, 1);
  assert.deepEqual(await servicio.listarDe(JOSE), []);
});

test("HU 2.2: rechaza estacionamiento inexistente, vacío o duplicado", async () => {
  await assert.rejects(servicio.marcar(ANA, ""), { motivo: "estacionamiento_invalido" });
  await assert.rejects(servicio.marcar(ANA, "no-existe-jamás"), { motivo: "no_existe" });

  await servicio.marcar(ANA, unId);
  await assert.rejects(servicio.marcar(ANA, unId), { motivo: "favorito_duplicado" });
});

test("HU 2.2: permite quitar por id de favorito o id de estacionamiento y protege favoritos ajenos", async () => {
  const fav1 = await servicio.marcar(ANA, unId);
  await servicio.marcar(ANA, otroId);

  await assert.rejects(servicio.quitar(JOSE, fav1.id), { motivo: "no_es_tuyo" });
  await assert.rejects(servicio.quitar(JOSE, otroId), { motivo: "no_existe" });

  await servicio.quitar(ANA, fav1.id);
  await servicio.quitar(ANA, otroId);
  assert.deepEqual(await servicio.listarDe(ANA), []);
});
