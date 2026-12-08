// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Prueba registro desde catálogo de Ingeniería, duplicados y choques de horario
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Prueba elegir edificio de la lista y aula por cada NRC
// @HU-2.5 Cargar el catálogo de NRC · Samuel — Prueba reemplazo del catálogo y validaciones de formato/escuela/horario
// Pruebas de unidad de NrcServicio y modelos NRC. Se corren con: npm test
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { AlmacenEnMemoria } from "../../datos/basedatos/AlmacenEnMemoria.js";
import { Fabrica } from "../../Fabrica.js";
import { NrcDTO } from "../../logica/dto/NrcDTO.js";

let servicio;
const ANA = "ana.perez@est.ucab.edu.ve";
const JOSE = "jose.gomez@ucab.edu.ve";

beforeEach(() => {
  AlmacenEnMemoria.reiniciarTodo();
  servicio = new Fabrica().servicios.nrcServicio;
});

test("HU 2.3: consultarCatalogo devuelve materia y horario automático para NRC de Ingeniería", async () => {
  const m = await servicio.consultarCatalogo(" 10421 ");
  assert.equal(m.nrc, "10421");
  assert.equal(m.materia, "Ingeniería de Software");
  assert.equal(m.escuela, "Ingeniería");
  assert.ok(m.horarioTexto.includes("Martes 07:00–09:00"));
});

test("HU 2.3: usuario registra un NRC válido y obtiene su horario automático; usuarios distintos pueden compartir NRC", async () => {
  const anaNrc = await servicio.registrar(ANA, NrcDTO.desdeRegistroCuerpo({ nrc: "10421" }));
  const joseNrc = await servicio.registrar(JOSE, NrcDTO.desdeRegistroCuerpo({ nrc: "10421" }));
  assert.equal(anaNrc.materia, "Ingeniería de Software");
  assert.equal(anaNrc.edificioId, null);
  assert.equal(anaNrc.aula, null);
  assert.equal(joseNrc.nrc, "10421");
  assert.equal((await servicio.listarDe(ANA)).length, 1);
});

test("HU 2.3: rechaza formato inválido, NRC fuera del catálogo y NRC repetido para el mismo usuario", async () => {
  await assert.rejects(servicio.registrar(ANA, NrcDTO.desdeRegistroCuerpo({ nrc: "123" })), { motivo: "formato_invalido" });
  await assert.rejects(servicio.registrar(ANA, NrcDTO.desdeRegistroCuerpo({ nrc: "99999" })), { motivo: "no_existe" });

  await servicio.registrar(ANA, NrcDTO.desdeRegistroCuerpo({ nrc: "10421" }));
  await assert.rejects(servicio.registrar(ANA, NrcDTO.desdeRegistroCuerpo({ nrc: "10421" })), { motivo: "repetido" });
});

test("HU 2.3: rechaza un segundo NRC que choca en horario con otro ya inscrito (ej. 10421 Martes 07–09 vs 10509 Martes 08–10)", async () => {
  await servicio.registrar(ANA, NrcDTO.desdeRegistroCuerpo({ nrc: "10421" }));
  await assert.rejects(
    servicio.registrar(ANA, NrcDTO.desdeRegistroCuerpo({ nrc: "10509" })),
    { motivo: "choque_horario" },
  );
  // Uno en otro horario sí pasa (ej. 10422 Lunes y Miércoles 09:00–11:00).
  const segundo = await servicio.registrar(ANA, NrcDTO.desdeRegistroCuerpo({ nrc: "10422" }));
  assert.equal(segundo.nrc, "10422");
});

test("HU 2.4: asigna edificio del catálogo y aula a un NRC registrado y valida errores", async () => {
  await servicio.registrar(ANA, NrcDTO.desdeRegistroCuerpo({ nrc: "10421" }));
  const actualizado = await servicio.asignarUbicacion(
    ANA,
    "10421",
    NrcDTO.desdeUbicacionCuerpo({ edificioId: "edif-aulas", aula: " A-204 " }),
  );
  assert.equal(actualizado.edificioId, "edif-aulas");
  assert.equal(actualizado.edificioNombre, "Edificio de Aulas");
  assert.equal(actualizado.aula, "A-204");

  await assert.rejects(
    servicio.asignarUbicacion(ANA, "10421", NrcDTO.desdeUbicacionCuerpo({ edificioId: "no-existe", aula: "A-204" })),
    { motivo: "edificio_no_existe" },
  );
  await assert.rejects(
    servicio.asignarUbicacion(ANA, "10421", NrcDTO.desdeUbicacionCuerpo({ edificioId: "edif-aulas", aula: "   " })),
    { motivo: "aula_invalida" },
  );
  await assert.rejects(
    servicio.asignarUbicacion(JOSE, "10421", NrcDTO.desdeUbicacionCuerpo({ edificioId: "edif-aulas", aula: "B-101" })),
    { motivo: "no_existe" },
  );
});

test("quitar elimina el NRC del usuario pero no el de otro usuario", async () => {
  await servicio.registrar(ANA, NrcDTO.desdeRegistroCuerpo({ nrc: "10421" }));
  await servicio.registrar(JOSE, NrcDTO.desdeRegistroCuerpo({ nrc: "10421" }));
  await servicio.quitar(ANA, "10421");
  assert.deepEqual(await servicio.listarDe(ANA), []);
  assert.equal((await servicio.listarDe(JOSE)).length, 1);
});

test("HU 2.5: cargarCatalogo reemplaza el catálogo con materias válidas de Ingeniería y rechaza entradas inválidas", async () => {
  await assert.rejects(servicio.cargarCatalogo([]), { motivo: "catalogo_invalido" });
  await assert.rejects(
    servicio.cargarCatalogo([
      { nrc: "10421", materia: "Derecho Romano", escuela: "Derecho", bloques: [{ dia: "Lunes", inicio: "08:00", fin: "10:00" }] },
    ]),
    { motivo: "catalogo_invalido" },
  );
  await assert.rejects(
    servicio.cargarCatalogo([
      { nrc: "10421", materia: "Cálculo II", bloques: [{ dia: "Lunes", inicio: "10:00", fin: "08:00" }] },
    ]),
    { motivo: "catalogo_invalido" },
  );

  const res = await servicio.cargarCatalogo([
    { nrc: "20001", materia: "Arquitectura de Computadoras", bloques: [{ dia: "Miercoles", inicio: "09:00", fin: "11:00" }] },
  ]);
  assert.equal(res.total, 1);
  assert.equal(res.catalogo[0].bloques[0].dia, "Miércoles");
  await assert.rejects(servicio.consultarCatalogo("10421"), { motivo: "no_existe" });
  assert.equal((await servicio.consultarCatalogo("20001")).materia, "Arquitectura de Computadoras");
});
