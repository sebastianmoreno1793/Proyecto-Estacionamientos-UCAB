// Extensión «Radar · Historias de usuario» (v1.6.0).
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

  let actual = null;
  lineas.forEach((linea, idx) => {
    const mc = linea.match(regexClase);
    if (mc) {
      actual = { nombre: mc[1], padre: mc[2] || "", tipo: "class", linea: idx, metodos: [] };
      resultado.push(actual);
      return;
    }
    const mf = linea.match(regexFn);
    if (mf) {
      resultado.push({ nombre: mf[1], padre: "", tipo: "function", linea: idx, metodos: [`${mf[1]}(${mf[2].trim()})`] });
      return;
    }
    if (actual) {
      const mm = linea.match(regexMet);
      if (mm && !ignorar.has(mm[1])) {
        actual.metodos.push(`${mm[1]}(${mm[2].trim()})`);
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


async function buscarClase() {
  if (clasesPorArchivo.size === 0) await indexarTodo();
  const items = [];
  for (const { uri, clases } of clasesPorArchivo.values()) {
    const rel = rutaCorta(uri);
    const capa = capaDe(rel);
    if (capa.clave === "prueba") continue;
    const hus = husEnCorto(uri);
    for (const c of clases) {
      const mets = c.metodos.slice(0, 6).join(", ");
      const hereda = c.padre ? ` extends ${c.padre}` : "";
      items.push({
        label: `${c.tipo === "class" ? "$(symbol-class)" : "$(symbol-function)"} ${c.nombre}${hereda}`,
        description: `${capa.nombre} · ${hus} · ${rel.split("/").pop()}`,
        detail: `${mets ? `Métodos: ${mets} · ` : ""}${rel}`,
        orden: capa.orden,
        nombre: c.nombre,
        uso: { uri, linea: c.linea },
      });
    }
  }
  items.sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre));
  const elegido = await vscode.window.showQuickPick(items, {
    title: "Radar · Buscar clase o método del papel (Entrega 4)",
    placeHolder: "Escribe una clase o método (ej. FiltroDeAvisos, IncidenciaRepositorio, Fabrica, revisar)",
    matchOnDescription: true,
    matchOnDetail: true,
  });
  if (elegido && elegido.uso) await abrirEn(elegido.uso.uri, elegido.uso.linea);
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
  const pasosLapiz = [];
  let prevL = actor;

  const pushLapiz = (hacia, texto) => {
    if (!cajasLapiz.includes(hacia)) cajasLapiz.push(hacia);
    pasosLapiz.push({ num: pasosLapiz.length + 1, desde: prevL, hacia, texto });
    prevL = hacia;
  };

  if (nPantalla) {
    pushLapiz(nPantalla.clase, `Inicia acción en pantalla (${nPantalla.detalle || nPantalla.archivo})`);
  }
  if (nCtrlFront) {
    const notaVal = nValidador ? ` + valida con ${nValidador.clase}` : "";
    pushLapiz(nCtrlFront.clase + " (Front)", `${nCtrlFront.metodos[0] || "ejecutar()"}${notaVal}`);
  }
  if (nSrvFront) {
    const rutaTxt = [...rutasHTTP][0] || "fetch /api/...";
    pushLapiz(nSrvFront.clase + " (HTTP)", `${rutaTxt}`);
  }
  if (nCtrlBack || nRutaApi) {
    const nombreCB = nCtrlBack ? nCtrlBack.clase + " (Back)" : nRutaApi.clase;
    const notaSec = requiereAdmin ? " [revisa sesión + rol admin]" : requiereSesion ? " [revisa sesión]" : requiereSensor ? " [revisa clave sensor]" : "";
    pushLapiz(nombreCB, `${nCtrlBack?.metodos[0] || [...rutasHTTP][0] || "recibir(peticion)"}${notaSec}`);
  }
  if (nTactica) {
    pasosLapiz.push({
      num: pasosLapiz.length + 1,
      desde: prevL,
      hacia: nTactica.clase,
      texto: `Verifica táctica: ${nTactica.metodos[0] || nTactica.detalle || "validar()"}`,
    });
    if (!cajasLapiz.includes(nTactica.clase)) cajasLapiz.push(nTactica.clase);
  }
  if (nSrvBack) {
    const notaMod = nModelo ? ` (usa modelo ${nModelo.clase})` : "";
    pushLapiz(nSrvBack.clase + " (Back)", `${nSrvBack.metodos[0] || "procesar()"}${notaMod}`);
  }
  if (nRepo) {
    pushLapiz(`${nRepo.clase} / AlmacenEnMemoria`, `Lee o guarda registro (${nRepo.metodos[0] || "guardar/buscar"})`);
  }
  if (emiteSSE) {
    const evs = [...eventosSSE].join(", ");
    if (!cajasLapiz.includes("EventosEnVivoServicio (SSE)")) cajasLapiz.push("EventosEnVivoServicio (SSE)");
    pasosLapiz.push({
      num: pasosLapiz.length + 1,
      desde: nSrvBack ? nSrvBack.clase + " (Back)" : prevL,
      hacia: "EventosEnVivoServicio (SSE)",
      texto: `emitir(${evs || "EVENTO"}) → actualiza pantallas conectadas`,
    });
  }
  if (nCtrlBack) {
    const destinoResp = nPantalla ? nPantalla.clase : actor;
    pasosLapiz.push({
      num: pasosLapiz.length + 1,
      desde: nCtrlBack.clase + " (Back)",
      hacia: destinoResp,
      texto: `Respuesta JSON (${nDtoBack ? nDtoBack.clase + ".desdeModelo()" : "DTO"}) → actualiza UI`,
    });
  }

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
    pasosLapiz,
    guion,
    mermaidLapiz,
    mermaid: mermaidLineas.join("\n"),
  };
}

function renderHtmlSecuencia(data) {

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

  <div class="guion-box">
    <strong>Cómo explicarlo con seguridad (20 segundos):</strong>
    <ul>${guionHtml}</ul>
  </div>

  <div class="lapiz-box">
    <h2 style="margin-top:0; border:none;">✏️ Versión Hoja y Lápiz (para dibujar en 2 minutos · ${data.cajasLapiz.length} cajas)</h2>
    <div class="participants">${pillsLapiz}</div>
    <ol>${pasosLapizHtml}</ol>
    <button class="copy-btn" id="copyLapizBtn">Copiar Mermaid limpio (Hoja y Lápiz)</button>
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
    barra.tooltip = "Buscar HU/pantalla (⌘⌥H) · Secuencia (⌘⌥S) · Clase del papel (⌘⌥C)";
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
