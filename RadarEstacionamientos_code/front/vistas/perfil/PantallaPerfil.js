"use client";
// @PANTALLA Perfil (/perfil) — mis vehículos, notificaciones, Administrar y el botón «Salir»
// @HU-1.2 Detectar si es estudiante o profesor · Samuel — Muestra el rol detectado (estudiante/profesor/admin) en Perfil
// @HU-1.3 Mantener la sesión iniciada de forma segura · Samuel — Botón «Cerrar sesión en todos los dispositivos» en Perfil
// @HU-2.1 Registrar mis vehículos · Samuel — Sección «Mis vehículos» dentro de Perfil
// @HU-2.2 Marcar estacionamientos favoritos · Samuel — Sección «Estacionamientos favoritos» dentro de Perfil
// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Sección «Mis NRC» dentro de Perfil
// @HU-2.4 Elegir edificio y aula de cada NRC · Samuel — Selector de edificio y aula por cada NRC en Perfil
// @HU-8.1 Activar las notificaciones · Manuel — Interruptor de notificaciones en Perfil
// @HU-1.1 Crear cuenta con el correo institucional · Samuel — Botón «Salir» en Perfil para cerrar la sesión
// Vista «interfaz» · Perfil (D-007 v2): Mis vehículos (HU 2.1, solo el dueño ve sus placas),
// Mis NRC (HU 2.3 y HU 2.4), Notificaciones (HU 8.1), el enlace Administrar y Salir (HU 1.1).
// Los datos los piden CuentaControlador, VehiculoControlador, NrcControlador y EdificioControlador (fetch).
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CuentaControlador } from "@/controladores/CuentaControlador";
import { EdificioControlador } from "@/controladores/EdificioControlador";
import { FavoritoControlador } from "@/controladores/FavoritoControlador";
import { NrcControlador } from "@/controladores/NrcControlador";
import { VehiculoControlador } from "@/controladores/VehiculoControlador";
import { Icono } from "@/vistas/comunes/Iconos";
import Notificaciones from "@/vistas/notificaciones/Notificaciones";
import FormularioNrc from "@/vistas/perfil/FormularioNrc";
import FormularioVehiculo from "@/vistas/perfil/FormularioVehiculo";
import TarjetaNrc from "@/vistas/perfil/TarjetaNrc";

