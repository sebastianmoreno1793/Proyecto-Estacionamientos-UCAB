// @HU-5.5 Crear y eliminar un estacionamiento · German — Prueba el validador del formulario «Crear un estacionamiento»
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Prueba los puestos especiales en CapacidadValidador
// Se corren con: npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { NuevoEstacionamientoValidador } from "../../validadores/NuevoEstacionamientoValidador.js";
import { CapacidadValidador } from "../../validadores/CapacidadValidador.js";

const validar = (datos) => new NuevoEstacionamientoValidador().validar({ nombre: "Norte", capacidad: "30", ...datos });

describe("NuevoEstacionamientoValidador (HU 5.5)", () => {
  test("datos buenos: limpia el nombre, convierte números y lee el contorno «lat, lon» por línea", () => {
    const r = validar({ nombre: "  Estacionamiento   Norte ", motos: "4", soloProfesores: "on", poligono: "10.4651, -66.9760\n10.4651,-66.9755\n10.4647 -66.9755" });
    assert.equal(r.valido, true);
    assert.deepEqual(r.datos, {
      nombre: "Estacionamiento Norte",
      capacidad: 30,
      soloProfesores: true,
      motos: 4,
      movilidadReducida: 0,
      poligono: [[10.4651, -66.976], [10.4651, -66.9755], [10.4647, -66.9755]],
    });
  });

  test("sin contorno también vale (queda vacío)", () => {
    assert.deepEqual(validar({}).datos.poligono, []);
  });

  test("nombre vacío, capacidad 0 o con letras no valen", () => {
    assert.ok(validar({ nombre: " " }).errores.nombre);
    assert.ok(validar({ capacidad: "0" }).errores.capacidad);
    assert.ok(validar({ capacidad: "treinta" }).errores.capacidad);
  });

  test("los puestos especiales no pueden pasar de la capacidad", () => {
    assert.match(validar({ motos: "31" }).errores.motos, /capacidad/);
    assert.ok(validar({ movilidadReducida: "-1" }).errores.movilidadReducida);
  });

  test("el contorno necesita 3 puntos y que estén en el campus", () => {
    assert.match(validar({ poligono: "10.4651, -66.976\n10.4652, -66.976" }).errores.poligono, /3 puntos/);
    assert.match(validar({ poligono: "10.5, -66.9\n10.5, -66.8\n10.6, -66.9" }).errores.poligono, /fuera del Campus/);
    assert.match(validar({ poligono: "hola" }).errores.poligono, /No entiendo/);
  });
});

describe("CapacidadValidador con puestos especiales (HU 6.3)", () => {
  const v = new CapacidadValidador();
  test("motos y movilidad son opcionales: vacíos no se mandan", () => {
    assert.deepEqual(v.validar({ capacidad: "40", activo: true, motos: "", movilidadReducida: undefined }).datos, { capacidad: 40, activo: true });
  });
  test("si vienen, son enteros de 0 a la capacidad", () => {
    assert.deepEqual(v.validar({ capacidad: "40", activo: true, motos: "3", movilidadReducida: "0" }).datos, { capacidad: 40, activo: true, motos: 3, movilidadReducida: 0 });
    assert.equal(v.validar({ capacidad: "40", activo: true, motos: "41" }).valido, false);
    assert.equal(v.validar({ capacidad: "40", activo: true, movilidadReducida: "2.5" }).valido, false);
  });
});
