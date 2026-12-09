# Radar · Historias de usuario (extensión de VS Code)

Lee las etiquetas `@HU-x.y Nombre · Responsable — detalle` del código y te dice **de qué HU es cada archivo sin abrirlo**. También lee las `@PANTALLA Nombre (/ruta) — detalle`, `@PANTALLA Nombre › parte` y `@FETCH Pantalla › MÉTODO /api/... — qué pide` para buscar por lo que se ve en pantalla y por cada pedido al servidor.

Además, genera el **camino completo de cada HU listo para dibujar un Diagrama de Secuencia** en vivo (actor, participantes de izquierda a derecha, rutas HTTP, pasos numerados con métodos reales, bloques `alt`/errores, pruebas y plantilla Mermaid copiable).

## Instalar o actualizar

```bash
code --install-extension herramientas/radar-hu/radar-hu.vsix --force
```

Si no tienes `code` en la terminal, en VS Code abre **Extensiones** (`⇧⌘X`) → menú `...` arriba a la derecha → **Install from VSIX...** → selecciona `herramientas/radar-hu/radar-hu.vsix` y recarga la ventana.

Abre la carpeta raíz del repo en VS Code.

## Qué hace

| Dónde | Qué ves |
|---|---|
| Explorador | Cada archivo con etiquetas lleva a la derecha el número de su épica (`6` = HU 6.x, `9+` = varias HU). **Pasa el mouse** por encima y sale el nombre completo: «HU 6.1 · Registrar y actualizar el catálogo de edificios UCAB (German)». |
| `⌘⌥S` (Ctrl+Alt+S) | **Camino para Diagrama de Secuencia**: elige cualquier HU (ej. `9.1`, `5.4`, `10.2`) y abre un panel lateral con sus cajas arriba (izquierda→derecha), rutas HTTP, pasos numerados clicables al código, bloques `alt`/errores (`401`, `403`, `ErrorDeNegocio`, SSE), pruebas y plantilla Mermaid para copiar. |
| `⌘⌥H` (o el ícono de libro arriba del explorador) | Buscador de HU: escribe `9.1` o `incidencias`, elige la HU y en el primer renglón puedes abrir **Ver camino completo para Diagrama de Secuencia** o saltar directo a cualquiera de sus archivos ordenados de Front a Back. |
| `⌘⌥H`, sin escribir nada | Primero las **pantallas**, después los **fetch** y al final las **HU**. |
| `⌘⌥H`, escribiendo `pantalla` | Todas las pantallas y sus partes (etiquetas `@PANTALLA`). `pantalla login`, `pantalla mapa`… para ir a una. Cada renglón dice sus HU y se abre directo. |
| `⌘⌥H`, escribiendo `fetch` | Cada vez que el navegador le pide datos al servidor (etiquetas `@FETCH`): en qué pantalla, qué dirección pide y para qué. `fetch mapa` para los del mapa. |
| Clic derecho en un archivo → «¿De qué HU es este archivo?» | Te dice sus HU sin abrirlo y te deja saltar al camino de secuencia o a los demás archivos de esa HU. |
| Barra de abajo | Las HU del archivo abierto. Clic para ver su camino de secuencia y demás archivos. |

## Si cambias la extensión

```bash
cd herramientas/radar-hu
npx @vscode/vsce package --skip-license -o radar-hu.vsix
code --install-extension radar-hu.vsix --force
```
