"use client";
// @PANTALLA Mapa › Lista «¿Dónde hay puesto?» al lado del mapa (en el celular, la hoja que sube desde abajo)
// @HU-4.2 Consultar el semáforo de ocupación · Aaron — Lista «¿Dónde hay puesto?» al lado del mapa
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Dice «Sin datos» en vez de la cifra y no la suma al total
// @HU-5.2 Ver los colores en vivo · German — «Actualizado hh:mm» y resalta el que cambió de color
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Muestra cuántos puestos para motos y movilidad reducida tiene cada uno

// Lista de "¿dónde hay puesto?" junto al mapa (HU 4.2): de un vistazo, cuántos puestos libres
// hay en el campus y en cada estacionamiento, del que tiene más al que tiene menos. Los
// cerrados van al final. Al tocar uno, el mapa vuela hasta él y muestra su tarjeta.
// En el celular es una hoja que sube desde abajo y se recoge (D-007).

import { useEffect, useRef, useState } from "react";
import { EstacionamientoControlador } from "@/controladores/EstacionamientoControlador";
import { ColoresSemaforo } from "@/vistas/comunes/ColoresSemaforo";
import { Formato } from "@/vistas/comunes/Formato";

const TEXTO_CONEXION = {
  conectando: "Conectando…",
  "en-vivo": "En vivo",
  reconectando: "Reconectando…",
  "sin-conexion": "Sin conexión",
};

// Hook que anima la cifra contando hasta el valor nuevo (como en Te Cambio);
// con «reducir movimiento» activado, salta directo al valor.
function useCifraAnimada(valor) {
  const [mostrado, setMostrado] = useState(valor);
  const anterior = useRef(valor);
  // Corre cada vez que cambia el valor: anima la cifra durante medio segundo con requestAnimationFrame.
  useEffect(() => {
    const desde = anterior.current;
    anterior.current = valor;
    if (desde === valor) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMostrado(valor);
      return;
    }
    const inicio = performance.now();
    let cuadro;
    // Dibuja un cuadro de la animación con una curva que frena al final.
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - inicio) / 500);
      setMostrado(Math.round(desde + (valor - desde) * (1 - (1 - t) ** 3)));
      if (t < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    // Cancela la animación si el valor cambia otra vez o el panel desaparece.
    return () => cancelAnimationFrame(cuadro);
  }, [valor]);
  return mostrado;
}

// @HU-4.2 Consultar el semáforo de ocupación · Aaron
// Muestra la lista «¿dónde hay puesto?» junto al mapa (en el celular, una hoja que sube desde abajo). HU 4.2.
// La usa MaquetaCampus; al tocar un estacionamiento avisa con onElegir.
export default function PanelPuestos({ estacionamientos, conexion, elegido, onElegir, actualizado = null, cambiaron = { ids: [] } }) {
  const [abierto, setAbierto] = useState(true);
  const resumen = EstacionamientoControlador.resumen(estacionamientos);
  const totalLibres = resumen.total;
  const total = useCifraAnimada(totalLibres);
  const lista = EstacionamientoControlador.ordenarPorLibres(estacionamientos);

  return (
    <aside
      className={`panel-puestos${abierto ? "" : " panel-cerrado"}`}
      aria-label="Puestos libres por estacionamiento"
    >
      <header className="panel-encabezado">
        <span className="panel-agarradera" aria-hidden="true" />
        <button
          type="button"
          className="panel-alternar"
          aria-expanded={abierto}
          aria-controls="lista-puestos"
          onClick={() => setAbierto((a) => !a)}
        >
          <span className="panel-total">
            <span className="cifra" aria-hidden="true">
              {estacionamientos.length ? total : "—"}
            </span>
            <span className="panel-total-texto" aria-live="polite">
              <span className="oculto-visual">{totalLibres} </span>
              {totalLibres === 1 ? "puesto libre" : "puestos libres"} en el campus
              {resumen.sinDatos > 0 && (
                <small className="panel-sin-datos">
                  {" "}· {resumen.sinDatos} sin datos
                </small>
              )}
            </span>
          </span>
          <span className="panel-flecha">{abierto ? "Ocultar" : "Ver lista"}</span>
        </button>
        <span className={`estado-conexion estado-${conexion}`}>
          <span className="punto" aria-hidden="true" /> {TEXTO_CONEXION[conexion]}
          {actualizado && <span className="suave"> · Actualizado {Formato.hora(actualizado)}</span>}
        </span>
      </header>

      <ol id="lista-puestos" className="panel-lista" hidden={!abierto}>
        {lista.map((e) => {
          const nivel = ColoresSemaforo.de(e);
          return (
            <li key={cambiaron.ids.includes(e.id) ? `${e.id}-${cambiaron.vez}` : e.id} className={cambiaron.ids.includes(e.id) ? "cambio-color" : undefined}>
              <button
                type="button"
                className="panel-item"
                aria-pressed={elegido === e.id}
                onClick={() => onElegir(e.id)}
              >
                <span className="panel-punto" style={{ background: nivel.color }} aria-hidden="true" />
                <span className="panel-nombre">
                  {e.etiqueta ?? e.nombre}
                  <small>
                    {ColoresSemaforo.sinDatos(e) ? Formato.sinDatos(e.sinDatos) : nivel.texto}
                    {e.soloProfesores ? " · Solo profesores" : ""}
                    {e.motos > 0 ? ` · ${e.motos} motos` : ""}
                    {e.movilidadReducida > 0 ? ` · ${e.movilidadReducida} mov. reducida` : ""}
                  </small>
                </span>
                <span className="panel-libres">
                  {ColoresSemaforo.sinDatos(e) ? (
                    "Sin datos"
                  ) : e.activo ? (
                    <>
                      <span className="cifra">{e.libres}</span> {e.libres === 1 ? "libre" : "libres"}
                    </>
                  ) : (
                    "Cerrado"
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
