"use client";
// @PANTALLA Admin Catálogo NRC (/admin/nrc) — cargar y revisar el catálogo de NRC de Ingeniería
// @HU-2.5 Cargar el catálogo de NRC · Samuel — Pantalla Administrar › Catálogo NRC
import { useCallback, useEffect, useMemo, useState } from "react";
import { NrcControlador } from "@/controladores/NrcControlador";
import MenuAdmin from "@/vistas/comunes/MenuAdmin";
import estilos from "@/estilos/formularios.module.css";

const EJEMPLO_CSV = [
  "NRC,Materia,Día,Inicio,Fin",
  "10421,Cálculo II,Lunes,08:00,10:00",
  "10421,Cálculo II,Miércoles,08:00,10:00",
  "10485,Física I,Martes,10:00,12:00",
].join("\n");

export default function PantallaCatalogoNrc() {
  const controlador = useMemo(() => new NrcControlador(), []);
  const [catalogo, setCatalogo] = useState(null);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(() => controlador.catalogo().then(setCatalogo), [controlador]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function leerArchivo(evento) {
    const archivo = evento.target.files?.[0];
    if (!archivo) return;
    setTexto(await archivo.text());
    setError(null);
    setExito(null);
  }

  async function alEnviar(evento) {
    evento.preventDefault();
    setError(null);
    setExito(null);
    setEnviando(true);
    try {
      const r = await controlador.cargarCatalogo(texto);
      if (r.interfaz === "MensajeDatosNoValidos") {
        setError(r.error);
        return;
      }
      setExito(r.mensaje);
      setCatalogo(r.catalogo ?? []);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className={`${estilos.pagina} ancha`}>
      <h1>Administrar</h1>
      <MenuAdmin />

      <form className={estilos.tarjeta} onSubmit={alEnviar} noValidate>
        <div className={estilos.encabezado}>
          <span className="suave" style={{ fontWeight: 600 }}>
            Cargar catálogo de Ingeniería (JSON o CSV)
          </span>
        </div>

        <label className={estilos.campo}>
          <span className={estilos.etiqueta}>Archivo (.csv o .json)</span>
          <input type="file" accept=".csv,.json,.txt" onChange={leerArchivo} />
        </label>

        <label className={estilos.campo}>
          <span className={estilos.etiqueta}>Contenido del catálogo</span>
          <textarea
            rows={7}
            placeholder={EJEMPLO_CSV}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <span className={estilos.ayuda}>
            CSV: columnas NRC,Materia,Día,Inicio,Fin. JSON: lista con nrc, materia y bloques. Reemplaza el catálogo vigente.
          </span>
        </label>

        {error && (
          <p className={estilos.error} role="alert">
            {error}
          </p>
        )}
        {exito && (
          <p className={estilos.exito} role="status">
            {exito}
          </p>
        )}

        <div className={estilos.campos}>
          <button type="submit" className={estilos.boton} disabled={enviando}>
            {enviando ? "Cargando…" : "Cargar catálogo"}
          </button>
          <button
            type="button"
            className={estilos.botonSecundario}
            onClick={() => {
              setTexto(EJEMPLO_CSV);
              setError(null);
              setExito(null);
            }}
          >
            Usar ejemplo CSV
          </button>
        </div>
      </form>

      <h2 className="suave" style={{ fontSize: 15, margin: "12px 0 6px" }}>
        Materias cargadas {catalogo ? `(${catalogo.length})` : ""}
      </h2>

      {catalogo && catalogo.length === 0 ? (
        <p className={estilos.ayuda}>Todavía no hay materias en el catálogo.</p>
      ) : (
        <ul className={estilos.lista}>
          {(catalogo ?? []).map((m) => (
            <li key={m.nrc} className={estilos.tarjeta}>
              <div className={estilos.encabezado}>
                <strong>
                  {m.nrc} · {m.materia}
                </strong>
                <span className="suave">{m.escuela}</span>
              </div>
              <p className={estilos.ayuda} style={{ margin: 0 }}>
                {m.horarioTexto || m.bloques?.map((b) => `${b.dia} ${b.inicio}–${b.fin}`).join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
