import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Garita } from "../notificaciones/Garita.js";
import { MonitorGarita } from "../notificaciones/MonitorGarita.js";

const UBICACION_GARITA = [10.465055, -66.97326];

function crearMonitor(respuestaSugerencia) {
  const mostradas = [];
  const almacenamiento = new Map();
  const notificacionCtrl = {
    obtenerPreferencia: () => "activadas",
    enviarNotificacion: async (notificacion) => {
      mostradas.push(notificacion);
      return true;
    },
  };
  const sugerenciaServicio = {
    sugerirPorHorario: async () => respuestaSugerencia,
  };
  const monitor = new MonitorGarita({
    notificacionCtrl,
    sugerenciaServicio,
    almacenamiento: {
      getItem: (clave) => almacenamiento.get(clave) ?? null,
      setItem: (clave, valor) => almacenamiento.set(clave, valor),
    },
    cooldownMs: 0,
  });
  return { monitor, mostradas };
}

describe("Garita", () => {
  test("detecta dentro y fuera de su radio", () => {
    const garita = new Garita();
    assert.equal(garita.estaDentroDelRadio(UBICACION_GARITA), true);
    assert.equal(garita.estaDentroDelRadio([10.465755, -66.97326]), false);
  });
});

describe("MonitorGarita", () => {
  test("incluye recomendación de horario, puestos libres y destino al mapa", async () => {
    const { monitor, mostradas } = crearMonitor({
      ok: true,
      datos: { sugerido: { id: "profesores", nombre: "Profesores", libres: 4 } },
    });

    assert.equal(await monitor.procesarUbicacion(UBICACION_GARITA), true);
    const opciones = mostradas[0].aOpcionesDeVisualizacion();
    assert.match(opciones.body, /Estacionamiento sugerido: Profesores/);
    assert.match(opciones.body, /4 puestos libres/);
    assert.deepEqual(opciones.data, { url: "/mapa?estacionamiento=profesores" });
  });

  test("usa el mapa general si no hay sesión o la consulta falla", async (t) => {
    for (const respuesta of [
      { ok: false, estado: 401, error: "Inicia sesión." },
      { ok: false, estado: 0, error: "Sin conexión." },
      { ok: true, datos: {} },
    ]) {
      await t.test(`fallback estado ${respuesta.estado ?? "sin sugerencia"}`, async () => {
        const { monitor, mostradas } = crearMonitor(respuesta);
        assert.equal(await monitor.procesarUbicacion(UBICACION_GARITA), true);
        const opciones = mostradas[0].aOpcionesDeVisualizacion();
        assert.match(opciones.body, /No pudimos consultar una recomendación/);
        assert.deepEqual(opciones.data, { url: "/mapa" });
      });
    }
  });

  test("solo envía una notificación mientras permanece dentro de la geocerca", async () => {
    const { monitor, mostradas } = crearMonitor({
      ok: true,
      datos: { sugerido: { id: "central", nombre: "Central", libres: 1 } },
    });

    assert.equal(await monitor.procesarUbicacion(UBICACION_GARITA), true);
    assert.equal(await monitor.procesarUbicacion(UBICACION_GARITA), false);
    assert.equal(mostradas.length, 1);
  });
});
