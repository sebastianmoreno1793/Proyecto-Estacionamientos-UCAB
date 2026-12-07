"use client";
// @PANTALLA Perfil › Formulario «Agregar NRC» (horario automático desde el catálogo de Ingeniería)
// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Registra un NRC de 5 dígitos y muestra su horario automático
import { useActionState, useEffect, useMemo, useState } from "react";
import { NrcControlador } from "@/controladores/NrcControlador";
import MensajeDatosNoValidos from "@/vistas/comunes/MensajeDatosNoValidos";
import estilos from "@/estilos/formularios.module.css";

export default function FormularioNrc({
  abierto = false,
  catalogo = [],
  edificios = [],
  alRegistrar = () => {},
}) {
  const controlador = useMemo(() => new NrcControlador(), []);
  const [estado, accion, pendiente] = useActionState(
    (_anterior, formulario) => controlador.registrar(formulario),
    {},
  );
  const [codigoEscrito, setCodigoEscrito] = useState("");
  const [vistaPrevia, setVistaPrevia] = useState(null);

  useEffect(() => {
    if (estado.interfaz === "MensajeNrcRegistrado") {
      setCodigoEscrito("");
      setVistaPrevia(null);
      alRegistrar(estado.nrc);
    } else if (estado.valores?.nrc !== undefined) {
      setCodigoEscrito(estado.valores.nrc);
    }
  }, [estado, alRegistrar]);

  useEffect(() => {
    const limpio = codigoEscrito.trim();
    if (!/^\d{5}$/.test(limpio)) {
      setVistaPrevia(null);
      return;
    }
    const local = catalogo.find((m) => m.nrc === limpio);
    if (local) {
      setVistaPrevia(local);
      return;
    }
    let activo = true;
    controlador.buscarEnCatalogo(limpio).then((materia) => {
      if (activo) setVistaPrevia(materia);
    });
    return () => {
      activo = false;
    };
  }, [codigoEscrito, catalogo, controlador]);

  const valores = estado.valores ?? {};

  return (
    <details className="tarjeta-grande" open={abierto || Boolean(estado.error)}>
      <summary className="nombre-puesto" style={{ cursor: "pointer", listStyle: "none" }}>
        + Agregar NRC
      </summary>
      {/* noValidate apaga los avisos del navegador: los mensajes los da NrcValidador. */}
      <form action={accion} className={estilos.campos} style={{ marginTop: 12 }} noValidate>
        <label className={estilos.campo}>
          Código NRC (5 dígitos · Ingeniería)
          <input
            type="text"
            name="nrc"
            inputMode="numeric"
            list="catalogo-nrc-ingenieria"
            value={codigoEscrito}
            onChange={(e) => setCodigoEscrito(e.target.value)}
            placeholder="10421"
            maxLength={5}
            required
          />
          <datalist id="catalogo-nrc-ingenieria">
            {catalogo.map((m) => (
              <option key={m.nrc} value={m.nrc}>
                {m.materia} ({m.horarioTexto})
              </option>
            ))}
          </datalist>
        </label>

        {vistaPrevia ? (
          <div className={estilos.tarjeta} style={{ width: "100%", padding: 12 }}>
            <strong>{vistaPrevia.materia}</strong>
            <span className="suave">Horario automático: {vistaPrevia.horarioTexto}</span>
          </div>
        ) : (
          /^\d{5}$/.test(codigoEscrito.trim()) && (
            <p className="suave" style={{ width: "100%", margin: 0 }}>
              Ese NRC no aparece en el catálogo de Ingeniería.
            </p>
          )
        )}

        <label className={estilos.campo}>
          Edificio (opcional aquí)
          <select name="edificioId" defaultValue={valores.edificioId ?? ""}>
            <option value="">Elegir edificio después…</option>
            {edificios.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className={estilos.campo}>
          Aula (opcional aquí)
          <input
            type="text"
            name="aula"
            defaultValue={valores.aula ?? ""}
            placeholder="A-204"
            maxLength={20}
          />
        </label>

        <button type="submit" className="accion centrada" disabled={pendiente}>
          {pendiente ? "Registrando…" : "Guardar NRC"}
        </button>

        <div style={{ width: "100%" }}>
          <MensajeDatosNoValidos error={estado.error} />
        </div>
        {estado.interfaz === "MensajeNrcRegistrado" && (
          <p role="status" className={estilos.exito} style={{ width: "100%" }}>
            {estado.mensaje}
          </p>
        )}
      </form>
    </details>
  );
}
