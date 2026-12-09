"use client";
// @PANTALLA Admin Incidencias › Fila de una incidencia con selector de estado «Guardar» y «Eliminar»
// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Selector de estado para vigilancia
// @HU-9.4 Eliminar una incidencia · Sebastian — Eliminación con confirmación en dos pasos
import { useActionState, useEffect, useMemo, useState } from "react";
import { IncidenciaControlador } from "@/controladores/IncidenciaControlador";
import { Formato } from "@/vistas/comunes/Formato";
import estilos from "@/estilos/formularios.module.css";

const ESTADOS_DEFECTO = [
  { id: "pendiente", nombre: "Pendiente" },
  { id: "en_proceso", nombre: "En proceso" },
  { id: "atendida", nombre: "Atendida" },
];

export default function FilaIncidencia({ incidencia, estados = ESTADOS_DEFECTO, alCambiar = () => {} }) {
  const controlador = useMemo(() => new IncidenciaControlador(), []);
  const [estadoGuardar, guardar, guardando] = useActionState(
    (_anterior, formulario) => controlador.actualizarEstado(incidencia.id, formulario),
    {},
  );
  const [estadoEliminar, eliminar, eliminando] = useActionState(() => controlador.eliminar(incidencia.id), {});
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    if (estadoGuardar.interfaz === "MensajeHecho" || estadoEliminar.interfaz === "MensajeHecho") alCambiar();
  }, [estadoGuardar, estadoEliminar, alCambiar]);

  const aviso = estadoEliminar.error ? estadoEliminar : estadoGuardar;
  const opcionesEstado = estados.length ? estados : ESTADOS_DEFECTO;

  return (
    <li className={estilos.tarjeta}>
      <div className={estilos.encabezado}>
        <h2>{incidencia.nombreTipo}</h2>
        <span className={estilos.marcas}>
          <span className={estilos.etiqueta}>{incidencia.nombreEstado ?? incidencia.estado}</span>
        </span>
      </div>

      <p className={estilos.ayuda}>
        {incidencia.estacionamiento} · Reportada: {Formato.fechaHora(incidencia.reportadaEn)}
        {incidencia.actualizadaEn ? ` · Actualizada: ${Formato.fechaHora(incidencia.actualizadaEn)}` : ""}
      </p>

      {/* HU 9.2 · Cambiar el estado desde vigilancia/administración. [fetch PATCH] */}
      <form action={guardar} className={estilos.campos} noValidate>
        <label className={estilos.campo}>
          <span>Estado</span>
          <select name="estado" defaultValue={estadoGuardar.valores?.estado ?? incidencia.estado}>
            {opcionesEstado.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={estilos.boton} disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar"}
        </button>
      </form>

      {/* HU 9.4 · Eliminar con confirmación en dos pasos. [fetch DELETE] */}
      <form action={eliminar} className={estilos.campos}>
        {confirmando ? (
          <>
            <span>¿Eliminar esta incidencia?</span>
            <button type="submit" className={`${estilos.boton} ${estilos.peligro}`} disabled={eliminando}>
              {eliminando ? "Eliminando…" : "Sí, eliminar"}
            </button>
            <button type="button" className={estilos.botonSecundario} onClick={() => setConfirmando(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <button type="button" className={estilos.botonSecundario} onClick={() => setConfirmando(true)}>
            Eliminar
          </button>
        )}
      </form>

      <p aria-live="polite" className={aviso.error ? estilos.error : estilos.exito}>
        {aviso.error ?? aviso.mensaje}
      </p>
    </li>
  );
}
