"use client";
// @PANTALLA Mapa › Tarjeta del estacionamiento elegido con «Reportar un problema aquí»
// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Botón para guardar o quitar el estacionamiento favorito desde la tarjeta
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Avisa que los libres pueden no ser ciertos y desde cuándo
// @HU-9.1 Crear una incidencia · Sebastian — Tarjeta del estacionamiento con el botón «Reportar un problema aquí»

// Tarjeta del estacionamiento elegido: flota sobre el mapa (DESIGN.md › Mapa, D-007).
// Nombre, nivel del semáforo en texto y tres datos en columnas; debajo, una sola acción.

import Link from "next/link";
import { ColoresSemaforo } from "@/vistas/comunes/ColoresSemaforo";
import { Icono } from "@/vistas/comunes/Iconos";
import { Formato } from "@/vistas/comunes/Formato";

// @HU-9.1 Crear una incidencia · Sebastian
// Muestra la tarjeta del estacionamiento elegido sobre el mapa: nivel, libres, ocupación y capacidad.
// La usa MaquetaCampus; «Cerrar» llama a onCerrar y el enlace lleva a /reportar con ese estacionamiento.
export default function TarjetaEstacionamiento({ estacionamiento: e, onCerrar, esFavorito = false, onAlternarFavorito, errorFavorito = null }) {
  const nivel = ColoresSemaforo.de(e);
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
