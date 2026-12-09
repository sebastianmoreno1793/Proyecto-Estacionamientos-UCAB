# Radar · Historias de usuario (extensión de VS Code — v1.6.0)

Herramienta de navegación rápida para la defensa de **Entrega 4 (papel vs. código)** y **Entrega 5 (Sprint 2)**:

| Atajo | Qué hace en la defensa |
|---|---|
| `⌘⌥C` (`Ctrl+Alt+C`) | **Buscar clase o método del papel (Entrega 4):** escribe el nombre de cualquier clase o método que la profesora señale en el diagrama (`FiltroDeAvisos`, `IncidenciaRepositorio`, `Fabrica`, `revisar`) y salta directo a su línea exacta viendo su capa y sus HU. |
| `⌘⌥S` (`Ctrl+Alt+S`) | **Camino para Diagrama de Secuencia:** elige cualquier HU (`9.1`, `5.4`, `10.2`…) y abre un panel con: (1) **Guion de 20 segundos** para responder con seguridad, (2) **Versión Hoja y Lápiz (6–8 cajas limpias)** lista para dibujar a mano en 2 minutos, (3) **Detalle completo clicable** archivo por archivo, (4) bloques `alt`/errores (`401`, `403`, `ErrorDeNegocio`), (5) pruebas y Mermaid copiable. |
| `⌘⌥H` (`Ctrl+Alt+H`) | **Buscador de Pantallas, Fetch y HU:** busca por pantalla (`pantalla reportar`), por petición (`fetch incidencias`) o por HU (`9.1`). El primer renglón de cada HU abre directo su panel de Secuencia. |
| Explorador / Barra inferior | Marca cada archivo con su épica (`9+`), al pasar el mouse muestra sus HU completas, y con clic derecho → **«¿De qué HU es este archivo?»** saltas a su flujo. |

## Instalar o actualizar

```bash
code --install-extension herramientas/radar-hu/radar-hu.vsix --force
```

O en VS Code: **Extensiones** (`⇧⌘X`) → menú `...` → **Install from VSIX...** → `herramientas/radar-hu/radar-hu.vsix` → **`⇧⌘P` → `Developer: Reload Window`**.
