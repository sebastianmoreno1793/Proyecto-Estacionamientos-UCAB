"use client";
// @PANTALLA Admin Puestos › Formulario «Crear un estacionamiento»
// @HU-5.5 Crear y eliminar un estacionamiento · German — Formulario para crear un estacionamiento nuevo

// HU 5.5 · El administrador crea un estacionamiento: nombre, capacidad, si es solo de profesores,
// puestos para motos y movilidad reducida (HU 6.3) y, si quiere, su contorno en el mapa.
import { useActionState, useEffect, useMemo } from "react";
import { EstacionamientoControlador } from "@/controladores/EstacionamientoControlador";
import { CapacidadValidador } from "@/validadores/CapacidadValidador";
import estilos from "@/estilos/formularios.module.css";

// @HU-5.5 Crear y eliminar un estacionamiento · German
// Lo envía a EstacionamientoControlador.crear() (valida con NuevoEstacionamientoValidador y hace fetch POST). [fetch]
// El back avisa por el canal en vivo (ESTACIONAMIENTO_NUEVO) y el mapa lo muestra sin recargar.
export default function NuevoEstacionamiento({ alCrear = () => {} }) {
  const controlador = useMemo(() => new EstacionamientoControlador(), []);
  const [estado, accion, pendiente] = useActionState((_anterior, formulario) => controlador.crear(formulario), {});
  const v = estado.valores ?? {};

  useEffect(() => {
    if (estado.interfaz === "MensajeHecho") alCrear();
  }, [estado, alCrear]);

  return (
    <details className={estilos.tarjeta}>
      <summary>
        <h2 style={{ display: "inline" }}>Crear un estacionamiento</h2>
      </summary>
      {/* La key cambia al crear, así el formulario queda vacío. noValidate: los mensajes los da NuevoEstacionamientoValidador. */}
      <form key={estado.estacionamiento?.id ?? "nuevo"} action={accion} className={estilos.campos} noValidate>
        <label className={estilos.campo}>
          Nombre
          <input type="text" name="nombre" defaultValue={v.nombre ?? ""} maxLength={60} placeholder="Estacionamiento Norte" />
        </label>
        <label className={estilos.campo}>
          Capacidad (puestos)
          <input type="number" name="capacidad" defaultValue={v.capacidad ?? ""} min={1} max={CapacidadValidador.CAPACIDAD_MAXIMA} />
        </label>
        <label className={estilos.campo}>
          Puestos para motos
          <input type="number" name="motos" defaultValue={v.motos ?? "0"} min={0} />
        </label>
        <label className={estilos.campo}>
          Puestos para movilidad reducida
          <input type="number" name="movilidadReducida" defaultValue={v.movilidadReducida ?? "0"} min={0} />
        </label>
        <label className={estilos.casilla}>
          <input type="checkbox" name="soloProfesores" defaultChecked={v.soloProfesores === "on"} />
          Solo profesores
        </label>
        <label className={`${estilos.campo} ${estilos.campoAncho}`}>
          Contorno en el mapa (opcional): un punto por línea, «latitud, longitud»
          <textarea name="poligono" rows={4} defaultValue={v.poligono ?? ""} placeholder={"10.4651, -66.9760\n10.4651, -66.9755\n10.4647, -66.9755\n10.4647, -66.9760"} />
        </label>
        <button type="submit" className={estilos.boton} disabled={pendiente}>
          {pendiente ? "Creando…" : "Crear"}
        </button>
      </form>
      <p aria-live="polite" className={estado.error ? estilos.error : estilos.exito}>
        {estado.error ?? estado.mensaje}
      </p>
    </details>
  );
}
