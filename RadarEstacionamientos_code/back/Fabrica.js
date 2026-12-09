// Fábrica · Crea UNA sola vez cada pieza del back y las conecta, de abajo hacia arriba:
// repositorios → tácticas → servicios → controladores. Las rutas (front/app/api/**/route.js) piden
// aquí su controlador. Vive en globalThis para que sobreviva a las recargas de `next dev`.
// Las pruebas automáticas crean su propia Fábrica con `new Fabrica()`.
import { AvisoRechazadoRepositorio } from "./datos/repositorios/AvisoRechazadoRepositorio.js";
import { CatalogoNrcRepositorio } from "./datos/repositorios/CatalogoNrcRepositorio.js";
import { EdificioRepositorio } from "./datos/repositorios/EdificioRepositorio.js";
import { EstacionamientoRepositorio } from "./datos/repositorios/EstacionamientoRepositorio.js";
import { FavoritoRepositorio } from "./datos/repositorios/FavoritoRepositorio.js";
import { IncidenciaRepositorio } from "./datos/repositorios/IncidenciaRepositorio.js";
import { LecturaDePlacaRepositorio } from "./datos/repositorios/LecturaDePlacaRepositorio.js";
import { MovimientoRepositorio } from "./datos/repositorios/MovimientoRepositorio.js";
import { NrcRepositorio } from "./datos/repositorios/NrcRepositorio.js";
import { SesionRepositorio } from "./datos/repositorios/SesionRepositorio.js";
import { UsuarioRepositorio } from "./datos/repositorios/UsuarioRepositorio.js";
import { VehiculoRepositorio } from "./datos/repositorios/VehiculoRepositorio.js";
import { AutenticadorDeSensores } from "./logica/tacticas/AutenticadorDeSensores.js";
import { ControlDeAcceso } from "./logica/tacticas/ControlDeAcceso.js";
import { FiltroDeAvisos } from "./logica/tacticas/FiltroDeAvisos.js";
import { MonitorDeSensores } from "./logica/tacticas/MonitorDeSensores.js";
import { VigiaDeDatos } from "./logica/tacticas/VigiaDeDatos.js";
import { AforoServicio } from "./logica/servicios/AforoServicio.js";
import { CuentaServicio } from "./logica/servicios/CuentaServicio.js";
import { EdificioServicio } from "./logica/servicios/EdificioServicio.js";
import { EstacionamientoServicio } from "./logica/servicios/EstacionamientoServicio.js";
import { EventosEnVivoServicio } from "./logica/servicios/EventosEnVivoServicio.js";
import { FavoritoServicio } from "./logica/servicios/FavoritoServicio.js";
import { GaritaServicio } from "./logica/servicios/GaritaServicio.js";
import { IncidenciaServicio } from "./logica/servicios/IncidenciaServicio.js";
import { NrcServicio } from "./logica/servicios/NrcServicio.js";
import { PruebasServicio } from "./logica/servicios/PruebasServicio.js";
import { ReporteAfluenciaServicio } from "./logica/servicios/ReporteAfluenciaServicio.js";
import { SugerenciaServicio } from "./logica/servicios/SugerenciaServicio.js";
import { VehiculoServicio } from "./logica/servicios/VehiculoServicio.js";
import { AvisoControlador } from "./logica/controladores/AvisoControlador.js";
import { CuentaControlador } from "./logica/controladores/CuentaControlador.js";
import { EdificioControlador } from "./logica/controladores/EdificioControlador.js";
import { EstacionamientoControlador } from "./logica/controladores/EstacionamientoControlador.js";
import { EventoControlador } from "./logica/controladores/EventoControlador.js";
import { FavoritoControlador } from "./logica/controladores/FavoritoControlador.js";
import { GaritaControlador } from "./logica/controladores/GaritaControlador.js";
import { IncidenciaControlador } from "./logica/controladores/IncidenciaControlador.js";
import { NrcControlador } from "./logica/controladores/NrcControlador.js";
import { PruebasControlador } from "./logica/controladores/PruebasControlador.js";
import { ReporteControlador } from "./logica/controladores/ReporteControlador.js";
import { SugerenciaControlador } from "./logica/controladores/SugerenciaControlador.js";
import { VehiculoControlador } from "./logica/controladores/VehiculoControlador.js";

export class Fabrica {
  // La única Fábrica de la app (la usan las rutas).
  static REVISION_DE_SENSORES_MS = 60000;

  static obtener() {
    if (!globalThis.__radarFabrica) {
      globalThis.__radarFabrica = new Fabrica();
      globalThis.__radarFabrica.vigilarSensores();
    }
    return globalThis.__radarFabrica;
  }

