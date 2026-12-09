# Radar · Historias de usuario (extensión de VS Code — v1.8.0)

| Atajo | Qué hace en la defensa |
|---|---|
| `⌘⌥B` (`Ctrl+Alt+B`) | **Mapa Visual Ordenado de Clases del Back:** ruta completa de arriba hacia abajo (`1. Fábrica central → 2. Controladores → 3. Tácticas → 4. Servicios → 5. DTO → 6. Modelos → 7. Repositorios → 8. Base de datos`), con descripción breve de cada carpeta, buscador instantáneo y clic directo al código. |
| `⌘⌥C` (`Ctrl+Alt+C`) | **Buscador de clases ordenado por carpeta (Entrega 4):** lista todas las clases separadas en el mismo orden exacto del Diagrama de Clases del Back, indicando en qué carpeta está cada una (`back/logica/dto/`, `back/logica/modelos/`, etc.) y saltando directo a su línea. |
| `⌘⌥S` (`Ctrl+Alt+S`) | **Diagrama de Secuencia UML gráfico (SVG):** dibuja la secuencia de cualquier HU con el mismo estilo visual del proyecto (actor, colores por capa, flechas numeradas, bloques `alt`/`else`, post-its y zoom), más guion de 20 segundos y detalle clicable. |
| `⌘⌥H` (`Ctrl+Alt+H`) | **Buscador de Pantallas, Fetch y HU:** busca por pantalla (`pantalla reportar`), por petición (`fetch incidencias`) o por HU (`9.1`). |

## Instalar o actualizar

```bash
code --install-extension "herramientas/radar-hu/radar-hu.vsix" --force
```

Luego en VS Code: **`⇧⌘P` → `Developer: Reload Window`**.
