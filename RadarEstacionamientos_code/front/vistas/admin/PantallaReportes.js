"use client";
// @PANTALLA Admin Reportes (/admin/reportes) — gráficos de ocupación por hora y día y descarga en PDF/CSV
// @HU-10.2 Ver gráficos de ocupación por hora y día · Sebastian — Gráficos SVG de barras por hora (07:00–20:00) y por día
// @HU-10.3 Descargar reportes en PDF o CSV · Sebastian — Botones de descarga CSV y PDF con los filtros aplicados
import { useCallback, useEffect, useMemo, useState } from "react";
import { EstacionamientoControlador } from "@/controladores/EstacionamientoControlador";
import { ReporteControlador } from "@/controladores/ReporteControlador";
import MenuAdmin from "@/vistas/comunes/MenuAdmin";
import estilos from "@/estilos/formularios.module.css";

const DIAS = ["todos", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

function GraficoBarras({ titulo, datos, campoEtiqueta, color = "#0b6e4f" }) {
  const ancho = 580;
  const alto = 180;
  const margenIzq = 30;
  const margenInf = 34;
  const areaAncho = ancho - margenIzq - 12;
  const areaAlto = alto - margenInf - 16;
  const paso = datos.length ? areaAncho / datos.length : areaAncho;
  const barraAncho = Math.max(12, Math.min(42, paso * 0.62));

  return (
    <section className={estilos.tarjeta}>
      <div className={estilos.encabezado}>
        <strong style={{ fontSize: 15 }}>{titulo}</strong>
      </div>
      <svg
        viewBox={`0 0 ${ancho} ${alto}`}
        role="img"
        aria-label={titulo}
        style={{ width: "100%", height: "auto", display: "block" }}
      >
        <line x1={margenIzq} y1={16} x2={margenIzq} y2={16 + areaAlto} stroke="#d1d1d6" strokeWidth="1" />
        <line x1={margenIzq} y1={16 + areaAlto} x2={ancho - 12} y2={16 + areaAlto} stroke="#d1d1d6" strokeWidth="1" />
        {datos.map((d, i) => {
          const pct = Math.max(0, Math.min(100, d.ocupacionPromedio ?? 0));
          const h = (pct / 100) * areaAlto;
          const x = margenIzq + i * paso + (paso - barraAncho) / 2;
          const y = 16 + areaAlto - h;
          const etiqueta = String(d[campoEtiqueta] ?? "");
          return (
            <g key={etiqueta}>
              <rect x={x} y={y} width={barraAncho} height={Math.max(2, h)} rx="4" fill={color} opacity={0.9} />
              <text x={x + barraAncho / 2} y={Math.max(11, y - 4)} textAnchor="middle" fontSize="9" fill="#3a3a3c">
                {pct}%
              </text>
              <text x={x + barraAncho / 2} y={alto - 10} textAnchor="middle" fontSize="9" fill="#636366">
                {etiqueta.length > 6 ? etiqueta.slice(0, 3) : etiqueta}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}

export default function PantallaReportes() {
  const reporteCtrl = useMemo(() => new ReporteControlador(), []);
  const estCtrl = useMemo(() => new EstacionamientoControlador(), []);
  const [estacionamientos, setEstacionamientos] = useState([]);
  const [estacionamientoId, setEstacionamientoId] = useState("todos");
  const [dia, setDia] = useState("todos");
  const [reporte, setReporte] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    estCtrl.listar().then((r) => {
      if (r.ok) setEstacionamientos(r.estacionamientos);
    });
  }, [estCtrl]);

  const cargar = useCallback(() => {
    setError(null);
    reporteCtrl.consultar({ estacionamientoId, dia }).then((r) => {
      if (r.interfaz === "MensajeError") setError(r.error);
      else setReporte(r.reporte);
    });
  }, [reporteCtrl, estacionamientoId, dia]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const urlCsv = reporteCtrl.urlDescarga("csv", { estacionamientoId, dia }).url;
  const urlPdf = reporteCtrl.urlDescarga("pdf", { estacionamientoId, dia }).url;

  return (
    <main className={`${estilos.pagina} ancha`}>
      <h1>Administrar</h1>
      <MenuAdmin />

      <section className={estilos.tarjeta}>
        <div className={estilos.campos}>
          <label className={estilos.campo}>
            <span className={estilos.etiqueta}>Estacionamiento</span>
            <select value={estacionamientoId} onChange={(e) => setEstacionamientoId(e.target.value)}>
              <option value="todos">Todos los estacionamientos</option>
              {estacionamientos.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.etiqueta ?? e.nombre}
                </option>
              ))}
            </select>
          </label>

          <label className={estilos.campo}>
            <span className={estilos.etiqueta}>Día</span>
            <select value={dia} onChange={(e) => setDia(e.target.value)}>
              {DIAS.map((d) => (
                <option key={d} value={d}>
                  {d === "todos" ? "Todos los días" : d}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className={estilos.campos}>
          <a href={urlCsv} download className={estilos.boton} style={{ textAlign: "center", textDecoration: "none" }}>
            Descargar CSV
          </a>
          <a href={urlPdf} download className={estilos.botonSecundario} style={{ textAlign: "center", textDecoration: "none" }}>
            Descargar PDF
          </a>
        </div>
      </section>

      {error && (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      )}

      {reporte && (
        <>
          <section className={estilos.tarjeta}>
            <div className={estilos.campos}>
              <div>
                <span className="suave">Ocupación actual</span>
                <div className="cifra" style={{ fontSize: 22 }}>
                  {reporte.resumen.porcentajeActual}% ({reporte.resumen.ocupadosActuales}/{reporte.resumen.capacidadTotal})
                </div>
              </div>
              <div>
                <span className="suave">Movimientos filtrados</span>
                <div className="cifra" style={{ fontSize: 22 }}>
                  {reporte.resumen.movimientosRegistrados} ({reporte.resumen.entradas} E · {reporte.resumen.salidas} S)
                </div>
              </div>
              <div>
                <span className="suave">Hora pico / Día pico</span>
                <div className="cifra" style={{ fontSize: 20 }}>
                  {reporte.resumen.horaPico} · {reporte.resumen.diaPico}
                </div>
              </div>
            </div>
          </section>

          <GraficoBarras titulo="Ocupación estimada por hora (07:00 – 20:00)" datos={reporte.porHora} campoEtiqueta="hora" />
          <GraficoBarras titulo="Ocupación estimada por día" datos={reporte.porDia} campoEtiqueta="dia" color="#1c64f2" />

          <ul className={estilos.lista}>
            {reporte.porEstacionamiento.map((e) => (
              <li key={e.id} className={estilos.tarjeta}>
                <div className={estilos.encabezado}>
                  <strong>{e.nombre}</strong>
                  <span className="suave">{e.activo ? "Abierto" : "Cerrado"}</span>
                </div>
                <p className={estilos.ayuda} style={{ margin: 0 }}>
                  {e.ocupados}/{e.capacidad} ocupados ({e.porcentaje}%) · {e.libres} libres · {e.entradas} entradas · {e.salidas} salidas
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
