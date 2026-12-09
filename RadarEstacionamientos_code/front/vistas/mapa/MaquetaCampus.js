"use client";
// @PANTALLA Mapa › Maqueta del campus: la imagen con cada estacionamiento, sus libres y su estado
// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Carga favoritos del usuario y permite marcarlos/quitarlos desde el mapa
// @HU-5.1 Consultar los estacionamientos en el mapa del campus · German — Dibuja el mapa con el nombre de cada estacionamiento
// @HU-4.2 Consultar el semáforo de ocupación · Aaron — En el mapa, muestra libres y el estado en texto
// @HU-4.3 Actualizar el mapa al instante · Aaron — Aplica cada cambio del canal en vivo sin recargar y se pone al día al volver
// @HU-4.4 Ver qué estacionamientos no tienen datos · Aaron — Pinta «Sin datos» (gris punteado) en vez de verde o rojo
// @HU-5.2 Ver los colores en vivo · German — El color cambia al momento, se resalta el que cambió y dice a qué hora se actualizó
// @HU-5.5 Crear y eliminar un estacionamiento · German — Un estacionamiento creado aparece (y uno eliminado desaparece) sin recargar
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — Filtro «Motos» / «Movilidad reducida»

// Maqueta del Campus Montalbán vista desde arriba (D-007 › Maqueta) con el semáforo de dos
// estados encima (HU 4.2, D-009), en vivo (base de la HU 4.3).
//
// La imagen (`public/maqueta/campus.jpg`) y dónde cae cada estacionamiento en ella
// (`back/datos/basedatos/datos_iniciales/maqueta.json`) salen del render de la maqueta 3D del simulador (página /maqueta).
// Aquí no se dibuja el campus: se pinta el estado de cada estacionamiento sobre la imagen.
// Los datos llegan por la API pública y el canal en vivo, el mismo camino de la maqueta 3D (D-006).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MAQUETA from "@/public/maqueta/maqueta.json";
import { EstacionamientoControlador } from "@/controladores/EstacionamientoControlador";
import { FavoritoControlador } from "@/controladores/FavoritoControlador";
import { ColoresSemaforo } from "@/vistas/comunes/ColoresSemaforo";
import { Formato } from "@/vistas/comunes/Formato";
import PanelPuestos from "@/vistas/mapa/PanelPuestos";
import TarjetaEstacionamiento from "@/vistas/mapa/TarjetaEstacionamiento";
import { Encuadre } from "@/vistas/mapa/Encuadre";
import { ProyeccionMaqueta } from "@/vistas/mapa/ProyeccionMaqueta";

const { ancho: ANCHO, alto: ALTO } = MAQUETA;
const PROYECCION = new Map(MAQUETA.estacionamientos.map((e) => [e.id, e]));
// Caja de todo el campus (estacionamientos y edificios) con 30 px de aire alrededor.
const CAJA_CAMPUS = Encuadre.conAire(
  Encuadre.cajaDe([...MAQUETA.estacionamientos.flatMap((e) => e.puntos), ...MAQUETA.edificios.map((e) => e.punto)]),
  30,
);

