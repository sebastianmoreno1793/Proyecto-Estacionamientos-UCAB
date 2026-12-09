"use client";
// @PANTALLA Reportar (/reportar) — conecta FormularioIncidencia con ListaIncidencias para refrescar al reportar
// @HU-9.1 Crear una incidencia · Sebastian
// @HU-9.3 Consultar el listado y el estado de las incidencias · Sebastian
import { useCallback, useState } from "react";
import FormularioIncidencia from "@/vistas/reportar/FormularioIncidencia";
import ListaIncidencias from "@/vistas/reportar/ListaIncidencias";

export default function PantallaReportar({ elegido = "" }) {
  const [recarga, setRecarga] = useState(0);
  const alReportar = useCallback(() => setRecarga((n) => n + 1), []);

  return (
    <>
      <FormularioIncidencia elegido={elegido} alReportar={alReportar} />
      <ListaIncidencias recarga={recarga} />
    </>
  );
}
