// Extensión «Radar · Historias de usuario» (v1.9.0).
// Lee las etiquetas «@HU-x.y Nombre · Responsable — detalle» de los archivos del proyecto y:
//   1. En el explorador, marca cada archivo con su épica (por ejemplo «9») y, al pasar el mouse,
//      dice de qué HU es, sin abrirlo.
//   2. Con ⌘⌥H (o el ícono de libro del explorador) busca una pantalla, un fetch o una HU y lista sus archivos.
//   3. Con ⌘⌥S (o desde la primera opción al abrir cualquier HU) muestra un panel con el camino
//      completo paso a paso (actores, participantes, llamadas, rutas HTTP, DTO y ramas alt/error)
//      listo para dibujar el Diagrama de Secuencia en vivo durante la defensa.
//   4. Clic derecho en un archivo → «¿De qué HU es este archivo?».
//   5. En la barra de abajo muestra las HU del archivo abierto.
const vscode = require("vscode");

const ETIQUETA = /@HU-(\d+\.\d+)(?:[ \t]+([^·\n*}]+?)[ \t]*·[ \t]*([^—\n*}]+?))?(?:[ \t]*—[ \t]*([^\n*}]+?))?[ \t]*(?:\*\/|\}|$)/gm;
const ARCHIVOS = "**/*.{js,jsx,mjs,cjs,ts,tsx,css}";
const EXCLUIR = "{**/node_modules/**,**/.next/**,**/.git/**,**/herramientas/radar-hu/**}";

let historias = new Map();
let porArchivo = new Map();
let pantallas = new Map();
let clasesPorArchivo = new Map();

const ETIQUETA_PANTALLA = /@PANTALLA[ \t]+(.+?)[ \t]*(?:\*\/|\}|$)/;
const ETIQUETA_FETCH = /@FETCH[ \t]+(.+?)[ \t]*(?:\*\/|\}|$)/;
let fetches = [];

const ORDEN_PANTALLAS = [
  "Inicio", "Login", "Crear cuenta", "Mapa", "Reportar", "Perfil", "Sugerir",
  "Admin Puestos", "Admin Garita", "Admin Edificios", "Admin Incidencias", "Admin Reportes",
  "Admin Catálogo NRC", "Todas", "Simulador", "Simulador Maqueta",
];

const cambioDecoraciones = new vscode.EventEmitter();

function compararHU(a, b) {
  const [a1, a2] = a.split(".").map(Number);
  const [b1, b2] = b.split(".").map(Number);
  return a1 - b1 || a2 - b2;
}

function leerEtiquetas(texto) {
  const encontradas = [];
  const lineas = texto.split("\n");
  lineas.forEach((linea, numero) => {
    ETIQUETA.lastIndex = 0;
    let m;
    while ((m = ETIQUETA.exec(linea)) !== null) {
      encontradas.push({
        hu: m[1],
        nombre: (m[2] || "").trim(),
        responsable: (m[3] || "").trim(),
        detalle: (m[4] || "").trim(),
        linea: numero,
      });
      if (m[0].length === 0) ETIQUETA.lastIndex++;
    }
  });
  return encontradas;
}

function leerPantallas(texto) {
  const encontradas = [];
  texto.split("\n").forEach((linea, numero) => {
    const m = linea.match(ETIQUETA_PANTALLA);
    if (!m) return;
    const contenido = m[1];
    const parte = contenido.indexOf("›");
    if (parte !== -1) {
      encontradas.push({ pantalla: contenido.slice(0, parte).trim(), parte: contenido.slice(parte + 1).trim(), linea: numero, principal: false });
      return;
    }
    const conRuta = contenido.match(/^(.+?)\s*\(([^)]+)\)\s*(?:—\s*(.*))?$/);
    if (conRuta) {
      encontradas.push({ pantalla: conRuta[1].trim(), ruta: conRuta[2].trim(), parte: (conRuta[3] || "").trim(), linea: numero, principal: true });
    } else {
      const [nombre, ...resto] = contenido.split("—");
      encontradas.push({ pantalla: nombre.trim(), parte: resto.join("—").trim(), linea: numero, principal: true });
    }
  });
  return encontradas;
}

function leerFetch(texto) {
  const encontrados = [];
  texto.split("\n").forEach((linea, numero) => {
    const m = linea.match(ETIQUETA_FETCH);
    if (!m) return;
    const [antes, ...resto] = m[1].split("—");
    const corte = antes.indexOf("›");
    encontrados.push({
      lugar: corte === -1 ? "" : antes.slice(0, corte).trim(),
      que: (corte === -1 ? antes : antes.slice(corte + 1)).trim(),
      detalle: resto.join("—").trim(),
      linea: numero,
    });
  });
  return encontrados;
}

function indexarPantallas(uri, texto) {
  for (const e of leerPantallas(texto)) {
    if (!pantallas.has(e.pantalla)) pantallas.set(e.pantalla, { ruta: "", detalle: "", usos: [] });
    const p = pantallas.get(e.pantalla);
    if (e.principal && e.ruta && !p.ruta) p.ruta = e.ruta;
    if (e.principal && e.parte && !p.detalle) p.detalle = e.parte;
    p.usos.push({ uri, linea: e.linea, parte: e.parte, principal: e.principal });
  }
}


