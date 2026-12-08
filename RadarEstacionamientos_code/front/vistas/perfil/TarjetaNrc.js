"use client";
// @PANTALLA Perfil › Tarjeta de cada NRC registrado con selector de edificio y aula
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Permite elegir el edificio de la lista y escribir el aula
import { useActionState, useEffect, useMemo } from "react";
import { NrcControlador } from "@/controladores/NrcControlador";
import { Icono } from "@/vistas/comunes/Iconos";
import estilos from "@/estilos/formularios.module.css";

export default function TarjetaNrc({ item, edificios = [], alCambiar = () => {} }) {
  const controlador = useMemo(() => new NrcControlador(), []);
  const [estadoGuardar, guardarUbicacion, guardando] = useActionState(
    (_anterior, formulario) => controlador.asignarUbicacion(item.nrc, formulario),
    {},
  );
  const [estadoQuitar, quitar, quitando] = useActionState(
    () => controlador.quitar(item.nrc),
    {},
  );

  useEffect(() => {
    if (estadoGuardar.interfaz === "MensajeHecho" || estadoQuitar.interfaz === "MensajeHecho") {
      alCambiar();
    }
  }, [estadoGuardar, estadoQuitar, alCambiar]);

  const valores = estadoGuardar.valores ?? {};
  const aviso = estadoQuitar.error ? estadoQuitar : estadoGuardar;
  const tieneUbicacion = Boolean(item.edificioId && item.aula);

  return (
    <div className="tarjeta-grande" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="fila">
        <div>
          <div className="cifra-l" style={{ fontSize: 20, letterSpacing: "0.04em" }}>
            NRC {item.nrc} · {item.materia}
          </div>
          <div className="suave">{item.horarioTexto}</div>
          <div className="suave" style={{ marginTop: 4 }}>
            {tieneUbicacion ? `${item.edificioNombre} · Aula ${item.aula}` : "Sin edificio ni aula asignados"}
          </div>
        </div>
        <Icono nombre="edificio" />
      </div>

      {/* HU 2.4: elegir el edificio de la lista e indicar el aula de este NRC. */}
      <details open={!tieneUbicacion || Boolean(estadoGuardar.error)}>
        <summary className="suave" style={{ cursor: "pointer", fontWeight: 600 }}>
          {tieneUbicacion ? "Cambiar edificio o aula" : "Elegir edificio y aula"}
        </summary>
        <form action={guardarUbicacion} className={estilos.campos} style={{ marginTop: 10 }} noValidate>
          <label className={estilos.campo}>
            Edificio
            <select name="edificioId" defaultValue={valores.edificioId ?? item.edificioId ?? ""}>
              <option value="">Selecciona un edificio…</option>
              {edificios.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className={estilos.campo}>
            Aula
            <input
              type="text"
              name="aula"
              defaultValue={valores.aula ?? item.aula ?? ""}
              placeholder="A-204"
              maxLength={20}
              required
            />
          </label>
          <button type="submit" className={estilos.boton} disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar ubicación"}
          </button>
        </form>
      </details>

      <form action={quitar} className={estilos.campos}>
        <button type="submit" className={estilos.botonSecundario} disabled={quitando}>
          {quitando ? "Quitando…" : "Quitar NRC"}
        </button>
      </form>

      {(aviso.error || aviso.mensaje) && (
        <p aria-live="polite" className={aviso.error ? estilos.error : estilos.exito} style={{ margin: 0 }}>
          {aviso.error ?? aviso.mensaje}
        </p>
      )}
    </div>
  );
}
