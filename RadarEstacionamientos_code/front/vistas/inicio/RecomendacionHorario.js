"use client";
// @HU-7.1 Tomar en cuenta el horario de clases · Manuel — Tarjeta en Inicio con recomendación según la próxima clase de hoy

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SugerenciaControlador } from "@/controladores/SugerenciaControlador";
import { Formato } from "@/vistas/comunes/Formato";
import estilos from "./recomendacionHorario.module.css";

export default function RecomendacionHorario() {
  const controlador = useMemo(() => new SugerenciaControlador(), []);
  const [resultado, setResultado] = useState({ cargando: true });

  useEffect(() => {
    let activo = true;
    controlador.sugerirPorHorario().then((r) => {
      if (!activo) return;
      setResultado(r.interfaz === "MensajeSugerenciaHorario"
        ? { sugerencia: r.sugerencia }
        : { error: r.error });
    });
    return () => {
      activo = false;
    };
  }, [controlador]);

  const recomendacion = resultado.sugerencia;
  const clase = recomendacion?.clase;

  return (
    <section className={estilos.panel} aria-live="polite" aria-busy={resultado.cargando}>
      <h2 className={estilos.titulo}>Recomendación según tu horario</h2>
      {resultado.cargando && <p className={estilos.mensaje}>Buscando tu próxima clase…</p>}
      {resultado.error && <p className={estilos.mensaje} role="status">{resultado.error}</p>}

      {recomendacion && (
        <>
          <p className={estilos.detalle}>
            {clase.enCurso
              ? "Clase en curso"
              : clase.porEmpezar
                ? `Tu clase comienza en ${clase.minutosParaEmpezar} min`
                : `Tu próxima clase es hoy, ${clase.inicio}–${clase.fin}`}
          </p>
          <p className={estilos.clase}>
            {clase.materia} · {clase.edificioNombre ?? recomendacion.edificio.nombre}
            {clase.aula ? ` · Aula ${clase.aula}` : ""}
          </p>
          {recomendacion.sugerido.soloProfesores && (
            <span className={estilos.distintivoDocente}>Puesto exclusivo para docentes</span>
          )}
          <Link
            href={`/mapa?estacionamiento=${encodeURIComponent(recomendacion.sugerido.id)}`}
            className={estilos.estacionamiento}
          >
            <strong>Entra a {recomendacion.sugerido.nombre}</strong>
            <span>{Formato.distancia(recomendacion.sugerido.distancia)} del edificio · {Formato.libres(recomendacion.sugerido.libres)}</span>
          </Link>
          {recomendacion.fallbackDocente && (
            <p className={estilos.avisoFallback} role="status">
              No hay puestos docentes disponibles; esta es la opción general más cercana.
            </p>
          )}
        </>
      )}
    </section>
  );
}