function leerClasesYMetodos(texto) {
  const resultado = [];
  const lineas = texto.split("\n");
  const ignorar = new Set(["constructor", "if", "for", "while", "switch", "catch", "function", "return"]);
  const regexClase = /^\s*(?:export\s+)?(?:default\s+)?class\s+([A-Za-z0-9_]+)(?:\s+extends\s+([A-Za-z0-9_]+))?/;
  const regexFn = /^\s*export\s+(?:default\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)/;
  const regexMet = /^\s*(?:static\s+)?(?:async\s+)?([a-zA-Z_#][a-zA-Z0-9_]*)\s*\(([^)]*)\)\s*\{/;

  const imports = [];
  for (const m of texto.matchAll(/import\s*\{([^}]+)\}\s*from\s*["']([^"']+)["']/g)) {
    for (const sym of m[1].split(",")) {
      const limpio = sym.trim().split(/\s+as\s+/)[0].trim();
      if (limpio) imports.push(limpio);
    }
  }
  const ctorParams = [];
  const ctorM = texto.match(/constructor\s*\(\s*\{([^}]*)\}/);
  if (ctorM) {
    for (const p of ctorM[1].split(",")) {
      const limpio = p.trim().split(/[=:]/)[0].trim();
      if (limpio) ctorParams.push(limpio);
    }
  }

  let actual = null;
  lineas.forEach((linea, idx) => {
    const mc = linea.match(regexClase);
    if (mc) {
      actual = {
        nombre: mc[1],
        padre: mc[2] || "",
        tipo: "class",
        linea: idx,
        metodos: [],
        metodosDetalle: [],
        imports,
        ctorParams,
      };
      resultado.push(actual);
      return;
    }
    const mf = linea.match(regexFn);
    if (mf) {
      resultado.push({
        nombre: mf[1],
        padre: "",
        tipo: "function",
        linea: idx,
        metodos: [`${mf[1]}(${mf[2].trim()})`],
        metodosDetalle: [{ firma: `${mf[1]}(${mf[2].trim()})`, linea: idx }],
        imports,
        ctorParams: [],
      });
      return;
    }
    if (actual) {
      const mm = linea.match(regexMet);
      if (mm && !ignorar.has(mm[1])) {
        const firma = `${mm[1]}(${mm[2].trim()})`;
        actual.metodos.push(firma);
        actual.metodosDetalle.push({ firma, linea: idx });
      }
    }
  });
  return resultado;
}

async function indexarArchivo(uri) {
  quitarArchivo(uri);
  let texto;
  try {
    texto = Buffer.from(await vscode.workspace.fs.readFile(uri)).toString("utf8");
  } catch {
    return;
  }
  const clasesDetectadas = leerClasesYMetodos(texto);
  if (clasesDetectadas.length > 0) clasesPorArchivo.set(uri.toString(), { uri, clases: clasesDetectadas });
  if (texto.includes("@PANTALLA")) indexarPantallas(uri, texto);
  if (texto.includes("@FETCH")) for (const f of leerFetch(texto)) fetches.push({ ...f, uri });
  if (!texto.includes("@HU-")) return;
  const etiquetas = leerEtiquetas(texto);
  if (etiquetas.length === 0) return;
  porArchivo.set(uri.toString(), etiquetas);
  for (const e of etiquetas) {
    if (!historias.has(e.hu)) historias.set(e.hu, { nombre: "", responsable: "", usos: [] });
    const h = historias.get(e.hu);
    if (!h.nombre && e.nombre) h.nombre = e.nombre;
    if (!h.responsable && e.responsable) h.responsable = e.responsable;
    h.usos.push({ uri, linea: e.linea, detalle: e.detalle });
  }
}

function quitarArchivo(uri) {
  const clave = uri.toString();
  clasesPorArchivo.delete(clave);
  fetches = fetches.filter((f) => f.uri.toString() !== clave);
  for (const [nombre, p] of pantallas) {
    p.usos = p.usos.filter((u) => u.uri.toString() !== clave);
    if (p.usos.length === 0) pantallas.delete(nombre);
  }
  if (!porArchivo.has(clave)) return;
  porArchivo.delete(clave);
  for (const [hu, h] of historias) {
    h.usos = h.usos.filter((u) => u.uri.toString() !== clave);
    if (h.usos.length === 0) historias.delete(hu);
  }
}

let queHace = new Map();

async function leerMapa() {
  queHace = new Map();
  const [mapa] = await vscode.workspace.findFiles("**/docs/mapa_HU_codigo.md", EXCLUIR, 1);
  if (!mapa) return;
  const texto = Buffer.from(await vscode.workspace.fs.readFile(mapa)).toString("utf8");
  for (const seccion of texto.split(/^## /m)) {
    const hu = seccion.match(/^HU (\d+\.\d+)/);
    const frase = seccion.match(/\*\*Qué hace\.\*\*\s*([^\n]+)/);
    if (hu && frase) queHace.set(hu[1], frase[1].replace(/`/g, "").trim());
  }
}

async function indexarTodo() {
  historias = new Map();
  porArchivo = new Map();
  pantallas = new Map();
  fetches = [];
  clasesPorArchivo = new Map();
  const uris = await vscode.workspace.findFiles(ARCHIVOS, EXCLUIR);
  await Promise.all([leerMapa(), ...uris.map(indexarArchivo)]);
  cambioDecoraciones.fire(undefined);
  actualizarBarra();
}

function husDe(uri) {
  const etiquetas = porArchivo.get(uri.toString()) || [];
  return [...new Set(etiquetas.map((e) => e.hu))].sort(compararHU);
}

function titulo(hu) {
  const h = historias.get(hu);
  if (!h) return `HU ${hu}`;
  return `HU ${hu}${h.nombre ? ` · ${h.nombre}` : ""}${h.responsable ? ` (${h.responsable})` : ""}`;
}

const decoraciones = {
  onDidChangeFileDecorations: cambioDecoraciones.event,
  provideFileDecoration(uri) {
    const hus = husDe(uri);
    if (hus.length === 0) return undefined;
    const epicas = [...new Set(hus.map((hu) => hu.split(".")[0]))];
    const marca = (epicas[0] + (hus.length > 1 ? "+" : "")).slice(0, 2);
    return new vscode.FileDecoration(marca, hus.map(titulo).join("\n"));
  },
};

function compararPantallas(a, b) {
  const ia = ORDEN_PANTALLAS.indexOf(a);
  const ib = ORDEN_PANTALLAS.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1 || ib !== -1) return ia === -1 ? 1 : -1;
  return a.localeCompare(b);
}

function husEnCorto(uri) {
  const hus = husDe(uri);
  return hus.length ? `HU ${hus.join(" · ")}` : "sin HU";
}

function rutaCorta(uri) {
  return vscode.workspace.asRelativePath(uri).replace(/^RadarEstacionamientos_code\//, "");
}

const separador = (label) => ({ label, kind: vscode.QuickPickItemKind.Separator });

function renglonesDePantallas(completo) {
  const renglones = [separador("Pantallas")];
  for (const nombre of [...pantallas.keys()].sort(compararPantallas)) {
    const p = pantallas.get(nombre);
    const usos = [...p.usos]
      .filter((u) => completo || u.principal)
      .sort((a, b) => Number(b.principal) - Number(a.principal) || a.uri.path.localeCompare(b.uri.path));
    for (const u of usos) {
      const relativa = rutaCorta(u.uri);
      renglones.push({
        label: u.principal
          ? `$(browser) @PANTALLA ${nombre}${p.ruta ? ` (${p.ruta})` : ""}`
          : `$(layout) @PANTALLA ${nombre} › ${u.parte}`,
        description: `${husEnCorto(u.uri)} · ${relativa.split("/").pop()}`,
        detail: u.principal ? `${u.parte ? `${u.parte} · ` : ""}${relativa}` : relativa,
        uso: u,
      });
    }
    if (!completo && usos.length === 0 && p.usos.length) {
      const u = p.usos[0];
      renglones.push({
        label: `$(layout) @PANTALLA ${nombre}`,
        description: `${p.usos.length} partes · escribe «pantalla ${nombre.toLowerCase()}»`,
        detail: rutaCorta(u.uri),
        uso: u,
      });
    }
  }
  return renglones;
}

function renglonesDeFetch() {
  const orden = (f) => {
    const i = ORDEN_PANTALLAS.indexOf(f.lugar);
    return i === -1 ? ORDEN_PANTALLAS.length : i;
  };
  const lista = [...fetches].sort((a, b) => orden(a) - orden(b) || a.uri.path.localeCompare(b.uri.path) || a.linea - b.linea);
  return [
    separador("Fetch · lo que el navegador le pide al servidor"),
    ...lista.map((f) => {
      const relativa = rutaCorta(f.uri);
      return {
        label: `$(cloud-download) @FETCH ${f.lugar ? `${f.lugar} › ` : ""}${f.que}`,
        description: `${husEnCorto(f.uri)} · ${relativa.split("/").pop()}`,
        detail: `${f.detalle ? `${f.detalle} · ` : ""}${relativa}`,
        uso: { uri: f.uri, linea: f.linea + 1 },
      };
    }),
  ];
}

// Capa real del proyecto (Sprint 1 y Sprint 2), ordenada exactamente como fluye un Diagrama de Secuencia.
function capaDe(ruta) {
  if (/\/(pruebas|pruebas_automaticas)\//.test(ruta) || /\.test\.js$/.test(ruta)) {
    return { orden: 15, clave: "prueba", icono: "$(beaker)", nombre: "Prueba", lado: "Pruebas" };
  }
  if (/RadarEstacionamientos_simulador\//.test(ruta)) {
    return { orden: 0, clave: "simulador", icono: "$(radio-tower)", nombre: "Simulador", lado: "Externo" };
  }
  if (/front\/app\/api\//.test(ruta)) {
    return { orden: 6, clave: "ruta_api", icono: "$(globe)", nombre: "Ruta API", lado: "API" };
  }
  if (/front\/app\//.test(ruta)) {
    return { orden: 1, clave: "pantalla", icono: "$(browser)", nombre: "Pantalla (Front)", lado: "Front" };
  }
  if (/front\/(vistas|componentes)\//.test(ruta)) {
    return { orden: 2, clave: "vista", icono: "$(layout)", nombre: "Vista React (Front)", lado: "Front" };
  }
  if (/front\/controladores\//.test(ruta)) {
    return { orden: 3, clave: "ctrl_front", icono: "$(symbol-method)", nombre: "Controlador (Front)", lado: "Front" };
  }
  if (/front\/validadores\//.test(ruta)) {
    return { orden: 4, clave: "validador", icono: "$(checklist)", nombre: "Validador (Front)", lado: "Front" };
  }
  if (/front\/(dto|modelos)\//.test(ruta)) {
    return { orden: 4.5, clave: "dto_front", icono: "$(package)", nombre: "DTO / Modelo (Front)", lado: "Front" };
  }
  if (/front\/(servicios|notificaciones|public)\/|front\/middleware\.js$/.test(ruta)) {
    return { orden: 5, clave: "srv_front", icono: "$(cloud-upload)", nombre: "Servicio HTTP / Front", lado: "Front" };
  }
  if (/front\//.test(ruta)) {
    return { orden: 5.5, clave: "front_otro", icono: "$(paintcan)", nombre: "Front (estilos/otros)", lado: "Front" };
  }
  if (/back\/Fabrica\.js$/.test(ruta)) {
    return { orden: 6.5, clave: "fabrica", icono: "$(circuit-board)", nombre: "Fábrica central (Back)", lado: "Back" };
  }
  if (/back\/logica\/controladores\//.test(ruta)) {
    return { orden: 7, clave: "ctrl_back", icono: "$(server-process)", nombre: "Controlador (Back)", lado: "Back" };
  }
  if (/back\/logica\/tacticas\//.test(ruta)) {
    return { orden: 8, clave: "tactica", icono: "$(shield)", nombre: "Táctica (Back)", lado: "Back" };
  }
  if (/back\/logica\/servicios\//.test(ruta)) {
    return { orden: 9, clave: "srv_back", icono: "$(gear)", nombre: "Servicio (Back)", lado: "Back" };
  }
  if (/back\/logica\/modelos\//.test(ruta)) {
    return { orden: 10, clave: "modelo", icono: "$(symbol-class)", nombre: "Modelo (Back)", lado: "Back" };
  }
  if (/back\/datos\/repositorios\//.test(ruta)) {
    return { orden: 11, clave: "repo", icono: "$(database)", nombre: "Repositorio (Datos)", lado: "Datos" };
  }
  if (/back\/datos\/basedatos\//.test(ruta)) {
    return { orden: 12, clave: "bd", icono: "$(archive)", nombre: "Base de datos / Semilla", lado: "Datos" };
  }
  if (/back\/logica\/dto\//.test(ruta)) {
    return { orden: 13, clave: "dto_back", icono: "$(symbol-interface)", nombre: "DTO (Back)", lado: "Back" };
  }
  return { orden: 14, clave: "otro", icono: "$(file-code)", nombre: "Archivo", lado: "Otro" };
}

async function buscar() {
  if (historias.size === 0 && pantallas.size === 0) await indexarTodo();
  const listaHU = [...historias.keys()].sort(compararHU).map((hu) => {
    const h = historias.get(hu);
    const archivos = new Set(h.usos.map((u) => u.uri.toString())).size;
    return {
      label: `$(book) HU ${hu} · ${h.nombre}`,
      description: `${h.responsable || "sin responsable"} · ${archivos} archivo${archivos === 1 ? "" : "s"}`,
      detail: queHace.get(hu),
      hu,
    };
  });
  const historiasDeUsuario = [separador("Historias de usuario"), ...listaHU];
  const sinEscribir = [...renglonesDePantallas(false), ...renglonesDeFetch(), ...historiasDeUsuario];
  const escribiendo = [...renglonesDePantallas(true), ...renglonesDeFetch(), ...historiasDeUsuario];

  const selector = vscode.window.createQuickPick();
  selector.title = "Radar · Pantallas, fetch e historias de usuario";
  selector.placeholder = "Escribe «pantalla», «fetch» o una HU (9.2, incidencias, reportes). Ej.: 10.2";
  selector.matchOnDescription = true;
  selector.matchOnDetail = true;
  selector.items = sinEscribir;
  let vacio = true;
  selector.onDidChangeValue((valor) => {
    const ahoraVacio = valor.trim() === "";
    if (ahoraVacio === vacio) return;
    vacio = ahoraVacio;
    selector.items = vacio ? sinEscribir : escribiendo;
  });
  selector.onDidAccept(async () => {
    const elegido = selector.selectedItems[0];
    selector.hide();
    if (!elegido) return;
    if (elegido.uso) await abrirEn(elegido.uso.uri, elegido.uso.linea);
    else if (elegido.hu) await mostrarArchivosDe(elegido.hu);
  });
  selector.onDidHide(() => selector.dispose());
  selector.show();
}

async function elegirHUParaSecuencia() {
  if (historias.size === 0) await indexarTodo();
  const items = [...historias.keys()].sort(compararHU).map((hu) => {
    const h = historias.get(hu);
    return {
      label: `$(type-hierarchy-sub) HU ${hu} · ${h.nombre}`,
      description: h.responsable || "",
      detail: queHace.get(hu),
      hu,
    };
  });
  const elegida = await vscode.window.showQuickPick(items, {
    title: "Radar · Camino para Diagrama de Secuencia",
    placeHolder: "Elige una HU (ej. 9.2, 10.2, 5.5, 4.1) para ver su flujo completo paso a paso",
    matchOnDescription: true,
    matchOnDetail: true,
  });
  if (elegida) await mostrarSecuenciaDe(elegida.hu);
}



const SECCIONES_BACK = [
  {
    orden: 1,
    clave: "fabrica",
    supracomponente: "Núcleo central · back/",
    titulo: "1. Fábrica central",
    carpeta: "back/Fabrica.js",
    descripcion: "Punto de entrada del Back: crea una sola vez cada repositorio, táctica, servicio y controlador y los conecta entre sí.",
    color: "#f59e0b",
  },
  {
    orden: 2,
    clave: "ctrl_back",
    supracomponente: "Supracomponente: Lógica de negocio · back/logica/",
    titulo: "2. Controladores (Back)",
    carpeta: "back/logica/controladores/",
    descripcion: "Reciben cada petición HTTP/SSE de /api, revisan precondiciones (sesión, rol, clave de sensor) y devuelven la respuesta JSON.",
    color: "#3b82f6",
  },
  {
    orden: 3,
    clave: "tactica",
    supracomponente: "Supracomponente: Lógica de negocio · back/logica/",
    titulo: "3. Tácticas (Seguridad y Disponibilidad)",
    carpeta: "back/logica/tacticas/",
    descripcion: "Protegen y vigilan el sistema: autenticación de sensores, control de acceso (sesión/rol), filtro de avisos y monitoreo.",
    color: "#16a34a",
  },
  {
    orden: 4,
    clave: "srv_back",
    supracomponente: "Supracomponente: Lógica de negocio · back/logica/",
    titulo: "4. Servicios (Reglas de negocio)",
    carpeta: "back/logica/servicios/",
    descripcion: "Ejecutan la lógica de negocio de cada HU, coordinan modelos/repositorios y emiten eventos en tiempo real por SSE.",
    color: "#8b5cf6",
  },
  {
    orden: 5,
    clave: "dto_back",
    supracomponente: "Supracomponente: Lógica de negocio · back/logica/",
    titulo: "5. DTO (Data Transfer Objects)",
    carpeta: "back/logica/dto/",
    descripcion: "Dan forma y validan los datos que entran y salen del Back; evitan exponer campos internos o contraseñas.",
    color: "#06b6d4",
  },
  {
    orden: 6,
    clave: "modelo",
    supracomponente: "Supracomponente: Lógica de negocio · back/logica/",
    titulo: "6. Modelos (Entidades del dominio)",
    carpeta: "back/logica/modelos/",
    descripcion: "Entidades del negocio con atributos privados (#) y sus reglas propias (aforo, semáforo, roles, ErrorDeNegocio).",
    color: "#ec4899",
  },
  {
    orden: 7,
    clave: "repo",
    supracomponente: "Supracomponente: Acceso a datos · back/datos/",
    titulo: "7. Repositorios",
    carpeta: "back/datos/repositorios/",
    descripcion: "Única capa que busca y guarda cada modelo en el almacén de datos (Repositorio base + 1 repositorio por entidad).",
    color: "#10b981",
  },
  {
    orden: 8,
    clave: "bd",
    supracomponente: "Supracomponente: Acceso a datos · back/datos/",
    titulo: "8. Base de datos y datos iniciales",
    carpeta: "back/datos/basedatos/",
    descripcion: "AlmacenEnMemoria (persistencia en ejecución) y semillas iniciales (campus, edificios, usuarios y catálogo de pruebas).",
    color: "#64748b",
  },
];

function recolectarClasesOrdenadas() {
  const porSeccionBack = new Map();
  SECCIONES_BACK.forEach((s) => porSeccionBack.set(s.clave, []));
  const rutasApi = [];
  const frontClases = [];

  for (const { uri, clases } of clasesPorArchivo.values()) {
    const rel = rutaCorta(uri);
    const capa = capaDe(rel);
    if (capa.clave === "prueba") continue;
    const hus = husEnCorto(uri);
    const carpeta = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/") + 1) : rel;

    for (const c of clases) {
      const entrada = {
        nombre: c.nombre,
        padre: c.padre || "",
        tipo: c.tipo,
        metodos: c.metodos || [],
        metodosDetalle: c.metodosDetalle || [],
        imports: c.imports || [],
        ctorParams: c.ctorParams || [],
        rel,
        archivo: rel.split("/").pop(),
        carpeta,
        capa,
        hus,
        uri,
        linea: c.linea,
      };
      if (porSeccionBack.has(capa.clave)) {
        porSeccionBack.get(capa.clave).push(entrada);
      } else if (capa.clave === "ruta_api") {
        rutasApi.push(entrada);
      } else {
        frontClases.push(entrada);
      }
    }
  }

  // Ordenar cada sección: clases base primero (Controlador, Repositorio, AlmacenEnMemoria), luego alfabético
  const esBase = (n) => /^(Fabrica|Controlador|Repositorio|AlmacenEnMemoria)$/.test(n);
  for (const lista of porSeccionBack.values()) {
    lista.sort((a, b) => Number(esBase(b.nombre)) - Number(esBase(a.nombre)) || a.nombre.localeCompare(b.nombre));
  }
  rutasApi.sort((a, b) => a.rel.localeCompare(b.rel));
  frontClases.sort((a, b) => a.capa.orden - b.capa.orden || a.nombre.localeCompare(b.nombre));

  return { porSeccionBack, rutasApi, frontClases };
}

async function buscarClase() {
  if (clasesPorArchivo.size === 0) await indexarTodo();
  const { porSeccionBack, rutasApi, frontClases } = recolectarClasesOrdenadas();
  const items = [
    {
      label: "$(list-tree) Abrir Mapa Visual Ordenado del Back (Fábrica → Controladores → Tácticas → Servicios → DTO → Modelos → Repos → BD)",
      description: "Vista completa con carpetas, descripciones y salto al código",
      detail: "Ideal para ubicar al instante cualquier clase que la profesora señale en el Diagrama de Clases de Entrega 4",
      accionMapaBack: true,
    },
  ];

  for (const sec of SECCIONES_BACK) {
    const lista = porSeccionBack.get(sec.clave) || [];
    if (lista.length === 0) continue;
    items.push(separador(`${sec.titulo} · ${sec.carpeta} (${lista.length})`));
    for (const c of lista) {
      const hereda = c.padre ? ` extends ${c.padre}` : "";
      const mets = c.metodos.slice(0, 5).join(", ");
      items.push({
        label: `${c.tipo === "class" ? "$(symbol-class)" : "$(symbol-function)"} ${c.nombre}${hereda}`,
        description: `Carpeta: ${sec.carpeta} · ${c.hus}`,
        detail: `${sec.titulo.replace(/^\d+\.\s*/, "")} — ${mets ? `Métodos: ${mets} · ` : ""}${c.rel}`,
        uso: { uri: c.uri, linea: c.linea },
      });
    }
  }

  if (rutasApi.length) {
    items.push(separador(`9. Rutas API (Next.js) · front/app/api/ (${rutasApi.length})`));
    for (const c of rutasApi) {
      items.push({
        label: `$(globe) ${c.nombre} — ${c.rel.replace(/^front\/app\//, "/")}`,
        description: `Carpeta: ${c.carpeta} · ${c.hus}`,
        detail: c.rel,
        uso: { uri: c.uri, linea: c.linea },
      });
    }
  }

  if (frontClases.length) {
    items.push(separador(`10. Front (Pantallas, Vistas, Controladores, Validadores, Servicios, DTO) (${frontClases.length})`));
    for (const c of frontClases) {
      const mets = c.metodos.slice(0, 4).join(", ");
      items.push({
        label: `${c.tipo === "class" ? "$(symbol-class)" : "$(symbol-function)"} ${c.nombre}`,
        description: `${c.capa.nombre} · Carpeta: ${c.carpeta} · ${c.hus}`,
        detail: `${mets ? `Métodos: ${mets} · ` : ""}${c.rel}`,
        uso: { uri: c.uri, linea: c.linea },
      });
    }
  }

  const elegido = await vscode.window.showQuickPick(items, {
    title: "Radar · Clases ordenadas del Back y Front (Entrega 4)",
    placeHolder: "Escribe una clase, carpeta (dto, modelos, repositorios, tacticas) o método (ej. Fabrica, AvisoDTO)",
    matchOnDescription: true,
    matchOnDetail: true,
  });
  if (!elegido) return;
  if (elegido.accionMapaBack) await mostrarMapaBack();
  else if (elegido.uso) await abrirEn(elegido.uso.uri, elegido.uso.linea);
}

function construirGrafoBack(porSeccionBack) {
  const porNombre = new Map();
  const porMinuscula = new Map();

  for (const sec of SECCIONES_BACK) {
    for (const c of porSeccionBack.get(sec.clave) || []) {
      const nodo = {
        ...c,
        secClave: sec.clave,
        secTitulo: sec.titulo,
        secCarpeta: sec.carpeta,
        secColor: sec.color,
        secOrden: sec.orden,
        deps: [],
      };
      porNombre.set(c.nombre, nodo);
      porMinuscula.set(c.nombre.toLowerCase(), c.nombre);
    }
  }

  const alias = {
    eventos: "EventosEnVivoServicio",
    almacen: "AlmacenEnMemoria",
    estacionamientos: "EstacionamientoRepositorio",
    movimientos: "MovimientoRepositorio",
    rechazos: "AvisoRechazadoRepositorio",
    incidencias: "IncidenciaRepositorio",
    edificios: "EdificioRepositorio",
    usuarios: "UsuarioRepositorio",
    sesiones: "SesionRepositorio",
    vehiculos: "VehiculoRepositorio",
    favoritos: "FavoritoRepositorio",
    nrcs: "NrcRepositorio",
    catalogoNrc: "CatalogoNrcRepositorio",
    lecturas: "LecturaDePlacaRepositorio",
    filtro: "FiltroDeAvisos",
    monitor: "MonitorDeSensores",
    acceso: "ControlDeAcceso",
    autenticador: "AutenticadorDeSensores",
    aforo: "AforoServicio",
    cuenta: "CuentaServicio",
    vigia: "VigiaDeDatos",
  };

  for (const nodo of porNombre.values()) {
    const setDeps = new Set();
    const agregar = (cand) => {
      if (!cand || cand === nodo.nombre) return;
      if (porNombre.has(cand)) { setDeps.add(cand); return; }
      const low = cand.toLowerCase();
      if (porMinuscula.has(low) && porMinuscula.get(low) !== nodo.nombre) {
        setDeps.add(porMinuscula.get(low));
        return;
      }
      if (alias[cand] && porNombre.has(alias[cand]) && alias[cand] !== nodo.nombre) {
        setDeps.add(alias[cand]);
      }
    };
    if (nodo.padre) agregar(nodo.padre);
    (nodo.imports || []).forEach(agregar);
    (nodo.ctorParams || []).forEach(agregar);
    if (nodo.secClave === "repo" && nodo.nombre !== "Repositorio" && porNombre.has("AlmacenEnMemoria")) {
      setDeps.add("AlmacenEnMemoria");
    }
    nodo.deps = [...setDeps];
  }

  const cadenas = {};
  for (const nodo of porNombre.values()) {
    const visitados = new Set([nodo.nombre]);
    const cola = [{ nombre: nodo.nombre, nivel: 0 }];
    while (cola.length > 0) {
      const { nombre, nivel } = cola.shift();
      if (nivel >= 2) continue;
      const cur = porNombre.get(nombre);
      if (!cur) continue;
      const maxVecinos = nodo.nombre === "Fabrica" ? 12 : 25;
      let agregados = 0;
      for (const dep of cur.deps) {
        if (dep === "Controlador" || dep === "Repositorio") continue;
        if (!visitados.has(dep) && agregados < maxVecinos) {
          visitados.add(dep);
          cola.push({ nombre: dep, nivel: nivel + 1 });
          agregados++;
        }
      }
    }

    const lista = [...visitados]
      .map((n) => porNombre.get(n))
      .filter(Boolean)
      .sort((a, b) => {
        if (a.nombre === nodo.nombre) return -1;
        if (b.nombre === nodo.nombre) return 1;
        return a.secOrden - b.secOrden || a.nombre.localeCompare(b.nombre);
      });

    cadenas[nodo.nombre] = lista.map((x) => ({
      nombre: x.nombre,
      padre: x.padre,
      secTitulo: x.secTitulo,
      secCarpeta: x.secCarpeta,
      secColor: x.secColor,
      rel: x.rel,
      hus: x.hus,
      uri: x.uri.toString(),
      linea: x.linea,
      metodos: (x.metodosDetalle || []).slice(0, 8),
    }));
  }

  return { porNombre, cadenas };
}

function renderSvgClasesBack(porSeccionBack, grafo) {
  const colW = 248;
  const colGap = 22;
  const boxW = 226;
  const boxGapY = 12;
  const padX = 24;

  const columnas = [
    { id: "col-ctrl", titulo: "Controladores", carpeta: "back/logica/controladores/", color: "#3b82f6", supra: "logica", items: porSeccionBack.get("ctrl_back") || [] },
    { id: "col-srv", titulo: "Servicios", carpeta: "back/logica/servicios/", color: "#8b5cf6", supra: "logica", items: porSeccionBack.get("srv_back") || [] },
    { id: "col-tac", titulo: "Tácticas", carpeta: "back/logica/tacticas/", color: "#16a34a", supra: "logica", items: porSeccionBack.get("tactica") || [] },
    { id: "col-dto", titulo: "DTO", carpeta: "back/logica/dto/", color: "#06b6d4", supra: "logica", items: porSeccionBack.get("dto_back") || [] },
    { id: "col-mod", titulo: "Modelos", carpeta: "back/logica/modelos/", color: "#ec4899", supra: "logica", items: porSeccionBack.get("modelo") || [] },
    { id: "col-dat", titulo: "Repositorios y Base de datos", carpeta: "back/datos/", color: "#10b981", supra: "datos", items: [...(porSeccionBack.get("repo") || []), ...(porSeccionBack.get("bd") || [])] },
  ];

  const W = padX * 2 + columnas.length * colW + (columnas.length - 1) * colGap + 30;
  const fabricaY = 58;
  const fabricaH = 92;
  const fabricaW = 360;
  const fabricaX = Math.round((W - fabricaW) / 2);

  const supraTopY = fabricaY + fabricaH + 34;
  const colHeaderY = supraTopY + 34;
  const cardsStartY = colHeaderY + 42;

  const coords = new Map();
  let maxColBottom = cardsStartY + 200;

  const fabricaList = porSeccionBack.get("fabrica") || [];
  if (fabricaList[0]) {
    coords.set(fabricaList[0].nombre, {
      x: fabricaX, y: fabricaY, w: fabricaW, h: fabricaH,
      cx: fabricaX + fabricaW / 2, cy: fabricaY + fabricaH / 2,
    });
  }

  const colPos = [];
  columnas.forEach((col, ci) => {
    const x = padX + ci * (colW + colGap) + (col.supra === "datos" ? 18 : 0);
    let cy = cardsStartY;
    const boxes = [];
    for (const c of col.items) {
      const metsVisibles = (c.metodos || []).slice(0, 4);
      const h = 44 + metsVisibles.length * 14 + 10;
      const bx = x + Math.floor((colW - boxW) / 2);
      boxes.push({ c, x: bx, y: cy, w: boxW, h, metsVisibles, color: col.color });
      coords.set(c.nombre, { x: bx, y: cy, w: boxW, h, cx: bx + boxW / 2, cy: cy + h / 2 });
      cy += h + boxGapY;
    }
    colPos.push({ col, x, bottomY: cy + 10, boxes });
    if (cy + 20 > maxColBottom) maxColBottom = cy + 20;
  });

  const H = maxColBottom + 44;
  const parts = [];
  parts.push(`<svg id="backSvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="background:#ffffff;border-radius:10px;display:block;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;">`);
  parts.push(`<defs>
    <marker id="depArr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8"/>
    </marker>
    <marker id="depArrHi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#ea580c"/>
    </marker>
  </defs>`);

  parts.push(`<text x="24" y="32" font-size="18" font-weight="800" fill="#0f172a">Diagrama de Clases del Back (Interactivo) — Clic en cualquier clase para abrir su ruta en pestañas</text>`);

  const logX = padX - 8;
  const logW = 5 * colW + 4 * colGap + 16;
  const datX = colPos[5].x - 8;
  const datW = colW + 16;
  const supraH = maxColBottom - supraTopY;

  parts.push(`<rect x="${logX}" y="${supraTopY}" width="${logW}" height="${supraH}" rx="10" fill="#f8fafc" stroke="#64748b" stroke-width="1.5" stroke-dasharray="6,4"/>`);
  parts.push(`<text x="${logX + 14}" y="${supraTopY + 22}" font-size="13" font-weight="800" fill="#1e3a8a">Supracomponente: Lógica de negocio [back/logica/]</text>`);

  parts.push(`<rect x="${datX}" y="${supraTopY}" width="${datW}" height="${supraH}" rx="10" fill="#f0fdf4" stroke="#15803d" stroke-width="1.5" stroke-dasharray="6,4"/>`);
  parts.push(`<text x="${datX + 12}" y="${supraTopY + 22}" font-size="12.5" font-weight="800" fill="#166534">Acceso a datos [back/datos/]</text>`);

  colPos.forEach(({ col, x }) => {
    parts.push(`<rect x="${x}" y="${colHeaderY}" width="${colW}" height="${maxColBottom - colHeaderY - 12}" rx="8" fill="#ffffff" stroke="${col.color}" stroke-width="1.3" stroke-opacity="0.65"/>`);
    parts.push(`<rect x="${x}" y="${colHeaderY}" width="${colW}" height="32" rx="8" fill="${col.color}" fill-opacity="0.14"/>`);
    parts.push(`<text x="${x + 10}" y="${colHeaderY + 15}" font-size="11.5" font-weight="800" fill="#0f172a">${escaparHtml(col.titulo)} (${col.items.length})</text>`);
    parts.push(`<text x="${x + 10}" y="${colHeaderY + 28}" font-size="9.5" fill="#475569">${escaparHtml(col.carpeta)}</text>`);
  });

  parts.push(`<g id="edgesLayer">`);
  for (const nodo of grafo.porNombre.values()) {
    if (nodo.nombre === "Fabrica") continue;
    const a = coords.get(nodo.nombre);
    if (!a) continue;
    for (const dep of nodo.deps) {
      if (dep === "Controlador" || dep === "Repositorio") continue;
      const b = coords.get(dep);
      if (!b) continue;
      const x1 = a.cx < b.cx ? a.x + a.w : (a.cx > b.cx ? a.x : a.cx);
      const y1 = a.cy;
      const x2 = a.cx < b.cx ? b.x : (a.cx > b.cx ? b.x + b.w : b.cx);
      const y2 = b.cy;
      const mx = Math.round((x1 + x2) / 2);
      parts.push(`<path class="dep-edge" data-from="${escaparHtml(nodo.nombre)}" data-to="${escaparHtml(dep)}" d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="#cbd5e1" stroke-width="1.1" stroke-opacity="0.45" marker-end="url(#depArr)"/>`);
    }
  }
  parts.push(`</g>`);

  if (fabricaList[0]) {
    const f = fabricaList[0];
    parts.push(`<g class="cls-svg" data-name="${escaparHtml(f.nombre)}" style="cursor:pointer;">`);
    parts.push(`<rect class="cls-rect" x="${fabricaX}" y="${fabricaY}" width="${fabricaW}" height="${fabricaH}" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="2.4"/>`);
    parts.push(`<text x="${fabricaX + fabricaW / 2}" y="${fabricaY + 20}" text-anchor="middle" font-size="13" font-weight="800" fill="#78350f">1. Fabrica (clase central · back/Fabrica.js)</text>`);
    parts.push(`<line x1="${fabricaX}" y1="${fabricaY + 29}" x2="${fabricaX + fabricaW}" y2="${fabricaY + 29}" stroke="#d97706" stroke-width="1"/>`);
    parts.push(`<text x="${fabricaX + 12}" y="${fabricaY + 47}" font-size="10.5" fill="#1e293b">+ static obtener(): Fabrica · + constructor()</text>`);
    parts.push(`<text x="${fabricaX + 12}" y="${fabricaY + 63}" font-size="10.5" fill="#1e293b">+ vigilarSensores() · crea repos → tácticas → servicios → ctrl</text>`);
    parts.push(`<text x="${fabricaX + 12}" y="${fabricaY + 80}" font-size="9.5" font-style="italic" fill="#92400e">Clic para abrir Fabrica.js y ver sus conexiones</text>`);
    parts.push(`</g>`);
  }

  colPos.forEach(({ boxes }) => {
    for (const b of boxes) {
      const { c, x, y, w, h, metsVisibles, color } = b;
      const titulo = c.padre ? `${c.nombre} : ${c.padre}` : c.nombre;
      parts.push(`<g class="cls-svg" data-name="${escaparHtml(c.nombre)}" style="cursor:pointer;">`);
      parts.push(`<rect class="cls-rect" x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#ffffff" stroke="${color}" stroke-width="1.7"/>`);
      parts.push(`<rect x="${x}" y="${y}" width="${w}" height="24" rx="6" fill="${color}" fill-opacity="0.14"/>`);
      parts.push(`<text x="${x + 8}" y="${y + 16}" font-size="11" font-weight="800" fill="#0f172a">${escaparHtml(truncar(titulo, 30))}</text>`);
      parts.push(`<text x="${x + 8}" y="${y + 36}" font-size="9" fill="#64748b">${escaparHtml(truncar(c.hus, 32))}</text>`);
      metsVisibles.forEach((m, mi) => {
        parts.push(`<text x="${x + 8}" y="${y + 50 + mi * 14}" font-size="9.8" fill="#1e293b">+ ${escaparHtml(truncar(m, 31))}</text>`);
      });
      parts.push(`</g>`);
    }
  });

  parts.push(`</svg>`);
  return parts.join("\n");
}

function renderHtmlMapaBack(porSeccionBack) {
  const grafo = construirGrafoBack(porSeccionBack);
  const svgDiagrama = renderSvgClasesBack(porSeccionBack, grafo);
  const cadenasJson = JSON.stringify(grafo.cadenas).replace(/</g, "\\u003c");

  const rutaPills = SECCIONES_BACK.map((sec) => {
    const count = (porSeccionBack.get(sec.clave) || []).length;
    return `<span class="route-pill" style="border-color:${sec.color};">
      <span class="dot" style="background:${sec.color};"></span>
      <span>${escaparHtml(sec.titulo)}</span>
      <span class="cnt">${count}</span>
    </span>`;
  }).join('<span class="arrow">→</span>');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); background: var(--vscode-editor-background); padding: 14px 18px 40px; line-height: 1.45; }
    h1 { margin: 0 0 4px; font-size: 1.25rem; }
    .sub { color: var(--vscode-descriptionForeground); margin: 0 0 10px; font-size: 0.88rem; }
    .toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px; }
    .search-bar { flex: 1; min-width: 240px; max-width: 400px; padding: 6px 10px; border-radius: 6px; border: 1px solid var(--vscode-input-border, var(--vscode-panel-border)); background: var(--vscode-input-background); color: var(--vscode-input-foreground); font-size: 0.88rem; }
    .tool-btn { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); border: 1px solid var(--vscode-panel-border); border-radius: 6px; padding: 5px 10px; font-size: 0.82rem; font-weight: 600; cursor: pointer; }
    .tool-btn:hover { background: var(--vscode-button-secondaryHoverBackground); }
    .primary-btn { background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; border-radius: 6px; padding: 6px 12px; font-size: 0.82rem; font-weight: 700; cursor: pointer; }
    .primary-btn:hover { background: var(--vscode-button-hoverBackground); }
    .chk-wrap { display: inline-flex; align-items: center; gap: 5px; font-size: 0.82rem; cursor: pointer; }
    .route-wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; padding: 8px 10px; border-radius: 8px; background: var(--vscode-sideBar-background); border: 1px solid var(--vscode-panel-border); margin-bottom: 12px; }
    .route-pill { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 999px; border: 1.5px solid; font-size: 0.77rem; font-weight: 700; }
    .dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
    .cnt { opacity: 0.7; }
    .arrow { opacity: 0.5; font-weight: 800; }
    .chain-panel { background: var(--vscode-sideBar-background); border: 2px solid #f59e0b; border-radius: 10px; padding: 12px 14px; margin-bottom: 12px; display: none; }
    .chain-panel.open { display: block; }
    .chain-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
    .chain-list { display: flex; flex-wrap: wrap; gap: 8px; }
    .chain-card { background: var(--vscode-editor-background); border: 1px solid var(--vscode-panel-border); border-radius: 8px; padding: 8px 10px; min-width: 220px; max-width: 310px; }
    .chain-card.main-cls { border: 2px solid #f59e0b; }
    .chain-title { font-size: 0.86rem; font-weight: 800; margin-bottom: 2px; cursor: pointer; color: var(--vscode-textLink-foreground); }
    .chain-title:hover { text-decoration: underline; }
    .chain-path { font-size: 0.75rem; color: var(--vscode-descriptionForeground); margin-bottom: 5px; word-break: break-all; }
    .met-btn { background: var(--vscode-textCodeBlock-background); color: var(--vscode-foreground); border: 1px solid var(--vscode-panel-border); border-radius: 4px; padding: 2px 6px; font-size: 0.74rem; margin: 2px 3px 2px 0; cursor: pointer; display: inline-block; }
    .met-btn:hover { border-color: #f59e0b; }
    .svg-stage { background: #ffffff; border: 2px solid var(--vscode-panel-border); border-radius: 10px; padding: 10px; overflow: auto; max-height: 76vh; }
    .svg-inner { transform-origin: top left; transition: transform 0.15s ease; display: inline-block; }
    .cls-svg.dim { opacity: 0.22; }
    .cls-svg.active .cls-rect { stroke: #ea580c !important; stroke-width: 3.4px !important; fill: #fffbeb !important; }
    .cls-svg.in-chain .cls-rect { stroke: #f59e0b !important; stroke-width: 2.6px !important; fill: #fefce8 !important; }
    .dep-edge.hi { stroke: #ea580c !important; stroke-width: 2.4px !important; stroke-opacity: 1 !important; marker-end: url(#depArrHi) !important; }
  </style>
</head>
<body>
  <h1>Diagrama de Clases del Back (Gráfico e Interactivo)</h1>
  <p class="sub">Haz clic en cualquier clase (ej. <strong>AvisoControlador</strong>) para ver su ruta ordenada, sus métodos clicables y <strong>abrir automáticamente todos sus archivos relacionados en pestañas en orden</strong>.</p>

  <div class="toolbar">
    <input class="search-bar" id="buscador" type="text" placeholder="Buscar clase en el diagrama (ej. AvisoControlador, Incidencia, DTO)..." />
    <button class="tool-btn" id="zoomOutBtn">− Alejar</button>
    <button class="tool-btn" id="zoomResetBtn">100%</button>
    <button class="tool-btn" id="zoomInBtn">+ Acercar</button>
    <button class="tool-btn" id="clearSelBtn">Limpiar selección</button>
    <label class="chk-wrap"><input type="checkbox" id="autoAbrirChk" checked /> Abrir cadena en pestañas al hacer clic</label>
  </div>

  <div class="route-wrap">${rutaPills}</div>

  <div class="chain-panel" id="chainPanel">
    <div class="chain-head">
      <strong id="chainTitle">Ruta seleccionada</strong>
      <div>
        <button class="primary-btn" id="openChainBtn">📂 Abrir TODOS los archivos de esta ruta en pestañas (en orden)</button>
      </div>
    </div>
    <div class="chain-list" id="chainList"></div>
  </div>

  <div class="svg-stage" id="svgStage">
    <div class="svg-inner" id="svgInner">${svgDiagrama}</div>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    const CADENAS = ${cadenasJson};
    let zoom = 0.72;
    let seleccionada = null;

    const svgInner = document.getElementById('svgInner');
    const aplicarZoom = () => { if (svgInner) svgInner.style.transform = 'scale(' + zoom + ')'; };
    aplicarZoom();

    document.getElementById('zoomInBtn').addEventListener('click', () => { zoom = Math.min(1.6, +(zoom + 0.12).toFixed(2)); aplicarZoom(); });
    document.getElementById('zoomOutBtn').addEventListener('click', () => { zoom = Math.max(0.4, +(zoom - 0.12).toFixed(2)); aplicarZoom(); });
    document.getElementById('zoomResetBtn').addEventListener('click', () => { zoom = 1; aplicarZoom(); });

    function limpiarSeleccion() {
      seleccionada = null;
      document.getElementById('chainPanel').classList.remove('open');
      document.querySelectorAll('.cls-svg').forEach(el => el.classList.remove('dim', 'active', 'in-chain'));
      document.querySelectorAll('.dep-edge').forEach(el => el.classList.remove('hi'));
    }

    document.getElementById('clearSelBtn').addEventListener('click', limpiarSeleccion);

    function seleccionarClase(nombre, dispararApertura) {
      const cadena = CADENAS[nombre];
      if (!cadena) return;
      seleccionada = nombre;
      const enCadena = new Set(cadena.map(x => x.nombre));

      document.querySelectorAll('.cls-svg').forEach(el => {
        const n = el.dataset.name;
        el.classList.remove('dim', 'active', 'in-chain');
        if (n === nombre) el.classList.add('active');
        else if (enCadena.has(n)) el.classList.add('in-chain');
        else el.classList.add('dim');
      });

      document.querySelectorAll('.dep-edge').forEach(el => {
        const ok = enCadena.has(el.dataset.from) && enCadena.has(el.dataset.to);
        el.classList.toggle('hi', ok);
      });

      document.getElementById('chainTitle').textContent = 'Ruta ordenada desde ' + nombre + ' (' + cadena.length + ' archivo' + (cadena.length === 1 ? '' : 's') + '):';
      const listEl = document.getElementById('chainList');
      listEl.innerHTML = '';
      cadena.forEach((item, idx) => {
        const card = document.createElement('div');
        card.className = 'chain-card' + (idx === 0 ? ' main-cls' : '');
        const title = document.createElement('div');
        title.className = 'chain-title';
        title.textContent = (idx + 1) + '. ' + item.nombre + (item.padre ? ' extends ' + item.padre : '');
        title.addEventListener('click', () => vscode.postMessage({ comando: 'abrir', uri: item.uri, linea: item.linea }));

        const pathEl = document.createElement('div');
        pathEl.className = 'chain-path';
        pathEl.textContent = item.rel + ' · ' + item.hus;

        card.appendChild(title);
        card.appendChild(pathEl);

        if (item.metodos && item.metodos.length) {
          const metsWrap = document.createElement('div');
          item.metodos.forEach(m => {
            const btn = document.createElement('button');
            btn.className = 'met-btn';
            btn.textContent = m.firma;
            btn.addEventListener('click', () => vscode.postMessage({ comando: 'abrir', uri: item.uri, linea: m.linea }));
            metsWrap.appendChild(btn);
          });
          card.appendChild(metsWrap);
        }
        listEl.appendChild(card);
      });

      document.getElementById('chainPanel').classList.add('open');

      if (dispararApertura && document.getElementById('autoAbrirChk').checked) {
        vscode.postMessage({
          comando: 'abrirCadena',
          archivos: cadena.map(x => ({ uri: x.uri, linea: x.linea, nombre: x.nombre })),
        });
      }
    }

    document.getElementById('openChainBtn').addEventListener('click', () => {
      if (!seleccionada || !CADENAS[seleccionada]) return;
      const cadena = CADENAS[seleccionada];
      vscode.postMessage({
        comando: 'abrirCadena',
        archivos: cadena.map(x => ({ uri: x.uri, linea: x.linea, nombre: x.nombre })),
      });
    });

    document.querySelectorAll('.cls-svg').forEach(el => {
      el.addEventListener('click', () => seleccionarClase(el.dataset.name, true));
    });

    document.getElementById('buscador').addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) { limpiarSeleccion(); return; }
      const match = Object.keys(CADENAS).find(n => n.toLowerCase().includes(q));
      if (match) seleccionarClase(match, false);
    });
  </script>
</body>
</html>`;
}

async function mostrarMapaBack() {
  if (clasesPorArchivo.size === 0) await indexarTodo();
  const { porSeccionBack } = recolectarClasesOrdenadas();
  const panel = vscode.window.createWebviewPanel(
    "radarHUMapaBack",
    "Diagrama de Clases · Back",
    vscode.ViewColumn.Beside,
    { enableScripts: true, retainContextWhenHidden: true }
  );
  panel.webview.html = renderHtmlMapaBack(porSeccionBack);
  panel.webview.onDidReceiveMessage(async (msg) => {
    if (msg.comando === "abrir" && msg.uri) {
      const editor = await vscode.window.showTextDocument(vscode.Uri.parse(msg.uri), {
        viewColumn: vscode.ViewColumn.One,
        preview: false,
      });
      const pos = new vscode.Position(msg.linea || 0, 0);
      editor.selection = new vscode.Selection(pos, pos);
      editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter);
    } else if (msg.comando === "abrirCadena" && Array.isArray(msg.archivos) && msg.archivos.length) {
      const lista = msg.archivos.slice(0, 10);
      for (const a of lista) {
        const ed = await vscode.window.showTextDocument(vscode.Uri.parse(a.uri), {
          viewColumn: vscode.ViewColumn.One,
          preview: false,
          preserveFocus: true,
        });
        const pos = new vscode.Position(a.linea || 0, 0);
        ed.selection = new vscode.Selection(pos, pos);
        ed.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter);
      }
      const principal = lista[0];
      const ed0 = await vscode.window.showTextDocument(vscode.Uri.parse(principal.uri), {
        viewColumn: vscode.ViewColumn.One,
        preview: false,
        preserveFocus: false,
      });
      const pos0 = new vscode.Position(principal.linea || 0, 0);
      ed0.selection = new vscode.Selection(pos0, pos0);
      ed0.revealRange(new vscode.Range(pos0, pos0), vscode.TextEditorRevealType.InCenter);
      vscode.window.showInformationMessage(`Abiertos ${lista.length} archivos en orden desde ${principal.nombre}.`);
    }
  });
}

async function mostrarArchivosDe(hu) {
  const h = historias.get(hu);
  if (!h) return;
  const vistos = new Map();
  for (const u of h.usos) {
    const clave = u.uri.toString();
    if (!vistos.has(clave) || (u.detalle && !vistos.get(clave).detalle)) vistos.set(clave, u);
  }
  const archivos = [...vistos.values()]
    .map((u) => ({ u, capa: capaDe(vscode.workspace.asRelativePath(u.uri)) }))
    .sort((a, b) => a.capa.orden - b.capa.orden || a.u.uri.path.localeCompare(b.u.uri.path))
    .map(({ u, capa }) => {
      const relativa = rutaCorta(u.uri);
      const archivo = relativa.split("/").pop();
      return {
        label: `${capa.icono} ${u.detalle || archivo}`,
        description: `${capa.nombre} · ${archivo}`,
        detail: relativa,
        uso: u,
      };
    });

  const items = [
    {
      label: `$(type-hierarchy-sub) Ver camino completo para Diagrama de Secuencia (HU ${hu})`,
      description: "Actores, pasos, métodos, rutas HTTP y ramas alt/error",
      detail: "Abre el panel visual con el flujo listo para dibujar en vivo durante la defensa",
      accionSecuencia: true,
    },
    separador("Archivos de la HU (ordenados de Front a Back y Pruebas)"),
    ...archivos,
  ];

  const elegido = await vscode.window.showQuickPick(items, {
    title: titulo(hu),
    placeHolder: "Abre el camino de secuencia o elige un archivo para ir a su línea",
    matchOnDescription: true,
    matchOnDetail: true,
  });
  if (!elegido) return;
  if (elegido.accionSecuencia) await mostrarSecuenciaDe(hu);
  else if (elegido.uso) await abrirEn(elegido.uso.uri, elegido.uso.linea);
}

// --- Analizador del camino para Diagrama de Secuencia ---

function extraerMetodos(texto, lineaEtiqueta) {
  const metodos = [];
  const claseM = texto.match(/export\s+(?:default\s+)?class\s+([A-Za-z0-9_]+)/);
  const clase = claseM ? claseM[1] : null;
  const regexMetodo = /^\s*(?:static\s+)?(?:async\s+)?([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)\s*\{/gm;
  let m;
  const ignorar = new Set(["constructor", "if", "for", "while", "switch", "catch", "function", "return", "estadosPorMotivo"]);
  while ((m = regexMetodo.exec(texto)) !== null) {
    const nombre = m[1];
    if (ignorar.has(nombre)) continue;
    const linea = texto.slice(0, m.index).split("\n").length - 1;
    const cerca = Math.abs(linea - lineaEtiqueta) <= 8;
    metodos.push({ firma: `${nombre}(${m[2].trim()})`, linea, cerca });
  }
  const priorizados = metodos.filter((x) => x.cerca);
  const elegidos = (priorizados.length ? priorizados : metodos).slice(0, 4).map((x) => x.firma);
  return { clase, metodos: elegidos };
}

function extraerRutasHTTP(texto, rutaRelativa) {
  const rutas = [];
  if (/front\/app\/api\/.*route\.js$/.test(rutaRelativa)) {
    const apiPath = "/" + rutaRelativa.replace(/^front\/app\//, "").replace(/\/route\.js$/, "").replace(/\[([^\]]+)\]/g, ":$1");
    const verbos = [...texto.matchAll(/export\s+async\s+function\s+(GET|POST|PATCH|PUT|DELETE)\b/g)].map((m) => m[1]);
    for (const v of verbos) rutas.push(`${v} ${apiPath}`);
  }
  const fetchMatches = [...texto.matchAll(/(GET|POST|PATCH|PUT|DELETE)\s+(\/api\/[a-zA-Z0-9_/:?=&|-]+)/g)];
  for (const fm of fetchMatches) {
    const cand = `${fm[1]} ${fm[2]}`;
    if (!rutas.includes(cand)) rutas.push(cand);
  }
  return rutas.slice(0, 4);
}

function escaparHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function construirSecuenciaDe(hu) {
  const h = historias.get(hu);
  const vistos = new Map();
  for (const u of h.usos) {
    const clave = u.uri.toString();
    if (!vistos.has(clave) || (u.detalle && !vistos.get(clave).detalle)) vistos.set(clave, u);
  }

  const nodos = [];
  const pruebas = [];
  const rutasHTTP = new Set();
  const motivosError = new Set();
  let requiereAdmin = false;
  let requiereSesion = false;
  let requiereSensor = false;
  let emiteSSE = false;
  const eventosSSE = new Set();
  let tieneValidador = false;

  for (const u of vistos.values()) {
    const rel = rutaCorta(u.uri);
    const capa = capaDe(rel);
    let texto = "";
    try {
      texto = Buffer.from(await vscode.workspace.fs.readFile(u.uri)).toString("utf8");
    } catch {}

    const { clase, metodos } = extraerMetodos(texto, u.linea);
    const rutas = extraerRutasHTTP(texto, rel);
    rutas.forEach((r) => rutasHTTP.add(r));

    const detalleTexto = (u.detalle || "") + " " + (h.nombre || "");
    if (/\/admin\//.test(rel) || /solo administrador|pantalla administrar/i.test(detalleTexto)) requiereAdmin = true;
    if (/usuarioDe\(|sinSesion\(/.test(texto)) requiereSesion = true;
    if (/autenticador\.verificar|x-clave-sensor/.test(texto)) requiereSensor = true;
    if (/\.emitir\(\s*["'`]([A-Z0-9_]+)["'`]/.test(texto)) {
      emiteSSE = true;
      for (const em of texto.matchAll(/\.emitir\(\s*["'`]([A-Z0-9_]+)["'`]/g)) eventosSSE.add(em[1]);
    }
    if (capa.clave === "validador") tieneValidador = true;
    const estM = texto.match(/estadosPorMotivo\s*\(\)\s*\{[\s\S]*?return\s*\{([^}]+)\}/);
    if (estM) {
      for (const par of estM[1].split(",")) {
        const limpio = par.trim();
        if (limpio) motivosError.add(limpio);
      }
    }

    let nombreCaja = clase || rel.split("/").pop().replace(/\.js$/, "");
    if (nombreCaja === "page" && /front\/app\//.test(rel)) {
      const rutaPag = "/" + rel.replace(/^front\/app\//, "").replace(/\/page\.js$/, "").replace(/^page\.js$/, "");
      nombreCaja = `page (${rutaPag})`;
    } else if (nombreCaja === "route" && /front\/app\/api\//.test(rel)) {
      const rutaApi = "/" + rel.replace(/^front\/app\//, "").replace(/\/route\.js$/, "").replace(/\[([^\]]+)\]/g, ":$1");
      nombreCaja = `route (${rutaApi})`;
    }

    const item = {
      uri: u.uri.toString(),
      linea: u.linea,
      rel,
      archivo: rel.split("/").pop(),
      clase: nombreCaja,
      metodos,
      rutas,
      detalle: u.detalle || "",
      capa,
    };

    if (capa.clave === "prueba") pruebas.push(item);
    else if (capa.clave !== "front_otro") nodos.push(item);
  }

  nodos.sort((a, b) => a.capa.orden - b.capa.orden || a.rel.localeCompare(b.rel));
  pruebas.sort((a, b) => a.rel.localeCompare(b.rel));

  let actor = "Usuario (Estudiante / Profesor)";
  if (requiereSensor && !nodos.some((n) => n.capa.clave === "pantalla")) actor = "Sensor / Simulador (externo)";
  else if (requiereAdmin) actor = "Administrador / Vigilancia";

  // Agrupar participantes en orden lógico de izquierda a derecha
  const participantes = [actor];
  for (const n of nodos) {
    const etiq = `${n.clase}`;
    if (!participantes.includes(etiq)) participantes.push(etiq);
  }
  if (nodos.some((n) => n.capa.clave === "repo") && !participantes.includes("AlmacenEnMemoria")) {
    participantes.push("AlmacenEnMemoria");
  }
  if (emiteSSE && !participantes.includes("EventosEnVivoServicio (SSE)")) {
    participantes.push("EventosEnVivoServicio (SSE)");
  }

  // Construir pasos numerados
  const pasos = [];
  let anterior = actor;
  for (const n of nodos) {
    let accion = n.detalle || n.capa.nombre;
    if (n.capa.clave === "ruta_api" && n.rutas.length) {
      accion = `fetch ${n.rutas.join(" / ")} — ${accion}`;
    } else if (n.metodos.length) {
      accion = `${n.metodos[0]} — ${accion}`;
    }
    pasos.push({
      num: pasos.length + 1,
      desde: anterior,
      hacia: n.clase,
      capa: n.capa.nombre,
      lado: n.capa.lado,
      accion,
      metodos: n.metodos,
      rutas: n.rutas,
      rel: n.rel,
      uri: n.uri,
      linea: n.linea,
    });
    if (n.capa.clave !== "validador" && n.capa.clave !== "dto_front" && n.capa.clave !== "dto_back" && n.capa.clave !== "tactica") {
      anterior = n.clase;
    }
  }

  if (nodos.some((n) => n.capa.clave === "repo")) {
    pasos.push({
      num: pasos.length + 1,
      desde: anterior,
      hacia: "AlmacenEnMemoria",
      capa: "Persistencia",
      lado: "Datos",
      accion: "Lee o guarda el registro en memoria (única capa que toca los datos)",
      metodos: [],
      rutas: [],
      rel: "back/datos/basedatos/AlmacenEnMemoria.js",
      uri: null,
      linea: 0,
    });
  }

  if (emiteSSE) {
    const listaEv = [...eventosSSE].join(", ");
    pasos.push({
      num: pasos.length + 1,
      desde: nodos.find((n) => n.capa.clave === "srv_back")?.clase || anterior,
      hacia: "EventosEnVivoServicio (SSE)",
      capa: "Tiempo real",
      lado: "Back",
      accion: `emitir(${listaEv || "evento"}) → actualiza pantallas suscritas a GET /api/eventos`,
      metodos: [],
      rutas: ["GET /api/eventos"],
      rel: "back/logica/servicios/EventosEnVivoServicio.js",
      uri: null,
      linea: 0,
    });
  }

  const dtoBack = nodos.find((n) => n.capa.clave === "dto_back");
  if (nodos.some((n) => n.capa.clave === "ctrl_back")) {
    const ctrlBack = nodos.find((n) => n.capa.clave === "ctrl_back").clase;
    const vista = nodos.find((n) => n.capa.clave === "vista" || n.capa.clave === "pantalla")?.clase || actor;
    pasos.push({
      num: pasos.length + 1,
      desde: ctrlBack,
      hacia: vista,
      capa: "Respuesta HTTP",
      lado: "Respuesta",
      accion: `Devuelve JSON (${dtoBack ? dtoBack.clase + ".desdeModelo(...)" : "DTO limpio"}) y actualiza la pantalla`,
      metodos: [],
      rutas: [],
      rel: dtoBack ? dtoBack.rel : "",
      uri: dtoBack ? dtoBack.uri : null,
      linea: dtoBack ? dtoBack.linea : 0,
    });
  }

  // Ramas alternas / errores (alt)
  const alternos = [];
  if (tieneValidador) {
    alternos.push("Validación en Front falla: el Validador devuelve errores y la Vista muestra el mensaje sin hacer fetch al Back.");
  }
  if (requiereSensor) {
    alternos.push("401 Unauthorized: AutenticadorDeSensores rechaza si falta o es inválida la cabecera x-clave-sensor.");
  }
  if (requiereSesion) {
    alternos.push("401 Unauthorized: ControlDeAcceso.usuarioDe(peticion) devuelve null si no hay sesión vigente (sinSesion).");
  }
  if (requiereAdmin) {
    alternos.push("403 Forbidden: ControlDeAcceso.esAdministrador(usuario) rechaza si el usuario no tiene rol administrador (sinPermiso).");
  }
  if (motivosError.size > 0) {
    alternos.push(`ErrorDeNegocio en Back (estadosPorMotivo): ${[...motivosError].join(" · ")}.`);
  }


  // Versión Hoja y Lápiz (6-8 cajas limpias UML para dibujar en 2 minutos frente a la profesora)
  const elegirPrimero = (claves) => nodos.find((n) => claves.includes(n.capa.clave));
  const nPantalla = elegirPrimero(["pantalla", "vista"]);
  const nCtrlFront = elegirPrimero(["ctrl_front"]);
  const nValidador = elegirPrimero(["validador"]);
  const nSrvFront = elegirPrimero(["srv_front"]);
  const nRutaApi = elegirPrimero(["ruta_api"]);
  const nCtrlBack = elegirPrimero(["ctrl_back"]);
  const nTactica = elegirPrimero(["tactica"]);
  const nSrvBack = elegirPrimero(["srv_back"]);
  const nModelo = elegirPrimero(["modelo"]);
  const nRepo = elegirPrimero(["repo"]);
  const nDtoBack = elegirPrimero(["dto_back"]);

  const cajasLapiz = [actor];
  const metaCajas = new Map();
  metaCajas.set(actor, { nombre: actor, sub: "[Actor · Externo]", rol: "actor", uri: null, linea: 0 });
  const pasosLapiz = [];
  let prevL = actor;

  const regCaja = (nombre, sub, rol, nodo) => {
    if (!cajasLapiz.includes(nombre)) cajasLapiz.push(nombre);
    if (!metaCajas.has(nombre)) {
      metaCajas.set(nombre, {
        nombre,
        sub,
        rol,
        uri: nodo ? nodo.uri : null,
        linea: nodo ? nodo.linea : 0,
      });
    }
  };

  const pushLapiz = (hacia, sub, rol, nodo, texto, opts = {}) => {
    regCaja(hacia, sub, rol, nodo);
    pasosLapiz.push({
      num: pasosLapiz.length + 1,
      desde: opts.desde || prevL,
      hacia,
      texto,
      tipo: opts.tipo || "call",
      zona: opts.zona || "pre",
      uri: nodo ? nodo.uri : null,
      linea: nodo ? nodo.linea : 0,
    });
    if (!opts.noAvanzar) prevL = hacia;
  };

  if (nPantalla) {
    pushLapiz(nPantalla.clase, "[Front React]", "front", nPantalla, `Inicia acción en pantalla`, { zona: "pre" });
  }
  if (nCtrlFront) {
    const notaVal = nValidador ? ` + ${nValidador.clase}.revisar()` : "";
    pushLapiz(nCtrlFront.clase + " (Front)", "[Controlador Front]", "front", nCtrlFront, `${nCtrlFront.metodos[0] || "ejecutar()"}${notaVal}`, { zona: "pre" });
  }
  if (nSrvFront) {
    const rutaTxt = [...rutasHTTP][0] || "fetch /api/...";
    pushLapiz(nSrvFront.clase + " (HTTP)", "[Servicio Front]", "front", nSrvFront, `${rutaTxt}`, { zona: "pre" });
  }
  if (nCtrlBack || nRutaApi) {
    const nombreCB = nCtrlBack ? nCtrlBack.clase + " (Back)" : nRutaApi.clase;
    const notaSec = requiereAdmin ? " [sesión + admin]" : requiereSesion ? " [sesión]" : requiereSensor ? " [x-clave-sensor]" : "";
    pushLapiz(nombreCB, "[Controlador Back]", "back", nCtrlBack || nRutaApi, `${nCtrlBack?.metodos[0] || [...rutasHTTP][0] || "recibir(peticion)"}${notaSec}`, { zona: "pre" });
  }
  if (nTactica) {
    pushLapiz(nTactica.clase, "[Táctica Back]", "tactica", nTactica, `${nTactica.metodos[0] || "validar()"}`, { zona: "pre", noAvanzar: true });
  }
  if (nSrvBack) {
    const notaMod = nModelo ? ` → ${nModelo.clase}` : "";
    pushLapiz(nSrvBack.clase + " (Back)", "[Servicio Back]", "back", nSrvBack, `${nSrvBack.metodos[0] || "procesar()"}${notaMod}`, { zona: "alt" });
  }
  if (nRepo) {
    pushLapiz(`${nRepo.clase}`, "[Repo / AlmacenEnMemoria]", "datos", nRepo, `${nRepo.metodos[0] || "guardar / buscar"}()`, { zona: "alt" });
  }
  if (emiteSSE) {
    const evs = [...eventosSSE].slice(0, 2).join(", ");
    pushLapiz("EventosEnVivoServicio", "[SSE · Tiempo real]", "datos", null, `emitir('${evs || "EVENTO"}') vía SSE`, {
      desde: nSrvBack ? nSrvBack.clase + " (Back)" : prevL,
      zona: "alt",
      noAvanzar: true,
    });
  }
  if (nCtrlBack) {
    const destinoResp = nPantalla ? nPantalla.clase : actor;
    const nombreCB = nCtrlBack.clase + " (Back)";
    pasosLapiz.push({
      num: pasosLapiz.length + 1,
      desde: nombreCB,
      hacia: destinoResp,
      texto: `200 OK { ${nDtoBack ? nDtoBack.clase : "DTO"} } → UI actualizada`,
      tipo: "return",
      zona: "alt",
      uri: nDtoBack ? nDtoBack.uri : nCtrlBack.uri,
      linea: nDtoBack ? nDtoBack.linea : nCtrlBack.linea,
    });
  }

  // Flechas del bloque else (camino alterno / error) para el diagrama gráfico
  const pasosElse = [];
  const destinoErr = nPantalla ? nPantalla.clase : actor;
  const origenCtrlBack = nCtrlBack ? nCtrlBack.clase + " (Back)" : (nRutaApi ? nRutaApi.clase : prevL);
  if (nValidador && nCtrlFront) {
    pasosElse.push({
      desde: nCtrlFront.clase + " (Front)",
      hacia: destinoErr,
      texto: `Error validación (${nValidador.clase}) → muestra mensaje en pantalla`,
      tipo: "return",
    });
  }
  if (requiereAdmin) {
    pasosElse.push({
      desde: origenCtrlBack,
      hacia: destinoErr,
      texto: `401 / 403 Sin sesión o sin permiso de administrador`,
      tipo: "return",
    });
  } else if (requiereSesion || requiereSensor) {
    pasosElse.push({
      desde: origenCtrlBack,
      hacia: destinoErr,
      texto: requiereSensor ? `401 Clave de sensor inválida (x-clave-sensor)` : `401 Sin sesión vigente (ControlDeAcceso)`,
      tipo: "return",
    });
  }
  if (motivosError.size > 0) {
    const resumenErr = [...motivosError].slice(0, 3).join(" · ");
    pasosElse.push({
      desde: origenCtrlBack,
      hacia: destinoErr,
      texto: `ErrorDeNegocio (${resumenErr})`,
      tipo: "return",
    });
  }
  if (pasosElse.length === 0) {
    pasosElse.push({
      desde: origenCtrlBack,
      hacia: destinoErr,
      texto: `400 / 409 Error de validación o regla de negocio`,
      tipo: "return",
    });
  }

  const cajasLapizMeta = cajasLapiz.map((c) => metaCajas.get(c) || { nombre: c, sub: "", rol: "datos", uri: null, linea: 0 });

  // Guion rápido (3 frases para responder con seguridad)
  const guion = [
    `<strong>Qué hace:</strong> ${queHace.get(hu) || h.nombre}.`,
    `<strong>Recorrido principal:</strong> entra por <code>${nPantalla ? nPantalla.clase : actor}</code>${nCtrlFront ? ` → <code>${nCtrlFront.clase}</code>` : ""}${[...rutasHTTP][0] ? ` → <code>${[...rutasHTTP][0]}</code>` : ""}${nCtrlBack ? ` → <code>${nCtrlBack.clase}</code>` : ""}${nSrvBack ? ` → <code>${nSrvBack.clase}</code>` : ""}${nRepo ? ` → <code>${nRepo.clase}</code> → <code>AlmacenEnMemoria</code>` : ""}.`,
    `<strong>Validación y errores:</strong> ${nValidador ? `en Front valida <code>${nValidador.clase}</code>; ` : ""}${requiereAdmin ? "en Back exige sesión y rol administrador (401/403); " : requiereSesion ? "en Back exige sesión vigente (401); " : requiereSensor ? "en Back exige clave de sensor (401); " : ""}${motivosError.size ? `errores de negocio mapeados en <code>estadosPorMotivo()</code>.` : "devuelve DTO limpio sin datos sensibles."}`,
  ];

  // Mermaid limpio (Hoja y Lápiz)
  const aliasL = (nombre) => (nombre === actor ? "A" : nombre.replace(/[^A-Za-z0-9_]/g, "_"));
  const mermaidLapiz = [
    "sequenceDiagram",
    `    actor A as ${actor}`,
    ...cajasLapiz.slice(1).map((c) => `    participant ${aliasL(c)} as ${c}`),
    ...pasosLapiz.map((p) => `    ${aliasL(p.desde)} ->> ${aliasL(p.hacia)}: ${p.num}. ${p.texto.replace(/:/g, " -").slice(0, 95)}`),
  ].join("\n");

  // Texto Mermaid listo para copiar
  const aliasId = (nombre) => (nombre === actor ? "A" : nombre.replace(/[^A-Za-z0-9_]/g, "_"));
  const mermaidLineas = [
    "sequenceDiagram",
    `    actor A as ${actor}`,
    ...participantes.slice(1).map((p) => `    participant ${aliasId(p)} as ${p}`),
    ...pasos.map((p) => `    ${aliasId(p.desde)} ->> ${aliasId(p.hacia)}: ${p.num}. ${p.accion.replace(/:/g, " -").slice(0, 95)}`),
  ];

  return {
    hu,
    nombre: h.nombre,
    responsable: h.responsable,
    resumen: queHace.get(hu) || "",
    actor,
    participantes,
    rutasHTTP: [...rutasHTTP],
    pasos,
    alternos,
    pruebas,
    cajasLapiz,
    cajasLapizMeta,
    pasosLapiz,
    pasosElse,
    guion,
    mermaidLapiz,
    mermaid: mermaidLineas.join("\n"),
  };
}


function truncar(s, max) {
  const str = String(s || "");
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

function renderSvgSecuencia(data) {
  const cajas = data.cajasLapizMeta || [];
  const pasos = data.pasosLapiz || [];
  const pasosElse = data.pasosElse || [];
  if (cajas.length === 0) return "";

  const colW = 190;
  const padL = 36;
  const noteW = 245;
  const boxW = 166;
  const boxH = 54;
  const rowH = 52;

  const colIndex = new Map();
  cajas.forEach((c, i) => colIndex.set(c.nombre, i));
  const xDe = (nombre) => {
    const idx = colIndex.has(nombre) ? colIndex.get(nombre) : 0;
    return padL + idx * colW + Math.floor(colW / 2);
  };

  const diagramW = padL + cajas.length * colW;
  const W = diagramW + noteW + 24;

  const prePasos = pasos.filter((p) => p.zona === "pre");
  const altPasos = pasos.filter((p) => p.zona === "alt");

  const headerH = 122;
  const topBoxY = headerH + 8;
  const lifelineStartY = topBoxY + boxH + 8;

  let y = lifelineStartY + 26;
  const preCoords = prePasos.map((p) => {
    const cy = y;
    y += rowH;
    return { ...p, y: cy };
  });

  const altTopY = y - 10;
  y += 28; // header inside alt box
  const altCoords = altPasos.map((p) => {
    const cy = y;
    y += rowH;
    return { ...p, y: cy };
  });
  const altBottomY = y + 8;

  const elseTopY = altBottomY + 12;
  y = elseTopY + 36;
  const elseCoords = pasosElse.map((p) => {
    const cy = y;
    y += rowH;
    return { ...p, y: cy };
  });
  const elseBottomY = y + 8;

  const lifelineEndY = elseBottomY + 18;
  const footerY = lifelineEndY + 14;
  const H = footerY + 72;

  const colores = {
    front: { fill: "#d9edf2", stroke: "#45818e", text: "#0f172a" },
    back: { fill: "#fef3c7", stroke: "#d97706", text: "#0f172a" },
    tactica: { fill: "#dcfce7", stroke: "#15803d", text: "#0f172a" },
    datos: { fill: "#dbeafe", stroke: "#3b82f6", text: "#0f172a" },
  };

  const parts = [];
  parts.push(`<svg id="seqSvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="background:#ffffff;border-radius:10px;display:block;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;">`);
  parts.push(`<defs>
    <marker id="arrDark" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#1e293b"/>
    </marker>
    <marker id="arrGreen" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#15803d"/>
    </marker>
    <marker id="arrRed" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#b91c1c"/>
    </marker>
  </defs>`);

  // Title & HU pill (exact style from delivered diagrams)
  parts.push(`<text x="24" y="34" font-size="18" font-weight="800" fill="#0f172a">HU ${escaparHtml(data.hu)} · ${escaparHtml(truncar(data.nombre, 58))} — Diagrama de Secuencia</text>`);
  const pillW = Math.min(440, Math.max(250, (data.responsable || "Equipo").length * 8 + 230));
  parts.push(`<rect x="${W - pillW - 20}" y="12" width="${pillW}" height="30" rx="6" fill="#eff6ff" stroke="#1e3a8a" stroke-width="1.5"/>`);
  parts.push(`<text x="${W - pillW / 2 - 20}" y="31" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e3a8a">Historia de Usuario: HU ${escaparHtml(data.hu)} · ${escaparHtml(data.responsable || "Equipo")}</text>`);

  // Post-it INICIO (top-left)
  const rutaInicio = (data.rutasHTTP && data.rutasHTTP[0]) ? data.rutasHTTP[0] : "Flujo de pantalla";
  parts.push(`<rect x="24" y="50" width="460" height="54" rx="4" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.4"/>`);
  parts.push(`<text x="36" y="70" font-size="11.5" font-weight="800" fill="#713f12">INICIO · Viene de:</text>`);
  parts.push(`<text x="155" y="70" font-size="11.5" fill="#713f12">${escaparHtml(truncar(data.actor, 42))}</text>`);
  parts.push(`<text x="36" y="90" font-size="11" font-style="italic" fill="#854d0e">Entrada principal: ${escaparHtml(truncar(rutaInicio, 60))}</text>`);

  // Lifelines (behind boxes & arrows)
  cajas.forEach((c, idx) => {
    const cx = padL + idx * colW + Math.floor(colW / 2);
    parts.push(`<line x1="${cx}" y1="${lifelineStartY}" x2="${cx}" y2="${lifelineEndY}" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5,5"/>`);
  });

  // Participant headers
  cajas.forEach((c, idx) => {
    const cx = padL + idx * colW + Math.floor(colW / 2);
    if (c.rol === "actor") {
      // Purple stickman actor like delivered diagram
      const headY = topBoxY + 10;
      parts.push(`<g class="svg-node">`);
      parts.push(`<circle cx="${cx}" cy="${headY}" r="8" fill="none" stroke="#8b5cf6" stroke-width="2"/>`);
      parts.push(`<line x1="${cx}" y1="${headY + 8}" x2="${cx}" y2="${headY + 26}" stroke="#8b5cf6" stroke-width="2"/>`);
      parts.push(`<line x1="${cx - 12}" y1="${headY + 15}" x2="${cx + 12}" y2="${headY + 15}" stroke="#8b5cf6" stroke-width="2"/>`);
      parts.push(`<line x1="${cx}" y1="${headY + 26}" x2="${cx - 10}" y2="${headY + 38}" stroke="#8b5cf6" stroke-width="2"/>`);
      parts.push(`<line x1="${cx}" y1="${headY + 26}" x2="${cx + 10}" y2="${headY + 38}" stroke="#8b5cf6" stroke-width="2"/>`);
      parts.push(`<text x="${cx}" y="${topBoxY + 58}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">${escaparHtml(truncar(c.nombre, 26))}</text>`);
      parts.push(`<text x="${cx}" y="${topBoxY + 71}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#475569">[Actor]</text>`);
      parts.push(`</g>`);
    } else {
      const pal = colores[c.rol] || colores.datos;
      const bx = cx - Math.floor(boxW / 2);
      const clickAttr = c.uri ? `class="svg-click" data-uri="${escaparHtml(c.uri)}" data-linea="${c.linea}" style="cursor:pointer;"` : "";
      parts.push(`<g ${clickAttr}>`);
      parts.push(`<rect x="${bx}" y="${topBoxY}" width="${boxW}" height="${boxH}" rx="8" fill="${pal.fill}" stroke="${pal.stroke}" stroke-width="2"/>`);
      parts.push(`<text x="${cx}" y="${topBoxY + 23}" text-anchor="middle" font-size="11.5" font-weight="800" fill="${pal.text}">${escaparHtml(truncar(c.nombre, 24))}</text>`);
      parts.push(`<text x="${cx}" y="${topBoxY + 40}" text-anchor="middle" font-size="10" font-weight="600" fill="#334155">${escaparHtml(truncar(c.sub, 26))}</text>`);
      parts.push(`</g>`);
    }
  });

  // Fragment boxes (alt & else)
  const fragX = 24;
  const fragW = diagramW - 14;
  parts.push(`<rect x="${fragX}" y="${altTopY}" width="${fragW}" height="${altBottomY - altTopY}" rx="4" fill="rgba(248,250,252,0.55)" stroke="#64748b" stroke-width="1.5" stroke-dasharray="6,4"/>`);
  parts.push(`<text x="${fragX + 12}" y="${altTopY + 18}" font-size="11" font-weight="800" fill="#334155">alt  [Flujo estándar · Camino feliz → HU ${escaparHtml(data.hu)}]</text>`);

  parts.push(`<rect x="${fragX}" y="${elseTopY}" width="${fragW}" height="${elseBottomY - elseTopY}" rx="4" fill="rgba(220,252,231,0.35)" stroke="#15803d" stroke-width="1.6" stroke-dasharray="6,4"/>`);
  parts.push(`<text x="${fragX + 12}" y="${elseTopY + 18}" font-size="11" font-weight="800" fill="#15803d">else  [Camino alterno · Validación / Seguridad / ErrorDeNegocio]</text>`);

  // Helper to draw an arrow + clean pill label
  const drawArrow = (p, color, marker, dashed, prefix) => {
    const x1 = xDe(p.desde);
    const x2 = xDe(p.hacia);
    const py = p.y;
    const label = truncar((prefix ? `${prefix}. ` : "") + p.texto, 66);
    const clickAttr = p.uri ? `class="svg-click" data-uri="${escaparHtml(p.uri)}" data-linea="${p.linea}" style="cursor:pointer;"` : "";

    parts.push(`<g ${clickAttr}>`);
    if (x1 === x2) {
      // Self-call loop
      parts.push(`<path d="M ${x1} ${py - 6} H ${x1 + 42} V ${py + 12} H ${x1 + 3}" fill="none" stroke="${color}" stroke-width="1.8" marker-end="url(#${marker})"/>`);
      const tw = Math.min(260, label.length * 6.3 + 14);
      parts.push(`<rect x="${x1 + 46}" y="${py - 10}" width="${tw}" height="20" rx="4" fill="#ffffff" fill-opacity="0.92"/>`);
      parts.push(`<text x="${x1 + 52}" y="${py + 4}" font-size="11" font-weight="700" fill="${color}">${escaparHtml(label)}</text>`);
    } else {
      const dashAttr = dashed ? `stroke-dasharray="6,4"` : "";
      parts.push(`<line x1="${x1}" y1="${py}" x2="${x2}" y2="${py}" stroke="${color}" stroke-width="2" ${dashAttr} marker-end="url(#${marker})"/>`);
      const mx = Math.round((x1 + x2) / 2);
      const tw = Math.min(Math.abs(x2 - x1) + 120, label.length * 6.2 + 16);
      parts.push(`<rect x="${mx - tw / 2}" y="${py - 22}" width="${tw}" height="18" rx="4" fill="#ffffff" fill-opacity="0.92"/>`);
      parts.push(`<text x="${mx}" y="${py - 9}" text-anchor="middle" font-size="11" font-weight="700" fill="${color}">${escaparHtml(label)}</text>`);
    }
    parts.push(`</g>`);
  };

  preCoords.forEach((p) => drawArrow(p, "#1e293b", "arrDark", p.tipo === "return", p.num));
  altCoords.forEach((p) => drawArrow(p, "#1e293b", "arrDark", p.tipo === "return", p.num));
  elseCoords.forEach((p) => drawArrow(p, "#15803d", "arrGreen", true, ""));

  // Right-side yellow post-its (matching delivered diagram style)
  const noteX = diagramW + 18;
  parts.push(`<rect x="${noteX}" y="${altTopY + 12}" width="${noteW - 14}" height="82" rx="4" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.4"/>`);
  parts.push(`<text x="${noteX + 10}" y="${altTopY + 32}" font-size="11" font-weight="800" fill="#713f12">Flujo estándar (Camino feliz):</text>`);
  parts.push(`<text x="${noteX + 10}" y="${altTopY + 50}" font-size="10.5" fill="#713f12">→ Aplica reglas en Servicio Back</text>`);
  parts.push(`<text x="${noteX + 10}" y="${altTopY + 66}" font-size="10.5" fill="#713f12">→ Persiste en AlmacenEnMemoria</text>`);
  parts.push(`<text x="${noteX + 10}" y="${altTopY + 82}" font-size="10.5" fill="#713f12">→ Devuelve DTO limpio (200 OK)</text>`);

  parts.push(`<rect x="${noteX}" y="${elseTopY + 6}" width="${noteW - 14}" height="${Math.max(66, elseBottomY - elseTopY - 12)}" rx="4" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.4"/>`);
  parts.push(`<text x="${noteX + 10}" y="${elseTopY + 26}" font-size="11" font-weight="800" fill="#713f12">Flujo alterno (Errores):</text>`);
  const altResumen1 = (data.alternos && data.alternos[0]) ? truncar(data.alternos[0], 34) : "Validación / ControlDeAcceso";
  const altResumen2 = (data.alternos && data.alternos[1]) ? truncar(data.alternos[1], 34) : "ErrorDeNegocio (400/401/403/409)";
  parts.push(`<text x="${noteX + 10}" y="${elseTopY + 44}" font-size="10" fill="#713f12">• ${escaparHtml(altResumen1)}</text>`);
  parts.push(`<text x="${noteX + 10}" y="${elseTopY + 60}" font-size="10" fill="#713f12">• ${escaparHtml(altResumen2)}</text>`);

  // Bottom-left FIN post-it + Bottom-right Legend
  parts.push(`<rect x="24" y="${footerY}" width="420" height="52" rx="4" fill="#fef9c3" stroke="#ca8a04" stroke-width="1.4"/>`);
  parts.push(`<text x="36" y="${footerY + 20}" font-size="11.5" font-weight="800" fill="#713f12">FIN · Resultado:</text>`);
  parts.push(`<text x="36" y="${footerY + 38}" font-size="10.5" fill="#854d0e">UI actualizada con DTO limpio (o mensaje claro si hay error 4xx)</text>`);

  const legX = 460;
  const legW = Math.max(460, W - legX - 20);
  parts.push(`<rect x="${legX}" y="${footerY}" width="${legW}" height="52" rx="6" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>`);
  parts.push(`<text x="${legX + 14}" y="${footerY + 21}" font-size="11" font-weight="800" fill="#0f172a">Leyenda:</text>`);
  parts.push(`<rect x="${legX + 74}" y="${footerY + 12}" width="10" height="10" fill="#45818e"/><text x="${legX + 89}" y="${footerY + 21}" font-size="10.5" fill="#334155">Front React</text>`);
  parts.push(`<rect x="${legX + 165}" y="${footerY + 12}" width="10" height="10" fill="#d97706"/><text x="${legX + 180}" y="${footerY + 21}" font-size="10.5" fill="#334155">Back (Ctrl/Srv)</text>`);
  parts.push(`<rect x="${legX + 275}" y="${footerY + 12}" width="10" height="10" fill="#15803d"/><text x="${legX + 290}" y="${footerY + 21}" font-size="10.5" fill="#334155">Táctica / Alt</text>`);
  parts.push(`<rect x="${legX + 370}" y="${footerY + 12}" width="10" height="10" fill="#3b82f6"/><text x="${legX + 385}" y="${footerY + 21}" font-size="10.5" fill="#334155">Datos / SSE</text>`);
  parts.push(`<text x="${legX + 14}" y="${footerY + 41}" font-size="10" fill="#64748b">Tip: haz clic en cualquier caja o flecha del diagrama para abrir ese archivo exacto en VS Code.</text>`);

  parts.push(`</svg>`);
  return parts.join("\n");
}

function renderHtmlSecuencia(data) {

  const svgGrafico = renderSvgSecuencia(data);
  const guionHtml = (data.guion || []).map((g) => `<li>${g}</li>`).join("");
  const pillsLapiz = (data.cajasLapiz || [])
    .map((p, i) => `<span class="pill pill-lapiz"><span class="idx">${i + 1}</span> ${escaparHtml(p)}</span>`)
    .join('<span class="arrow">→</span>');
  const pasosLapizHtml = (data.pasosLapiz || [])
    .map((p) => `<li><strong>${p.num}. ${escaparHtml(p.desde)} → ${escaparHtml(p.hacia)}:</strong> ${escaparHtml(p.texto)}</li>`)
    .join("");

  const pillsParticipantes = data.participantes
    .map((p, i) => `<span class="pill"><span class="idx">${i + 1}</span> ${escaparHtml(p)}</span>`)
    .join('<span class="arrow">→</span>');

  const rutasHtml = data.rutasHTTP.length
    ? data.rutasHTTP.map((r) => `<code class="http">${escaparHtml(r)}</code>`).join(" ")
    : '<span class="muted">Sin ruta HTTP directa detectada (flujo local / vista)</span>';

  const pasosHtml = data.pasos
    .map((p) => {
      const linkBtn = p.uri
        ? `<button class="open-btn" data-uri="${escaparHtml(p.uri)}" data-linea="${p.linea}">Abrir ${escaparHtml(p.rel)}:${p.linea + 1}</button>`
        : `<span class="file-tag">${escaparHtml(p.rel)}</span>`;
      const mets = p.metodos.length
        ? `<div class="mets">Métodos: ${p.metodos.map((m) => `<code>${escaparHtml(m)}</code>`).join(" ")}</div>`
        : "";
      return `
        <div class="step lado-${escaparHtml(p.lado.toLowerCase())}">
          <div class="step-num">${p.num}</div>
          <div class="step-body">
            <div class="step-flow">
              <strong>${escaparHtml(p.desde)}</strong>
              <span class="arrow">→</span>
              <strong>${escaparHtml(p.hacia)}</strong>
              <span class="badge">${escaparHtml(p.capa)}</span>
            </div>
            <div class="step-desc">${escaparHtml(p.accion)}</div>
            ${mets}
            <div class="step-foot">${linkBtn}</div>
          </div>
        </div>`;
    })
    .join("");

  const alternosHtml = data.alternos.length
    ? data.alternos.map((a) => `<li>${escaparHtml(a)}</li>`).join("")
    : "<li>Sin ramas de error especiales detectadas; revisar validaciones del flujo.</li>";

  const pruebasHtml = data.pruebas.length
    ? data.pruebas
        .map(
          (t) =>
            `<li><button class="open-btn" data-uri="${escaparHtml(t.uri)}" data-linea="${t.linea}">${escaparHtml(t.rel)}</button> <span class="muted">${escaparHtml(t.detalle)}</span></li>`
        )
        .join("")
    : '<li class="muted">No se encontraron pruebas etiquetadas con esta HU.</li>';

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); background: var(--vscode-editor-background); padding: 18px 22px 48px; line-height: 1.5; }
    h1 { margin: 0 0 6px; font-size: 1.35rem; }
    h2 { margin: 22px 0 10px; font-size: 1.02rem; border-bottom: 1px solid var(--vscode-panel-border); padding-bottom: 4px; }
    .meta { color: var(--vscode-descriptionForeground); margin-bottom: 12px; font-size: 0.92rem; }
    .resumen { background: var(--vscode-textBlockQuote-background); border-left: 4px solid var(--vscode-textLink-foreground); padding: 10px 14px; border-radius: 6px; margin-bottom: 16px; }
    .participants { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 10px 0 14px; }
    .pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: var(--vscode-badge-background); color: var(--vscode-badge-foreground); font-size: 0.85rem; font-weight: 600; }
    .pill .idx { opacity: 0.8; font-size: 0.78rem; }
    .arrow { opacity: 0.65; font-weight: 700; }
    code.http { background: var(--vscode-textCodeBlock-background); padding: 3px 8px; border-radius: 6px; font-weight: 600; margin-right: 6px; display: inline-block; }
    .step { display: flex; gap: 12px; padding: 11px 13px; margin-bottom: 10px; border-radius: 8px; border: 1px solid var(--vscode-panel-border); background: var(--vscode-sideBar-background); }
    .step.lado-front { border-left: 4px solid #3b82f6; }
    .step.lado-api { border-left: 4px solid #8b5cf6; }
    .step.lado-back { border-left: 4px solid #f59e0b; }
    .step.lado-datos { border-left: 4px solid #10b981; }
    .step.lado-respuesta { border-left: 4px solid #06b6d4; }
    .step-num { min-width: 26px; height: 26px; border-radius: 50%; background: var(--vscode-button-background); color: var(--vscode-button-foreground); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem; }
    .step-body { flex: 1; }
    .step-flow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 4px; }
    .badge { font-size: 0.76rem; padding: 1px 7px; border-radius: 999px; border: 1px solid var(--vscode-panel-border); opacity: 0.85; }
    .step-desc { font-size: 0.92rem; margin-bottom: 6px; }
    .mets { font-size: 0.83rem; margin-bottom: 6px; opacity: 0.9; }
    .mets code { background: var(--vscode-textCodeBlock-background); padding: 1px 5px; border-radius: 4px; margin-right: 4px; }
    .open-btn { background: transparent; color: var(--vscode-textLink-foreground); border: 1px solid var(--vscode-panel-border); border-radius: 5px; padding: 2px 8px; font-size: 0.8rem; cursor: pointer; }
    .open-btn:hover { background: var(--vscode-list-hoverBackground); }
    .file-tag, .muted { color: var(--vscode-descriptionForeground); font-size: 0.84rem; }
    .alt-box { background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.35); border-radius: 8px; padding: 10px 14px; }
    .alt-box ul { margin: 4px 0 0; padding-left: 18px; }
    .guion-box { background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.4); border-radius: 8px; padding: 12px 15px; margin-bottom: 16px; }
    .guion-box ul { margin: 6px 0 0; padding-left: 18px; }
    .guion-box li { margin-bottom: 5px; font-size: 0.92rem; }
    .lapiz-box { background: rgba(250, 204, 21, 0.08); border: 2px solid rgba(250, 204, 21, 0.45); border-radius: 10px; padding: 14px 16px; margin-bottom: 18px; }
    .lapiz-box ol { margin: 8px 0 10px; padding-left: 20px; }
    .lapiz-box li { margin-bottom: 6px; font-size: 0.92rem; }
    .pill-lapiz { background: rgba(250, 204, 21, 0.22); color: inherit; border: 1px solid rgba(250, 204, 21, 0.6); }
    .svg-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px; }
    .svg-stage { background: #ffffff; border: 2px solid var(--vscode-panel-border); border-radius: 12px; padding: 12px; overflow: auto; margin-bottom: 20px; box-shadow: 0 4px 18px rgba(0,0,0,0.22); }
    .svg-inner { transform-origin: top left; transition: transform 0.15s ease; display: inline-block; }
    .tool-btn { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); border: 1px solid var(--vscode-panel-border); border-radius: 6px; padding: 5px 10px; font-size: 0.82rem; font-weight: 600; cursor: pointer; }
    .tool-btn:hover { background: var(--vscode-button-secondaryHoverBackground); }
    pre { background: var(--vscode-textCodeBlock-background); padding: 12px; border-radius: 8px; overflow-x: auto; font-size: 0.82rem; }
    .copy-btn { background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-weight: 600; margin-bottom: 8px; }
    .copy-btn:hover { background: var(--vscode-button-hoverBackground); }
    ul.tests { padding-left: 18px; }
    ul.tests li { margin-bottom: 6px; }
  </style>
</head>
<body>
  <h1>HU ${escaparHtml(data.hu)} · ${escaparHtml(data.nombre)}</h1>
  <div class="meta">Responsable: <strong>${escaparHtml(data.responsable || "Equipo")}</strong> · Actor principal: <strong>${escaparHtml(data.actor)}</strong></div>
  ${data.resumen ? `<div class="resumen"><strong>Qué hace:</strong> ${escaparHtml(data.resumen)}</div>` : ""}

  <div class="svg-toolbar">
    <button class="tool-btn" id="zoomOutBtn">− Alejar</button>
    <button class="tool-btn" id="zoomResetBtn">100%</button>
    <button class="tool-btn" id="zoomInBtn">+ Acercar</button>
    <button class="copy-btn" style="margin:0;" id="copyLapizBtn">Copiar Mermaid</button>
    <span class="muted" style="margin-left:auto;">Clic en cualquier caja o flecha → abre el archivo en VS Code</span>
  </div>
  <div class="svg-stage">
    <div class="svg-inner" id="svgInner">${svgGrafico}</div>
  </div>

  <div class="guion-box">
    <strong>Cómo explicarlo con seguridad (20 segundos):</strong>
    <ul>${guionHtml}</ul>
  </div>

  <div class="lapiz-box">
    <h2 style="margin-top:0; border:none;">✏️ Versión Hoja y Lápiz (para dibujar en 2 minutos · ${data.cajasLapiz.length} cajas)</h2>
    <div class="participants">${pillsLapiz}</div>
    <ol>${pasosLapizHtml}</ol>

  </div>

  <h2>1. Detalle completo: todas las cajas y archivos (izquierda → derecha)</h2>
  <div class="participants">${pillsParticipantes}</div>
  <div><strong>Rutas HTTP:</strong> ${rutasHtml}</div>

  <h2>2. Camino paso a paso (Flujo principal)</h2>
  ${pasosHtml}

  <h2>3. Bloques <code>alt</code> / caminos alternos y códigos de error</h2>
  <div class="alt-box"><ul>${alternosHtml}</ul></div>

  <h2>4. Pruebas automáticas de esta HU</h2>
  <ul class="tests">${pruebasHtml}</ul>

  <h2>5. Plantilla Mermaid (copiar y pegar)</h2>
  <button class="copy-btn" id="copyBtn">Copiar diagrama Mermaid</button>
  <pre id="mermaidCode">${escaparHtml(data.mermaid)}</pre>
  <pre id="mermaidLapizCode" style="display:none;">${escaparHtml(data.mermaidLapiz)}</pre>

  <script>
    const vscode = acquireVsCodeApi();
    document.querySelectorAll('.open-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        vscode.postMessage({ comando: 'abrir', uri: btn.dataset.uri, linea: Number(btn.dataset.linea) });
      });
    });
    let zoom = 1;
    const svgInner = document.getElementById('svgInner');
    const aplicarZoom = () => { if (svgInner) svgInner.style.transform = 'scale(' + zoom + ')'; };
    document.getElementById('zoomInBtn')?.addEventListener('click', () => { zoom = Math.min(1.8, +(zoom + 0.15).toFixed(2)); aplicarZoom(); });
    document.getElementById('zoomOutBtn')?.addEventListener('click', () => { zoom = Math.max(0.55, +(zoom - 0.15).toFixed(2)); aplicarZoom(); });
    document.getElementById('zoomResetBtn')?.addEventListener('click', () => { zoom = 1; aplicarZoom(); });
    document.querySelectorAll('.svg-click').forEach(el => {
      el.addEventListener('click', () => {
        if (el.dataset.uri) vscode.postMessage({ comando: 'abrir', uri: el.dataset.uri, linea: Number(el.dataset.linea || 0) });
      });
    });
    document.getElementById('copyLapizBtn').addEventListener('click', () => {
      const texto = document.getElementById('mermaidLapizCode').textContent;
      vscode.postMessage({ comando: 'copiar', texto });
    });
    document.getElementById('copyBtn').addEventListener('click', () => {
      const texto = document.getElementById('mermaidCode').textContent;
      vscode.postMessage({ comando: 'copiar', texto });
    });
  </script>
</body>
</html>`;
}

async function mostrarSecuenciaDe(hu) {
  if (!historias.has(hu)) await indexarTodo();
  if (!historias.has(hu)) {
    vscode.window.showWarningMessage(`No se encontraron archivos etiquetados con @HU-${hu}.`);
    return;
  }
  const data = await construirSecuenciaDe(hu);
  const panel = vscode.window.createWebviewPanel(
    "radarHUSecuencia",
    `Secuencia · HU ${hu}`,
    vscode.ViewColumn.Beside,
    { enableScripts: true }
  );
  panel.webview.html = renderHtmlSecuencia(data);
  panel.webview.onDidReceiveMessage(async (msg) => {
    if (msg.comando === "abrir" && msg.uri) {
      await abrirEn(vscode.Uri.parse(msg.uri), msg.linea || 0);
    } else if (msg.comando === "copiar" && msg.texto) {
      await vscode.env.clipboard.writeText(msg.texto);
      vscode.window.showInformationMessage(`Secuencia Mermaid de HU ${hu} copiada al portapapeles.`);
    }
  });
}

async function abrirEn(uri, linea) {
  const editor = await vscode.window.showTextDocument(uri, { preview: false });
  const pos = new vscode.Position(linea, 0);
  editor.selection = new vscode.Selection(pos, pos);
  editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter);
}

async function deEsteArchivo(uri) {
  const destino = uri || vscode.window.activeTextEditor?.document.uri;
  if (!destino) return;
  if (porArchivo.size === 0) await indexarTodo();
  const hus = husDe(destino);
  const nombre = vscode.workspace.asRelativePath(destino);
  if (hus.length === 0) {
    vscode.window.showInformationMessage(`${nombre} no tiene etiquetas @HU.`);
    return;
  }
  const elegida = await vscode.window.showQuickPick(
    hus.map((hu) => ({
      label: `HU ${hu}`,
      description: historias.get(hu)?.nombre,
      detail: historias.get(hu)?.responsable,
      hu,
    })),
    { title: `${nombre} pertenece a:`, placeHolder: "Elige una HU para ver su camino de secuencia y archivos" }
  );
  if (elegida) await mostrarArchivosDe(elegida.hu);
}

let barra;
function actualizarBarra() {
  if (!barra) return;
  const editor = vscode.window.activeTextEditor;
  const hus = editor ? husDe(editor.document.uri) : [];
  if (hus.length === 0) {
    barra.text = "$(book) HU";
    barra.tooltip = "HU/pantalla (⌘⌥H) · Secuencia gráfica (⌘⌥S) · Clases ordenadas (⌘⌥C) · Mapa Back (⌘⌥B)";
    barra.command = "radarHU.buscar";
  } else {
    barra.text = `$(book) ${hus.map((hu) => `HU ${hu}`).join(" · ")}`;
    barra.tooltip = hus.map(titulo).join("\n") + "\n\nClic: ver el camino de secuencia y archivos de esta HU";
    barra.command = "radarHU.deEsteArchivo";
  }
  barra.show();
}

function activate(context) {
  barra = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 50);
  const vigilante = vscode.workspace.createFileSystemWatcher(ARCHIVOS);
  const refrescar = async (uri) => {
    if (/[\\/](node_modules|\.next|\.git)[\\/]/.test(uri.path)) return;
    await indexarArchivo(uri);
    cambioDecoraciones.fire(uri);
    actualizarBarra();
  };

  context.subscriptions.push(
    barra,
    vigilante,
    vscode.window.registerFileDecorationProvider(decoraciones),
    vscode.commands.registerCommand("radarHU.buscar", buscar),
    vscode.commands.registerCommand("radarHU.secuencia", elegirHUParaSecuencia),
    vscode.commands.registerCommand("radarHU.buscarClase", buscarClase),
    vscode.commands.registerCommand("radarHU.mapaBack", mostrarMapaBack),
    vscode.commands.registerCommand("radarHU.deEsteArchivo", deEsteArchivo),
    vscode.commands.registerCommand("radarHU.recargar", indexarTodo),
    vscode.window.onDidChangeActiveTextEditor(actualizarBarra),
    vigilante.onDidChange(refrescar),
    vigilante.onDidCreate(refrescar),
    vigilante.onDidDelete((uri) => {
      quitarArchivo(uri);
      cambioDecoraciones.fire(uri);
    })
  );

  indexarTodo();
}

function deactivate() {}

module.exports = { activate, deactivate, leerEtiquetas, leerPantallas, leerFetch, buscar, mostrarSecuenciaDe };
