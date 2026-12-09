import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { test } from "node:test";
import assert from "node:assert/strict";

const codigoServiceWorker = await readFile(new URL("../public/sw.js", import.meta.url), "utf8");

function crearServiceWorker(clientes) {
  const listeners = new Map();
  const ventanasAbiertas = [];
  const self = {
    location: { origin: "https://radar.ucab.test" },
    clients: {
      matchAll: async () => clientes,
      openWindow: async (url) => ventanasAbiertas.push(url),
    },
    addEventListener: (tipo, listener) => listeners.set(tipo, listener),
  };
  vm.runInNewContext(codigoServiceWorker, { self, URL, console });
  return { listener: listeners.get("notificationclick"), ventanasAbiertas };
}

async function hacerClick(listener, url) {
  let espera;
  const notificacion = { data: { url }, close: () => {} };
  listener({
    notification: notificacion,
    waitUntil: (promesa) => {
      espera = promesa;
    },
  });
  await espera;
}

test("notificationclick navega y enfoca una pestaña abierta", async () => {
  const acciones = [];
  const cliente = {
    url: "https://radar.ucab.test/",
    navigate: async (url) => {
      acciones.push(["navigate", url]);
      return { focus: async () => acciones.push(["focus"]) };
    },
  };
  const { listener, ventanasAbiertas } = crearServiceWorker([cliente]);

  await hacerClick(listener, "/mapa?estacionamiento=profesores");

  assert.deepEqual(acciones, [
    ["navigate", "https://radar.ucab.test/mapa?estacionamiento=profesores"],
    ["focus"],
  ]);
  assert.deepEqual(ventanasAbiertas, []);
});

test("notificationclick abre una ventana nueva si no hay pestaña existente", async () => {
  const { listener, ventanasAbiertas } = crearServiceWorker([]);

  await hacerClick(listener, "/mapa?estacionamiento=central");

  assert.deepEqual(ventanasAbiertas, [
    "https://radar.ucab.test/mapa?estacionamiento=central",
  ]);
});

test("rechaza destinos de otro origen y abre el mapa sin parámetro", async () => {
  const { listener, ventanasAbiertas } = crearServiceWorker([]);

  await hacerClick(listener, "https://example.com/externo");

  assert.deepEqual(ventanasAbiertas, ["https://radar.ucab.test/mapa"]);
});