  // HU 4.4: cada minuto revisa qué estacionamientos se quedaron sin datos (o los recuperaron) y lo
  // avisa por el canal en vivo. Solo la Fábrica de la app lo enciende; las pruebas lo llaman a mano.
  vigilarSensores(cadaMs = Fabrica.REVISION_DE_SENSORES_MS) {
    if (this.#revision) return;
    this.#revision = setInterval(() => {
      this.servicios.estacionamientoServicio.revisarDatosDeSensores().catch(() => {});
    }, cadaMs);
    this.#revision.unref?.(); // no deja vivo al proceso solo por esto
  }

  #revision = null;

  constructor({ filtro = {}, monitor = {} } = {}) {
    // Repositorios (lo único que toca los datos).
    const repositorios = {
      estacionamientoRepositorio: new EstacionamientoRepositorio(),
      movimientoRepositorio: new MovimientoRepositorio(),
      avisoRechazadoRepositorio: new AvisoRechazadoRepositorio(),
      lecturaDePlacaRepositorio: new LecturaDePlacaRepositorio(),
      incidenciaRepositorio: new IncidenciaRepositorio(),
      edificioRepositorio: new EdificioRepositorio(),
      catalogoNrcRepositorio: new CatalogoNrcRepositorio(),
      usuarioRepositorio: new UsuarioRepositorio(),
      sesionRepositorio: new SesionRepositorio(),
      vehiculoRepositorio: new VehiculoRepositorio(),
      nrcRepositorio: new NrcRepositorio(),
      favoritoRepositorio: new FavoritoRepositorio(),
    };
    const eventos = new EventosEnVivoServicio();

    // Tácticas de disponibilidad.
    const filtroDeAvisos = new FiltroDeAvisos(repositorios.avisoRechazadoRepositorio, filtro);
    const monitorDeSensores = new MonitorDeSensores(monitor);
    const vigiaDeDatos = new VigiaDeDatos({ monitorDeSensores, filtroDeAvisos }); // HU 4.4

    // Servicios (reglas de negocio de cada HU).
    const cuentaServicio = new CuentaServicio(repositorios);
    const estacionamientoServicio = new EstacionamientoServicio({ ...repositorios, eventos, vigiaDeDatos });
    this.servicios = {
      aforoServicio: new AforoServicio({ ...repositorios, filtroDeAvisos, monitorDeSensores, eventos, estacionamientoServicio }),
      cuentaServicio,
      edificioServicio: new EdificioServicio(repositorios),
      estacionamientoServicio,
      favoritoServicio: new FavoritoServicio(repositorios),
      garitaServicio: new GaritaServicio({ ...repositorios, eventos }),
      incidenciaServicio: new IncidenciaServicio({ ...repositorios, eventos }),
      nrcServicio: new NrcServicio(repositorios),
      pruebasServicio: new PruebasServicio({ ...repositorios, estacionamientoServicio, filtroDeAvisos, monitorDeSensores, vigiaDeDatos, eventos }),
      reporteAfluenciaServicio: new ReporteAfluenciaServicio(repositorios),
      sugerenciaServicio: new SugerenciaServicio(repositorios),
      vehiculoServicio: new VehiculoServicio(repositorios),
      eventos,
    };

    // Tácticas de seguridad.
    const autenticadorDeSensores = new AutenticadorDeSensores();
    const controlDeAcceso = new ControlDeAcceso(cuentaServicio);
    this.tacticas = { autenticadorDeSensores, controlDeAcceso, filtroDeAvisos, monitorDeSensores, vigiaDeDatos };

    // Controladores (los llaman las rutas).
    const piezas = { ...this.servicios, autenticadorDeSensores, controlDeAcceso };
    this.avisoControlador = new AvisoControlador(piezas);
    this.cuentaControlador = new CuentaControlador(piezas);
    this.edificioControlador = new EdificioControlador(piezas);
    this.estacionamientoControlador = new EstacionamientoControlador(piezas);
    this.eventoControlador = new EventoControlador(piezas);
    this.favoritoControlador = new FavoritoControlador(piezas);
    this.garitaControlador = new GaritaControlador(piezas);
    this.incidenciaControlador = new IncidenciaControlador(piezas);
    this.nrcControlador = new NrcControlador(piezas);
    this.pruebasControlador = new PruebasControlador(piezas);
    this.reporteControlador = new ReporteControlador(piezas);
    this.sugerenciaControlador = new SugerenciaControlador(piezas);
    this.vehiculoControlador = new VehiculoControlador(piezas);
  }
}