// @HU-5.1 Consultar los estacionamientos en el mapa del campus · German
// @HU-4.2 Consultar el semáforo de ocupación · Aaron
// Muestra la maqueta del campus en /mapa con el semáforo de cada estacionamiento, en vivo. HU 4.2 y HU 4.3.
// Permite arrastrar, pellizcar y acercar; al tocar un estacionamiento muestra su tarjeta.
export default function MaquetaCampus() {
  const zona = useRef(null);
  const [estacionamientos, setEstacionamientos] = useState(null);
  const [conexion, setConexion] = useState("conectando");
  const [error, setError] = useState(null);
  const [elegido, setElegido] = useState(null);
  // Lee ?estacionamiento=<id> de la dirección (viene de «Ver en el mapa», HU 7.2) y lo deja elegido.
  // Corre una sola vez, al abrir el mapa.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("estacionamiento");
    if (id) setElegido(id);
  }, []);
  const [latiendo, setLatiendo] = useState(null);
  const [vista, setVista] = useState(null); // { x, y, s }
  const [animar, setAnimar] = useState(false);
  const [area, setArea] = useState(null); // { ancho, alto, tapado }
  const arrastre = useRef({ punteros: new Map(), movido: 0 });
  const hayDatos = estacionamientos !== null;
  // @HU-5.2 · German — los que acaban de cambiar de color (se resaltan) y la hora del último cambio.
  const [cambiaron, setCambiaron] = useState({ ids: [], vez: 0 });
  const [actualizado, setActualizado] = useState(null);
  // @HU-6.3 · German — null (todos), "motos" o "movilidad".
  const [necesidad, setNecesidad] = useState(null);

  // EstacionamientoControlador: pide la ocupación (fetch GET /api/estacionamientos) y escucha el canal en vivo.
  const controlador = useMemo(() => new EstacionamientoControlador(), []);
  const favoritoCtrl = useMemo(() => new FavoritoControlador(), []);
  const [favoritos, setFavoritos] = useState([]);
  const [errorFavorito, setErrorFavorito] = useState(null);

  const cargarFavoritos = useCallback(() => favoritoCtrl.listar().then(setFavoritos), [favoritoCtrl]);
  const idsFavoritos = useMemo(() => new Set(favoritos.map((f) => f.estacionamientoId)), [favoritos]);

  const alternarFavorito = useCallback(
    async (estacionamientoId, yaEs) => {
      setErrorFavorito(null);
      const respuesta = await favoritoCtrl.alternar(estacionamientoId, yaEs);
      if (respuesta?.interfaz === "MensajeDatosNoValidos" || respuesta?.error) {
        setErrorFavorito(respuesta.error ?? "No se pudo actualizar el favorito.");
        return;
      }
      await cargarFavoritos();
    },
    [favoritoCtrl, cargarFavoritos],
  );

  // Pide la ocupación al back; si falla, guarda un error. [fetch]
  const cargar = useCallback(async () => {
    // @FETCH Mapa › GET /api/estacionamientos — pide los puestos libres para pintar cada estacionamiento en el mapa
    const r = await controlador.listar();
    if (!r.ok) return setError("No se pudo cargar el mapa");
    setEstacionamientos(r.estacionamientos);
    setActualizado(new Date().toISOString());
    setError(null);
  }, [controlador]);

  useEffect(() => {
    cargarFavoritos();
  }, [cargarFavoritos]);

  // 1) Carga los datos iniciales y abre el canal en vivo /api/eventos; corre al montar.
  // Actualiza un estacionamiento con AVISO o ESTACIONAMIENTO, y todos con REINICIO. [en-vivo]
  useEffect(() => {
    cargar();
    let huboCorte = false;
    // @FETCH Mapa › canal en vivo /api/eventos (EventSource) — se queda escuchando y cambia el color del estacionamiento al momento
    const dejarDeEscuchar = controlador.escucharCambios(
      // Aplica cada cambio que llega por el canal sin volver a pedir toda la lista. [en-vivo]
      // @HU-5.2 · German — también llegan ESTACIONAMIENTO_NUEVO y ESTACIONAMIENTO_ELIMINADO (HU 5.5).
      (mensaje) => {
        setEstacionamientos((lista) => {
          if (!lista) return lista;
          const nueva = EstacionamientoControlador.aplicarCambio(lista, mensaje);
          const ids = EstacionamientoControlador.cambiosDeColor(lista, nueva);
          if (ids.length) setCambiaron({ ids, vez: Date.now() });
          return nueva;
        });
        if (mensaje.clase === "AVISO") setLatiendo({ id: mensaje.estacionamiento.id, vez: Date.now() });
        if (mensaje.clase === "ESTACIONAMIENTO_ELIMINADO") setElegido((e) => (e === mensaje.id ? null : e));
        setActualizado(mensaje.hora ?? new Date().toISOString());
      },
      {
        // HU 4.3: al volver a la pestaña (o desbloquear el celular) se pide todo otra vez, porque el
        // navegador pudo haber dormido el canal sin avisar y perderse cambios. [en-vivo]
        alVolver: cargar,
        // Marca la conexión «En vivo» y, si venía de un corte, recarga todo (pudo haber cambios). [en-vivo]
        alConectar: () => {
          setConexion("en-vivo");
          if (huboCorte) cargar();
          huboCorte = false;
        },
        // Marca «Reconectando…» o «Sin conexión» cuando se cae el canal. [en-vivo]
        alCortarse: () => {
          huboCorte = true;
          setConexion(navigator.onLine ? "reconectando" : "sin-conexion");
        },
      },
    );
    // Marca «Sin conexión» cuando el navegador pierde la red.
    const sinRed = () => setConexion("sin-conexion");
    window.addEventListener("offline", sinRed);
    // Al salir del mapa, cierra el canal en vivo y deja de escuchar la red. [en-vivo]
    return () => {
      dejarDeEscuchar();
      window.removeEventListener("offline", sinRed);
    };
  }, [cargar, controlador]);

  // Si hubo un error al cargar, reintenta a los 5 segundos; corre cada vez que cambia el error.
  useEffect(() => {
    if (!error) return;
    const reintento = setTimeout(cargar, 5000);
    // Cancela el reintento pendiente si el error cambia o se sale del mapa.
    return () => clearTimeout(reintento);
  }, [error, cargar]);

  // 2) Mide el área visible del mapa (en el celular, la hoja de la lista tapa la parte de abajo).
  // Corre cuando llegan los primeros datos y vuelve a medir si cambia el tamaño o se abre la hoja.
  useEffect(() => {
    const elemento = zona.current;
    if (!elemento) return;
    // Guarda el ancho y el alto del mapa y cuánto lo tapa la hoja de la lista.
    const medir = () => {
      const hoja = elemento.closest(".mapa-contenedor")?.querySelector(".panel-puestos");
      const tapado = window.innerWidth < 768 && hoja && !hoja.classList.contains("panel-cerrado") ? hoja.offsetHeight : 0;
      setArea({ ancho: elemento.clientWidth, alto: elemento.clientHeight, tapado });
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    const hoja = elemento.closest(".mapa-contenedor")?.querySelector(".panel-puestos");
    if (hoja) observador.observe(hoja);
    const cambios = new MutationObserver(medir);
    if (hoja) cambios.observe(hoja, { attributes: true, attributeFilter: ["class"] });
    // Deja de observar los tamaños al salir del mapa.
    return () => {
      observador.disconnect();
      cambios.disconnect();
    };
  }, [hayDatos]);

  // Encuadra todo el campus con animación (botón «Ver todo»).
  const verTodo = useCallback(() => {
    if (!area) return;
    setAnimar(true);
    setVista(Encuadre.de(CAJA_CAMPUS, area));
  }, [area]);

  // Encuadra de nuevo al cambiar el área (girar el celular, abrir o recoger la hoja) o el elegido:
  // acerca al estacionamiento elegido o muestra todo el campus.
  useEffect(() => {
    if (!area) return;
    const est = elegido && estacionamientos?.find((e) => e.id === elegido);
    const proyeccion = elegido && (PROYECCION.get(elegido) ?? (est && proyeccionDe(est)));
    if (proyeccion) {
      setVista(Encuadre.de(Encuadre.conAire(Encuadre.cajaDe(proyeccion.puntos), 140), { ...area, tapado: area.ancho < 768 ? 230 : 0 }));
    } else {
      setVista(Encuadre.de(CAJA_CAMPUS, area));
    }
    setAnimar(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, elegido]);

  // ---------- Arrastrar, pellizcar y la rueda ----------
  // Acerca o aleja la vista por un factor, dejando fijo el punto (cx, cy) bajo el dedo o el ratón.
  const ajustarZoom = useCallback((factor, cx, cy) => {
    setAnimar(false);
    setVista((v) => {
      if (!v || !area) return v;
      const minimo = Encuadre.de(CAJA_CAMPUS, area).s * 0.85;
      const s = Math.min(Encuadre.ESCALA_MAXIMA, Math.max(minimo, v.s * factor));
      const k = s / v.s;
      return { s, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
    });
  }, [area]);

  // Anota el dedo o el ratón que empieza a tocar la maqueta.
  const alPresionar = (e) => {
    arrastre.current.punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (arrastre.current.punteros.size === 1) arrastre.current.movido = 0;
  };
  // Mueve la vista con un dedo (arrastrar) o hace zoom con dos dedos (pellizcar).
  const alMover = (e) => {
    const punteros = arrastre.current.punteros;
    const anterior = punteros.get(e.pointerId);
    if (!anterior) return;
    const actual = { x: e.clientX, y: e.clientY };
    if (punteros.size === 1) {
      const dx = actual.x - anterior.x;
      const dy = actual.y - anterior.y;
      arrastre.current.movido += Math.abs(dx) + Math.abs(dy);
      setAnimar(false);
      setVista((v) => v && { ...v, x: v.x + dx, y: v.y + dy });
    } else if (punteros.size === 2) {
      const [otroId] = [...punteros.keys()].filter((id) => id !== e.pointerId);
      const otro = punteros.get(otroId);
      const antes = Math.hypot(anterior.x - otro.x, anterior.y - otro.y);
      const ahora = Math.hypot(actual.x - otro.x, actual.y - otro.y);
      const caja = zona.current.getBoundingClientRect();
      if (antes > 0) ajustarZoom(ahora / antes, (actual.x + otro.x) / 2 - caja.left, (actual.y + otro.y) / 2 - caja.top);
      arrastre.current.movido += 10;
    }
    punteros.set(e.pointerId, actual);
  };
  // Olvida el dedo o el ratón que se levantó.
  const alSoltar = (e) => arrastre.current.punteros.delete(e.pointerId);
  // Dice si fue un toque (se movió menos de 8 px) y no un arrastre.
  const fueToque = () => arrastre.current.movido < 8;

  // Escucha la rueda del ratón para acercar o alejar; corre al montar y si cambia ajustarZoom.
  useEffect(() => {
    const elemento = zona.current;
    if (!elemento) return;
    // Convierte el giro de la rueda en zoom alrededor del puntero.
    const rueda = (e) => {
      e.preventDefault();
      const caja = elemento.getBoundingClientRect();
      ajustarZoom(Math.exp(-e.deltaY * 0.0015), e.clientX - caja.left, e.clientY - caja.top);
    };
    elemento.addEventListener("wheel", rueda, { passive: false });
    // Deja de escuchar la rueda al salir del mapa.
    return () => elemento.removeEventListener("wheel", rueda);
  }, [ajustarZoom]);

  // Deja elegido un estacionamiento (desde la maqueta o desde la lista).
  const elegir = useCallback((id) => setElegido(id), []);

  // ---------- Dibujo ----------
  const fueraDeVivo = conexion !== "en-vivo" && hayDatos;
  const detalle = vista && area ? vista.s >= Encuadre.de(CAJA_CAMPUS, area).s * 1.7 : false;
  const seleccionado = estacionamientos?.find((e) => e.id === elegido) ?? null;
  // @HU-5.5 · German — Los que no están en maqueta.json (creados después) se ubican con ProyeccionMaqueta,
  // calculada con las esquinas de los que sí están.
  const proyeccionNueva = useMemo(
    () => new ProyeccionMaqueta((estacionamientos ?? []).map((e) => ({ ...e, puntos: PROYECCION.get(e.id)?.puntos }))),
    // Solo depende de qué estacionamientos hay, no de sus libres.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [(estacionamientos ?? []).map((e) => e.id).join()],
  );
  const proyeccionDe = useCallback((e) => PROYECCION.get(e.id) ?? proyeccionNueva.proyectar(e.poligono), [proyeccionNueva]);
  // @HU-6.3 · German — con un filtro, solo se ven los que tienen ese tipo de puesto.
  const visibles = useMemo(() => EstacionamientoControlador.filtrarPorNecesidad(estacionamientos ?? [], necesidad), [estacionamientos, necesidad]);
  // Junta cada estacionamiento con su polígono en la imagen; se recalcula solo si cambian los datos.
  const poligonos = useMemo(
    () => visibles.map((e) => ({ est: e, proyeccion: proyeccionDe(e) })).filter((p) => p.proyeccion),
    [visibles, proyeccionDe],
  );

  return (
    <div className={`mapa-contenedor${seleccionado ? " con-tarjeta" : ""}`}>
      <div className="mapa-zona">
        <div
          ref={zona}
          className={`maqueta${fueraDeVivo ? " datos-viejos" : ""}`}
          role="region"
          aria-label="Maqueta del Campus Montalbán con los estacionamientos y si hay puesto"
          onPointerDown={alPresionar}
          onPointerMove={alMover}
          onPointerUp={alSoltar}
          onPointerCancel={alSoltar}
          onPointerLeave={alSoltar}
          onClick={(e) => {
            if (fueToque() && e.target === e.currentTarget) setElegido(null);
          }}
        >
          {vista && (
            <div
              className={`maqueta-lienzo${animar ? " animada" : ""}`}
              style={{ width: ANCHO, height: ALTO, transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.s})` }}
              onClick={(e) => {
                if (fueToque() && (e.target === e.currentTarget || e.target.tagName === "IMG")) setElegido(null);
              }}
            >
              <img src="/maqueta/campus.jpg" alt="" width={ANCHO} height={ALTO} draggable={false} />
              <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} width={ANCHO} height={ALTO} aria-hidden="true">
                {poligonos.map(({ est, proyeccion }) => {
                  const nivel = ColoresSemaforo.de(est);
                  const clases = ["zona-estacionamiento"];
                  if (est.id === elegido) clases.push("elegida");
                  if (latiendo?.id === est.id) clases.push("latido");
                  const cambioColor = cambiaron.ids.includes(est.id); // @HU-5.2 · German
                  if (cambioColor) clases.push("cambio-color");
                  if (ColoresSemaforo.sinDatos(est)) clases.push("sin-datos");
                  return (
                    <polygon
                      key={`${est.id}${latiendo?.id === est.id ? `-${latiendo.vez}` : ""}${cambioColor ? `-c${cambiaron.vez}` : ""}`}
                      className={clases.join(" ")}
                      points={proyeccion.puntos.map((p) => p.join(",")).join(" ")}
                      style={{ "--relleno": nivel.relleno, "--borde": nivel.color }}
                      strokeDasharray={est.soloProfesores ? "10 7" : undefined}
                      onClick={() => fueToque() && elegir(est.id)}
                    />
                  );
                })}
              </svg>
              {detalle &&
                MAQUETA.edificios.map((e) => (
                  <span key={e.id} className="rotulo-edificio" style={{ left: e.punto[0], top: e.punto[1], "--escala": 1 / vista.s }}>
                    {e.nombre}
                  </span>
                ))}
              {poligonos.map(({ est, proyeccion }) => {
                const nivel = ColoresSemaforo.de(est);
                return (
                  <button
                    key={est.id}
                    type="button"
                    className={`pildora${detalle ? "" : " compacta"}${est.id === elegido ? " elegida" : ""}`}
                    style={{ left: proyeccion.etiqueta[0], top: proyeccion.etiqueta[1], "--color": nivel.color, "--escala": 1 / vista.s }}
                    onClick={() => fueToque() && elegir(est.id)}
                    aria-label={`${est.etiqueta ?? est.nombre}: ${nivel.texto}${
                      ColoresSemaforo.sinDatos(est) ? `, ${Formato.sinDatos(est.sinDatos)}` : est.activo ? `, ${Formato.libres(est.libres)}` : ""
                    }`}
                  >
                    {/* Siempre, desde que se abre el mapa: el nombre (HU 5.1 CA1) y debajo los libres con
                        el estado en texto (HU 4.2). Un cerrado dice solo «Cerrado». De lejos, la letra es más chica. */}
                    <span className="pildora-nombre">{est.etiqueta ?? est.nombre}</span>
                    <span className="pildora-estado">
                      {ColoresSemaforo.sinDatos(est) ? (
                        // HU 4.4: sin cifra, para que nadie la tome como cierta.
                        nivel.texto
                      ) : est.activo ? (
                        <>
                          <b>{est.libres}</b> {est.libres === 1 ? "libre" : "libres"} · {nivel.texto}
                        </>
                      ) : (
                        nivel.texto
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {/* Sin datos: «Cargando…», o el error de la HU 5.1 con «Reintentar» y «Salir» (además reintenta solo cada 5 s). */}
          {!estacionamientos && !error && <p className="mapa-aviso">Cargando la ocupación del campus…</p>}
          {!estacionamientos && error && (
            <div className="mapa-aviso" role="alert">
              <div className="mapa-error">
                <p>{error}</p>
                <button type="button" className="boton-principal" onClick={cargar}>Reintentar</button>
                <a className="boton-secundario" href="/">Salir</a>
              </div>
            </div>
          )}
        </div>

        <div className="maqueta-controles" role="group" aria-label="Acercar o alejar la maqueta">
          {/* «Alejar» y «Acercar» hacen zoom alrededor del centro del área visible. */}
          <button type="button" onClick={() => area && ajustarZoom(1 / 1.4, area.ancho / 2, (area.alto - area.tapado) / 2)}>
            Alejar
          </button>
          <button type="button" onClick={() => area && ajustarZoom(1.4, area.ancho / 2, (area.alto - area.tapado) / 2)}>
            Acercar
          </button>
          {/* «Ver todo» suelta el estacionamiento elegido y encuadra todo el campus. */}
          <button
            type="button"
            onClick={() => {
              setElegido(null);
              verTodo();
            }}
          >
            Ver todo
          </button>
        </div>

        {/* @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German */}
        <fieldset className="chips filtro-necesidad" aria-label="Mostrar solo los que tienen">
          {[
            [null, "Todos"],
            ["motos", "Motos"],
            ["movilidad", "Movilidad reducida"],
          ].map(([valor, texto]) => (
            <button key={texto} type="button" className="chip" aria-pressed={necesidad === valor} onClick={() => setNecesidad(valor)}>
              {texto}
            </button>
          ))}
        </fieldset>

        <ul className="leyenda" aria-label="Leyenda del semáforo">
          {ColoresSemaforo.LEYENDA.map((n) => (
            <li key={n.nivel}>
              <span className={`muestra muestra-${n.nivel}`} style={{ background: n.relleno, borderColor: n.color }} />
              {n.texto}
            </li>
          ))}
          <li>
            <span className="muestra muestra-profesores" />
            Solo profesores
          </li>
        </ul>
        {seleccionado && (
          <TarjetaEstacionamiento
            estacionamiento={seleccionado}
            esFavorito={idsFavoritos.has(seleccionado.id)}
            onAlternarFavorito={alternarFavorito}
            errorFavorito={errorFavorito}
            onCerrar={() => {
              setErrorFavorito(null);
              setElegido(null);
            }}
          />
        )}
      </div>
      <PanelPuestos
        estacionamientos={visibles}
        actualizado={actualizado}
        cambiaron={cambiaron}
        conexion={conexion}
        elegido={elegido}
        onElegir={elegir}
      />
    </div>
  );
}
