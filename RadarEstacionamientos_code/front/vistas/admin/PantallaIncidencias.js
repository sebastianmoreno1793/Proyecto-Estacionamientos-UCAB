"use client";
// @PANTALLA Admin Incidencias (/admin/incidencias) — listado, filtro por estado, actualización y eliminación
// @HU-9.2 Actualizar el estado de una incidencia · Sebastian — Pantalla Administrar › Incidencias
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Listado con filtros por estado
// @HU-9.4 Eliminar una incidencia · Sebastian — Quitar incidencias obsoletas o duplicadas
import { useCallback, useEffect, useMemo, useState } from "react";
import { IncidenciaControlador } from "@/controladores/IncidenciaControlador";
import MenuAdmin from "@/vistas/comunes/MenuAdmin";
import FilaIncidencia from "@/vistas/admin/FilaIncidencia";
import estilos from "@/estilos/formularios.module.css";

export default function PantallaIncidencias() {
  const controlador = useMemo(() => new IncidenciaControlador(), []);
  const [datos, setDatos] = useState(null);
  const [filtroEstado, setFiltroEstado] = useState("");

  const cargar = useCallback(() => {
    controlador.listar({ estado: filtroEstado || undefined }).then(setDatos);
  }, [controlador, filtroEstado]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const incidencias = datos?.incidencias ?? [];
  const estados = datos?.estados ?? [
    { id: "pendiente", nombre: "Pendiente" },
    { id: "en_proceso", nombre: "En proceso" },
    { id: "atendida", nombre: "Atendida" },
  ];

  return (
    <main className={`${estilos.pagina} ancha`}>
      <h1>Administrar</h1>
      <MenuAdmin />

      <div className="chips chips-envueltos" role="group" aria-label="Filtrar incidencias por estado">
        <button
          type="button"
          className="chip"
          aria-pressed={filtroEstado === ""}
          onClick={() => setFiltroEstado("")}
        >
          Todas
        </button>
        {estados.map((e) => (
          <button
            key={e.id}
            type="button"
            className="chip"
            aria-pressed={filtroEstado === e.id}
            onClick={() => setFiltroEstado(e.id)}
          >
            {e.nombre}
          </button>
        ))}
      </div>

      {datos?.error ? (
        <p className={estilos.error}>{datos.error}</p>
      ) : !datos ? (
        <p className="suave">Cargando incidencias…</p>
      ) : incidencias.length === 0 ? (
        <p className={estilos.ayuda}>
          {filtroEstado ? "No hay incidencias en ese estado." : "Todavía no hay incidencias reportadas."}
        </p>
      ) : (
        <ul className={estilos.lista}>
          {incidencias.map((inc) => (
            <FilaIncidencia
              key={`${inc.id}-${inc.estado}-${inc.actualizadaEn ?? ""}`}
              incidencia={inc}
              estados={estados}
              alCambiar={cargar}
            />
          ))}
        </ul>
      )}
    </main>
  );
}
