"use client";
// @PANTALLA Reportar › Listado de incidencias recientes y su estado actual
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian — Consulta para cualquier usuario con sesión
import { useCallback, useEffect, useMemo, useState } from "react";
import { IncidenciaControlador } from "@/controladores/IncidenciaControlador";
import { Formato } from "@/vistas/comunes/Formato";
import estilos from "@/estilos/formularios.module.css";

export default function ListaIncidencias({ recarga = 0 }) {
  const controlador = useMemo(() => new IncidenciaControlador(), []);
  const [datos, setDatos] = useState(null);
  const [filtroEstado, setFiltroEstado] = useState("");

  const cargar = useCallback(() => {
    controlador.listar({ estado: filtroEstado || undefined }).then(setDatos);
  }, [controlador, filtroEstado]);

  useEffect(() => {
    cargar();
  }, [cargar, recarga]);

  const incidencias = datos?.incidencias ?? [];
  const estados = datos?.estados ?? [
    { id: "pendiente", nombre: "Pendiente" },
    { id: "en_proceso", nombre: "En proceso" },
    { id: "atendida", nombre: "Atendida" },
  ];

  return (
    <section aria-labelledby="titulo-incidencias-recientes" className="formulario-ancho">
      <h2 id="titulo-incidencias-recientes">Incidencias reportadas</h2>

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
          {filtroEstado ? "No hay incidencias en ese estado." : "No hay incidencias reportadas por ahora."}
        </p>
      ) : (
        <ul className={estilos.lista}>
          {incidencias.map((inc) => (
            <li key={inc.id} className={estilos.tarjeta}>
              <div className={estilos.encabezado}>
                <h3>{inc.nombreTipo}</h3>
                <span className={estilos.marcas}>
                  <span className={estilos.etiqueta}>{inc.nombreEstado ?? inc.estado}</span>
                </span>
              </div>
              <p className={estilos.ayuda}>
                {inc.estacionamiento} · {Formato.fechaHora(inc.reportadaEn)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
