// @HU-1.2 Detectar si es estudiante o profesor · Samuel — Prueba la detección automática de rol según correo UCAB
// @HU-1.3 Mantener la sesión iniciada de forma segura · Samuel — Prueba vencimiento (7 días), renovación, Max-Age y cierre de todas las sesiones
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { AlmacenEnMemoria } from "../../datos/basedatos/AlmacenEnMemoria.js";
import { Fabrica } from "../../Fabrica.js";
import { Sesion } from "../../logica/modelos/Sesion.js";
import { Usuario } from "../../logica/modelos/Usuario.js";
import { Ayuda } from "../integracion/ayuda.js";

describe("HU 1.2 · Detección de rol según correo", () => {
  test("detecta estudiante con @est.ucab.edu.ve y profesor con @ucab.edu.ve", () => {
    assert.equal(Usuario.rolSegunCorreo("Ana.Perez@est.ucab.edu.ve"), "estudiante");
    assert.equal(Usuario.rolSegunCorreo("Prof.Silva@ucab.edu.ve"), "profesor");
  });

  test("Usuario.crear asigna rol automático al registrar cuenta institucional", () => {
    const est = Usuario.crear({ correo: "carlos@est.ucab.edu.ve", contrasena: "ClaveSegura1" });
    const prof = Usuario.crear({ correo: "maria@ucab.edu.ve", contrasena: "ClaveSegura1" });
    assert.equal(est.rol, "estudiante");
    assert.equal(prof.rol, "profesor");
  });
});

describe("HU 1.3 · Sesiones seguras y cierre en todos los dispositivos", () => {
  beforeEach(() => {
    AlmacenEnMemoria.reiniciarTodo();
  });

  test("la sesión vence tras 7 días de inactividad y puede renovarse", () => {
    const t0 = new Date("2026-01-01T10:00:00Z");
    const sesion = Sesion.abrir("ana@est.ucab.edu.ve", t0);
    assert.equal(Sesion.DURACION_SEGUNDOS, 7 * 24 * 60 * 60);
    assert.equal(sesion.estaVigente(new Date("2026-01-05T10:00:00Z")), true);
    assert.equal(sesion.estaVigente(new Date("2026-01-09T10:00:00Z")), false);

    const renovada = sesion.renovar(new Date("2026-01-05T10:00:00Z"));
    assert.equal(renovada.estaVigente(new Date("2026-01-10T10:00:00Z")), true);
  });

  test("usuarioDeLaSesion descarta sesiones vencidas y cierra todas con cerrarTodasLasSesiones", async () => {
    const fabrica = new Fabrica();
    const cuentaServicio = fabrica.servicios.cuentaServicio;
    const usuario = await cuentaServicio.registrar({
      correo: "ana@est.ucab.edu.ve",
      contrasena: "ClaveSegura1",
    });

    const t0 = new Date("2026-01-01T10:00:00Z");
    const codigo1 = await cuentaServicio.abrirSesion(usuario, t0, 1000);
    const codigo2 = await cuentaServicio.abrirSesion(usuario, t0);

    assert.equal(
      await cuentaServicio.usuarioDeLaSesion(codigo1, new Date("2026-01-01T10:00:05Z")),
      null,
    );
    assert.ok(await cuentaServicio.usuarioDeLaSesion(codigo2, new Date("2026-01-02T10:00:00Z")));

    await cuentaServicio.abrirSesion(usuario, new Date());
    const cerradas = await cuentaServicio.cerrarTodasLasSesiones("ANA@est.ucab.edu.ve");
    assert.equal(cerradas, 2);
    assert.equal(await cuentaServicio.usuarioDeLaSesion(codigo2), null);
  });

  test("entrar fija Max-Age=604800 en la cookie y DELETE /api/sesion?todas=1 revoca todas las sesiones del usuario", async () => {
    const ayuda = new Ayuda();
    const ctl = ayuda.fabrica.cuentaControlador;

    const r1 = await ctl.entrar(
      ayuda.peticion("/api/sesion", "POST", { correo: "estudiante.prueba@est.ucab.edu.ve", contrasena: "123456789" }),
    );
    assert.equal(r1.status, 200);
    const cookie1 = r1.headers.get("set-cookie");
    assert.ok(cookie1.includes("Max-Age=604800"));
    assert.ok(cookie1.includes("HttpOnly"));

    const r2 = await ctl.entrar(
      ayuda.peticion("/api/sesion", "POST", { correo: "estudiante.prueba@est.ucab.edu.ve", contrasena: "123456789" }),
    );
    const cookie2 = r2.headers.get("set-cookie");

    const rTodas = await ctl.salir(
      ayuda.peticion("/api/sesion?todas=1", "DELETE", undefined, { cookie: cookie1.split(";")[0] }),
    );
    assert.equal(rTodas.status, 200);
    assert.ok(rTodas.headers.get("set-cookie").includes("Max-Age=0"));

    const check2 = await ctl.sesionActual(
      ayuda.peticion("/api/sesion", "GET", undefined, { cookie: cookie2.split(";")[0] }),
    );
    assert.equal(check2.status, 401);
  });
});