export default function PantallaPerfil() {
  const navegador = useRouter();
  const cuenta = useMemo(() => new CuentaControlador({ navegador }), [navegador]);
  const vehiculos = useMemo(() => new VehiculoControlador(), []);
  const nrcCtrl = useMemo(() => new NrcControlador(), []);
  const edificioCtrl = useMemo(() => new EdificioControlador(), []);
  const favoritosCtrl = useMemo(() => new FavoritoControlador(), []);
  const [usuario, setUsuario] = useState(null);
  const [lista, setLista] = useState(null);
  const [misNrc, setMisNrc] = useState(null);
  const [favoritos, setFavoritos] = useState(null);
  const [catalogoNrc, setCatalogoNrc] = useState([]);
  const [edificios, setEdificios] = useState([]);

  const cargarVehiculos = useCallback(() => vehiculos.listar().then(setLista), [vehiculos]);
  const cargarNrc = useCallback(() => nrcCtrl.listar().then(setMisNrc), [nrcCtrl]);
  const cargarFavoritos = useCallback(() => favoritosCtrl.listar().then(setFavoritos), [favoritosCtrl]);

  useEffect(() => {
    cuenta.sesion().then(setUsuario);
    cargarVehiculos();
    cargarNrc();
    cargarFavoritos();
    nrcCtrl.catalogo().then(setCatalogoNrc);
    edificioCtrl.listar().then(setEdificios);
  }, [cuenta, cargarVehiculos, cargarNrc, cargarFavoritos, nrcCtrl, edificioCtrl]);

  if (!usuario || !lista || !misNrc || !favoritos) return <main className="pantalla"><p className="suave">Cargando…</p></main>;

  return (
    <main className="pantalla">
      <div className="fila" style={{ justifyContent: "flex-start", gap: 14 }}>
        <span className="avatar-grande" aria-hidden="true">
          {usuario.iniciales()}
        </span>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: 17, lineHeight: "22px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {usuario.correo}
          </h1>
          <span className="suave" style={{ textTransform: "capitalize" }}>
            {usuario.rol}
          </span>
        </div>
      </div>

      {/* Teléfono: una columna. Computador: vehículos y NRC a la izquierda; notificaciones y cuenta a la derecha. */}
      <div className="perfil-rejilla">
        <div className="pantalla" style={{ padding: 0, gap: 20 }}>
          <section className="pantalla" style={{ padding: 0, gap: 10 }} aria-labelledby="titulo-vehiculos">
            <h2 id="titulo-vehiculos" className="suave" style={{ margin: 0, fontWeight: 600 }}>
              Mis vehículos
            </h2>
            {lista.map((v) => (
              <div key={v.id} className="tarjeta-grande fila">
                <div>
                  <div className="cifra-l" style={{ fontSize: 22, letterSpacing: "0.06em" }}>
                    {v.placa}
                  </div>
                  <div className="suave">
                    {v.marca} {v.modelo} · {v.color}
                  </div>
                </div>
                <Icono nombre="carro" />
              </div>
            ))}
            <FormularioVehiculo abierto={lista.length === 0} alRegistrar={cargarVehiculos} />
          </section>

          <section className="pantalla" style={{ padding: 0, gap: 10 }} aria-labelledby="titulo-nrc">
            <h2 id="titulo-nrc" className="suave" style={{ margin: 0, fontWeight: 600 }}>
              Mis materias (NRC · Ingeniería)
            </h2>
            {misNrc.map((item) => (
              <TarjetaNrc key={item.id} item={item} edificios={edificios} alCambiar={cargarNrc} />
            ))}
            <FormularioNrc
              abierto={misNrc.length === 0}
              catalogo={catalogoNrc}
              edificios={edificios}
              alRegistrar={cargarNrc}
            />
          </section>

          <section className="pantalla" style={{ padding: 0, gap: 10 }} aria-labelledby="titulo-favoritos">
            <h2 id="titulo-favoritos" className="suave" style={{ margin: 0, fontWeight: 600 }}>
              Estacionamientos favoritos
            </h2>
            {favoritos.length === 0 ? (
              <p className="suave" style={{ margin: 0 }}>
                Todavía no has marcado estacionamientos favoritos. Toca uno en el Mapa para guardarlo.
              </p>
            ) : (
              favoritos.map((f) => {
                const est = f.estacionamiento;
                return (
                  <div key={f.id} className="tarjeta fila">
                    <div>
                      <div className="cifra-l" style={{ fontSize: 16 }}>
                        <Link href={`/mapa?estacionamiento=${encodeURIComponent(f.estacionamientoId)}`}>
                          {est?.etiqueta ?? est?.nombre ?? f.estacionamientoId}
                        </Link>
                      </div>
                      {est && (
                        <div className="suave">
                          {est.libres} libres · {est.semaforo?.texto ?? (est.activo ? "Disponible" : "Cerrado")}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="boton-texto"
                      onClick={async () => {
                        await favoritosCtrl.quitar(f.id);
                        await cargarFavoritos();
                      }}
                    >
                      Quitar
                    </button>
                  </div>
                );
              })
            )}
          </section>
        </div>
        <div>
          <Notificaciones modo="perfil" />

          {usuario.esAdministrador() && (
            <Link href="/admin/puestos" className="fila-enlace oscura">
              Administrar
              <Icono nombre="flecha" />
            </Link>
          )}

          {/* HU 1.3: cierra todas las sesiones abiertas en el sistema y redirige a /entrar */}
          <button type="button" className="fila-enlace" onClick={() => cuenta.salirDeTodas()}>
            Cerrar sesión en todos los dispositivos
          </button>

          {/* HU 1.1: Salir cierra la sesión (fetch DELETE /api/sesion) y lleva a /entrar. */}
          <button type="button" className="fila-enlace salir" onClick={() => cuenta.salir()}>
            Salir
          </button>
        </div>
      </div>
    </main>
  );
}
