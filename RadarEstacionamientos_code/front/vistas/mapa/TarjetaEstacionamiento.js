"use client";
// @PANTALLA Mapa › Tarjeta del estacionamiento elegido con «Reportar un problema aquí»
// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Botón para guardar o quitar el estacionamiento favorito desde la tarjeta
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Avisa que los libres pueden no ser ciertos y desde cuándo
// @HU-9.1 Crear una incidencia · Sebastian — Tarjeta del estacionamiento con el botón «Reportar un problema aquí»
// @HU-5.3 Ver el detalle de cada estacionamiento · German — La tarjeta trae el detalle: puestos especiales, último movimiento, entradas y salidas de hoy e incidencias pendientes

// Tarjeta del estacionamiento elegido: flota sobre el mapa (DESIGN.md › Mapa, D-007).
// Nombre, nivel del semáforo en texto y tres datos en columnas; debajo, una sola acción.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { EstacionamientoControlador } from "@/controladores/EstacionamientoControlador";
import { Formato } from "@/vistas/comunes/Formato";
import { ColoresSemaforo } from "@/vistas/comunes/ColoresSemaforo";
import { Icono } from "@/vistas/comunes/Iconos";

// @HU-9.1 Crear una incidencia · Sebastian
// Muestra la tarjeta del estacionamiento elegido sobre el mapa: nivel, libres, ocupación y capacidad.
// La usa MaquetaCampus; «Cerrar» llama a onCerrar y el enlace lleva a /reportar con ese estacionamiento.
export default function TarjetaEstacionamiento({ estacionamiento: e, onCerrar, esFavorito = false, onAlternarFavorito, errorFavorito = null }) {
  const nivel = ColoresSemaforo.de(e);
  // @HU-5.3 Ver el detalle de cada estacionamiento · German
  // Pide el detalle (fetch GET /api/estacionamientos/:id) al abrir la tarjeta y cada vez que entra o sale un carro. [fetch]
  const controlador = useMemo(() => new EstacionamientoControlador(), []);
  const [detalle, setDetalle] = useState(null);
  useEffect(() => {
    let vigente = true;
    controlador.detalle(e.id).then((r) => vigente && setDetalle(r.interfaz === "MensajeDetalle" ? r.estacionamiento : null));
    return () => {
      vigente = false;
    };
  }, [controlador, e.id, e.ocupados, e.activo]);
  return (
    <section className="tarjeta-estacionamiento" aria-labelledby="tarjeta-titulo" aria-live="polite">
      <div className="tarjeta-cabecera">
        <div>
          <h2 id="tarjeta-titulo">{e.etiqueta ?? e.nombre}</h2>
          <p className="nivel">
            <span style={{ background: nivel.color }} aria-hidden="true" />
            {nivel.texto}
            {e.soloProfesores ? " · Solo profesores" : ""}
            {e.pisos ? ` · ${e.pisos} pisos` : ""}
          </p>
        </div>
        <button type="button" className="boton-texto" onClick={onCerrar}>
          Cerrar
        </button>
      </div>

      {ColoresSemaforo.sinDatos(e) && (
        <p className="tarjeta-sin-datos" role="status">
          <strong>{Formato.sinDatos(e.sinDatos)}.</strong> Las cifras de abajo son las últimas que llegaron y pueden
          no ser ciertas.
          {e.sinDatos.ultimoAviso ? ` Último aviso: ${Formato.fechaHora(e.sinDatos.ultimoAviso)}.` : ""}
        </p>
      )}
      {e.activo ? (
        <>
          <dl className={`tarjeta-datos${ColoresSemaforo.sinDatos(e) ? " datos-dudosos" : ""}`}>
            <div>
              <dt>Libres</dt>
              <dd className="cifra">{e.libres}</dd>
            </div>
            <div>
              <dt>Ocupación</dt>
              <dd className="cifra">{e.porcentaje} %</dd>
            </div>
            <div>
              <dt>Capacidad</dt>
              <dd className="cifra">{e.capacidad}</dd>
            </div>
          </dl>
          {/* @HU-5.3 Ver el detalle de cada estacionamiento · German */}
          {detalle && (
            <dl className="tarjeta-detalle">
              <div>
                <dt>Puestos especiales</dt>
                <dd>
                  {detalle.motos} para motos · {detalle.movilidadReducida} para movilidad reducida
                </dd>
              </div>
              <div>
                <dt>Hoy</dt>
                <dd>
                  {detalle.entradasHoy} {detalle.entradasHoy === 1 ? "entrada" : "entradas"} · {detalle.salidasHoy} {detalle.salidasHoy === 1 ? "salida" : "salidas"}
                </dd>
              </div>
              <div>
                <dt>Último movimiento</dt>
                <dd>{detalle.ultimoMovimiento ? `${detalle.ultimoMovimiento.tipo === "ENTRADA" ? "Entró" : "Salió"} un carro · ${Formato.fechaHora(detalle.ultimoMovimiento.hora)}` : "Ninguno todavía"}</dd>
              </div>
              {detalle.incidenciasPendientes > 0 && (
                <div>
                  <dt>Incidencias</dt>
                  <dd>
                    {detalle.incidenciasPendientes} {detalle.incidenciasPendientes === 1 ? "pendiente" : "pendientes"}
                  </dd>
                </div>
              )}
            </dl>
          )}
          {/* @HU-9.1 Crear una incidencia · Sebastian — abre Reportar con este estacionamiento ya elegido */}
          <Link href={`/reportar?estacionamiento=${encodeURIComponent(e.id)}`} className="boton-secundario">
            <Icono nombre="reportar" />
            &nbsp;Reportar un problema aquí
          </Link>
        </>
      ) : (
        <p className="nivel">Planta Física lo cerró por ahora. Busca otro en la lista.</p>
      )}
      {onAlternarFavorito && (
        <button
          type="button"
          className="boton-secundario"
          aria-pressed={esFavorito}
          onClick={() => onAlternarFavorito(e.id, esFavorito)}
          style={{ marginTop: 8 }}
        >
          <Icono nombre="estrella" />
          &nbsp;{esFavorito ? "Quitar de favoritos" : "Marcar como favorito"}
        </button>
      )}
      {errorFavorito && <p className="nivel" role="alert">{errorFavorito}</p>}
    </section>
  );
}
