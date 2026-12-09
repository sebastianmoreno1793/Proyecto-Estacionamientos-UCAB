# Mapa de las historias de usuario en el código

Dónde está cada HU del Sprint 1 (Iteración 1), archivo por archivo, y cómo explicarla. Los códigos,
nombres y responsables son los de [`backlog_y_iteraciones.md`](backlog_y_iteraciones.md) y los de los
Issues de GitHub. Cada enlace abre el archivo en la línea de su etiqueta (en la vista previa de
Markdown de VS Code: <kbd>⌘</kbd> + clic; en GitHub, clic).

> Este mapa sale de las etiquetas `@HU-x.y` del código: **una línea por archivo**, con lo que dice su
> etiqueta. Si agregas un archivo a una HU, ponle la etiqueta en la primera línea y actualiza este mapa.

## Cómo buscar una HU en segundos

- **Etiqueta fija en el código:** `@HU-3.2` (sin espacio y con guion). Está en la primera línea de
  cada archivo que implementa la HU y encima de cada clase o método principal:
  `// @HU-3.2 Simular sensores y placas · Aaron — qué hace este archivo`.
- **Terminal** (en `RadarEstacionamientos_code/`): `grep -rn "@HU-3.2" front back --exclude-dir=node_modules`.
- **VS Code:** la extensión *Todo Tree* agrupa las etiquetas por HU; `.vscode/HU.code-search` es una
  búsqueda guardada de `@HU-` agrupada por archivo.

## Cómo está organizado (vale para todas las HU)

Orientado a objetos y por capas, igual en el front y en el back (una clase por archivo, con el sufijo
de su capa). Un caso de uso con pantalla recorre:

```
FRONT  vistas/ (interfaz) → controladores/ (+valida +muestra +redirige) → validadores/ → servicios/ (fetch) + dto/
         ── fetch /api/... ──▶
BACK   front/app/api/**/route.js (la ruta) → controladores/ → tacticas/ (precondición) → servicios/
         → modelos/ (reglas de negocio) + repositorios/ → basedatos/        ← dto/ (respuesta)
```

| Qué es | Dónde va |
|---|---|
| **Validación** (formato de lo que escribe el usuario) | Front: `validadores/` |
| **Precondición** (sesión, rol) y clave de los sensores | Back: `tacticas/ControlDeAcceso`, `tacticas/AutenticadorDeSensores` |
| **Regla de negocio** (lleno/vacío, solo abiertos, «pendiente», únicos…) | Back: `modelos/` y `servicios/` |
| **Disponibilidad** (avisos defectuosos, sensor que no avisa) | Back: `tacticas/FiltroDeAvisos`, `tacticas/MonitorDeSensores` |

| HU | Responsable | Issue |
|---|---|---|
| [1.1](#hu-11--crear-cuenta-con-el-correo-institucional) Crear cuenta con el correo institucional | Samuel | [#1](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/1) |
| [1.2](#hu-12--detectar-si-es-estudiante-o-profesor) Detectar si es estudiante o profesor | Samuel | [#2](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/2) |
| [1.3](#hu-13--mantener-la-sesión-iniciada-de-forma-segura) Mantener la sesión iniciada de forma segura | Samuel | [#13](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/13) |
| [2.1](#hu-21--registrar-mis-vehículos) Registrar mis vehículos | Samuel | [#14](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/14) |
| [2.2](#hu-22--marcar-estacionamientos-favoritos) Marcar estacionamientos favoritos | Samuel | [#15](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/15) |
| [2.3](#hu-23--registrar-mis-nrc-horario-automático) Registrar mis NRC (horario automático) | Samuel | [#16](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/16) |
| [2.4](#hu-24--elegir-edificio-y-aula-de-cada-nrc) Elegir edificio y aula de cada NRC | Samuel | [#17](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/17) |
| [2.5](#hu-25--cargar-el-catálogo-de-nrc) Cargar el catálogo de NRC | Samuel | [#32](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/32) |
| [3.1](#hu-31--recibir-avisos-de-entrada-y-salida) Recibir avisos de entrada y salida | Aaron | [#3](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/3) |
| [3.2](#hu-32--simular-sensores-y-placas) Simular sensores y placas | Aaron | [#4](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/4) |
| [3.3](#hu-33--probar-escenarios-hora-pico-lleno-y-vaciado) Probar escenarios: hora pico, lleno y vaciado | Aaron | [#18](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/18) |
| [4.1](#hu-41--actualizar-el-aforo-con-cada-entrada-o-salida) Actualizar el aforo con cada entrada o salida | Aaron | [#5](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/5) |
| [4.2](#hu-42--consultar-el-semáforo-de-ocupación) Consultar el semáforo de ocupación | Aaron | [#6](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/6) |
| [4.3](#hu-43--actualizar-el-mapa-al-instante) Actualizar el mapa al instante | Aaron | [#19](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/19) |
| [4.4](#hu-44--ver-qué-estacionamientos-no-tienen-datos) Ver qué estacionamientos no tienen datos | Aaron | [#29](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/29) |
| [5.1](#hu-51--consultar-los-estacionamientos-en-el-mapa-del-campus) Consultar los estacionamientos en el mapa del campus | German | [#7](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/7) |
| [5.4](#hu-54--modificar-la-capacidad-y-el-estado-de-un-estacionamiento) Modificar la capacidad y el estado de un estacionamiento | Sebastian | [#12](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/12) |
| [6.1](#hu-61--registrar-y-actualizar-el-catálogo-de-edificios-ucab) Registrar y actualizar el catálogo de edificios UCAB | German | [#8](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/8) |
| [5.2](#hu-52--ver-los-colores-en-vivo) Ver los colores en vivo | German | [#20](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/20) |
| [5.3](#hu-53--ver-el-detalle-de-cada-estacionamiento) Ver el detalle de cada estacionamiento | German | [#21](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/21) |
| [5.5](#hu-55--crear-y-eliminar-un-estacionamiento) Crear y eliminar un estacionamiento | German | [#46](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/46) |
| [6.2](#hu-62--ver-cuánto-se-camina-hasta-el-edificio) Ver cuánto se camina hasta el edificio | German | [#22](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/22) |
| [6.3](#hu-63--filtrar-por-puestos-para-motos-o-movilidad-reducida) Filtrar por puestos para motos o movilidad reducida | German | [#23](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/23) |
| [7.1](#hu-71--tomar-en-cuenta-el-horario-de-clases) Tomar en cuenta el horario de clases | Manuel | [#24](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/24) |
| [7.2](#hu-72--sugerir-el-estacionamiento-libre-más-cercano) Sugerir el estacionamiento libre más cercano | Manuel | [#9](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/9) |
| [7.3](#hu-73--priorizar-puestos-docentes-profesor) Priorizar puestos docentes (profesor) | Manuel | [#25](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/25) |
| [8.1](#hu-81--activar-las-notificaciones) Activar las notificaciones | Manuel | [#10](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/10) |
| [8.2](#hu-82--recibir-el-aviso-al-pasar-por-la-garita) Recibir el aviso al pasar por la garita | Manuel | [#26](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/26) |
| [8.3](#hu-83--abrir-el-mapa-con-el-estacionamiento-sugerido) Abrir el mapa con el estacionamiento sugerido | Manuel | [#27](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/27) |
| [9.1](#hu-91--crear-una-incidencia) Crear una incidencia | Sebastian | [#11](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/11) |
| [9.2](#hu-92--actualizar-el-estado-de-una-incidencia) Actualizar el estado de una incidencia | Sebastian | [#28](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/28) |
| [9.3](#hu-93--consultar-el-listado-y-el-estado-de-las-incidencias) Consultar el listado y el estado de las incidencias | Sebastian | [#47](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/47) |
| [9.4](#hu-94--eliminar-una-incidencia) Eliminar una incidencia | Sebastian | [#48](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/48) |
| [10.2](#hu-102--ver-gráficos-de-ocupación-por-hora-y-día) Ver gráficos de ocupación por hora y día | Sebastian | [#30](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/30) |
| [10.3](#hu-103--descargar-reportes-en-pdf-o-csv) Descargar reportes en PDF o CSV | Sebastian | [#31](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/31) |

---

## HU 1.1 · Crear cuenta con el correo institucional

**Responsable:** Samuel · **Issue:** [#1](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/1) · **Etiqueta:** `@HU-1.1`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/cuenta/route.js#L1) | Dirección web POST /api/cuenta para crear la cuenta |
| Ruta (API) | [route.js](../front/app/api/sesion/route.js#L1) | Dirección web /api/sesion para entrar, salir y saber quién está conectado |
| Front · pantalla | [page.js](../front/app/entrar/page.js#L2) | Pantalla «Entrar» para iniciar sesión con el correo UCAB |
| Front · pantalla | [page.js](../front/app/perfil/page.js#L3) | Pantalla Perfil con el botón «Salir» |
| Front · pantalla | [page.js](../front/app/registro/page.js#L2) | Pantalla «Crear cuenta» |
| Front · navegación | [middleware.js](../front/middleware.js#L1) | Antes de cada pantalla revisa la sesión (y el rol en /admin) |
| Front · vista | [FormularioCuenta.js](../front/vistas/cuenta/FormularioCuenta.js#L4) | Formulario de correo y contraseña; muestra los mensajes del escenario |
| Front · vista | [PantallaPerfil.js](../front/vistas/perfil/PantallaPerfil.js#L5) | Botón «Salir» en Perfil para cerrar la sesión |
| Front · controlador | [CuentaControlador.js](../front/controladores/CuentaControlador.js#L1) | Control de Crear cuenta, Entrar y Salir: valida, llama a la API y lleva al mapa |
| Front · controlador | [NavegacionControlador.js](../front/controladores/NavegacionControlador.js#L1) | Antes de mostrar una pantalla, revisa que haya sesión (y rol de administrador en /admin) |
| Front · validador | [CuentaValidador.js](../front/validadores/CuentaValidador.js#L1) | Revisa el correo UCAB, la contraseña de 8 o más y que coincidan, con los mensajes del escenario |
| Front · servicio | [CuentaServicio.js](../front/servicios/CuentaServicio.js#L1) | Crea la cuenta, entra, sale y pregunta quién está conectado (fetch) |
| Front · DTO | [CuentaDTO.js](../front/dto/CuentaDTO.js#L1) | Lo que manda Crear cuenta o Entrar: correo y contraseña |
| Front · modelo | [SesionUsuario.js](../front/modelos/SesionUsuario.js#L1) | Quién está usando la app: correo, rol e iniciales del perfil |
| Back · controlador | [CuentaControlador.js](../back/logica/controladores/CuentaControlador.js#L1) | Crea la cuenta, entra, sale y dice quién está conectado (pone y borra la cookie) |
| Back · táctica | [ControlDeAcceso.js](../back/logica/tacticas/ControlDeAcceso.js#L1) | Revisa que la petición venga de alguien con sesión iniciada y con qué rol |
| Back · servicio | [CuentaServicio.js](../back/logica/servicios/CuentaServicio.js#L1) | Crea la cuenta (sin repetir el correo), entra, sale y dice de quién es cada sesión |
| Back · DTO | [CredencialesDTO.js](../back/logica/dto/CredencialesDTO.js#L1) | Correo y contraseña que llegan de Crear cuenta o de Entrar |
| Back · DTO | [UsuarioDTO.js](../back/logica/dto/UsuarioDTO.js#L1) | El usuario tal como sale por la API: correo y rol, nunca la contraseña |
| Back · modelo | [Sesion.js](../back/logica/modelos/Sesion.js#L1) | La sesión abierta: un código secreto (la cookie radar_sesion) y de quién es |
| Back · modelo | [Usuario.js](../back/logica/modelos/Usuario.js#L1) | La cuenta: correo, rol que sale del dominio y contraseña cifrada |
| Back · repositorio | [SesionRepositorio.js](../back/datos/repositorios/SesionRepositorio.js#L1) | Guarda las sesiones abiertas |
| Back · repositorio | [UsuarioRepositorio.js](../back/datos/repositorios/UsuarioRepositorio.js#L1) | Guarda las cuentas (correo, rol y contraseña cifrada) |
| Back · datos | [usuarios_de_prueba.js](../back/datos/basedatos/datos_iniciales/usuarios_de_prueba.js#L1) | Las tres cuentas de prueba (administrador, estudiante y profesor) |
| Pruebas (front) | [CuentaControlador.test.js](../front/pruebas/controladores/CuentaControlador.test.js#L1) | Prueba el control de Crear cuenta, Entrar y Salir |
| Pruebas (front) | [NavegacionControlador.test.js](../front/pruebas/controladores/NavegacionControlador.test.js#L1) | Prueba adónde se redirige según la sesión y el rol |
| Pruebas (front) | [CuentaValidador.test.js](../front/pruebas/validadores/CuentaValidador.test.js#L1) | Prueba la validación de Crear cuenta y Entrar, con los mensajes del escenario |
| Pruebas de unidad | [ControlDeAcceso.test.js](../back/pruebas/unidad/ControlDeAcceso.test.js#L1) | Prueba la precondición: sesión y rol |
| Pruebas de unidad | [CuentaServicio.test.js](../back/pruebas/unidad/CuentaServicio.test.js#L1) | Prueba crear cuenta, entrar, la sesión y las cuentas de prueba |
| Pruebas de unidad | [Usuario.test.js](../back/pruebas/unidad/Usuario.test.js#L1) | Prueba el rol según el dominio y la contraseña cifrada |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js#L1) | Prueba /api/cuenta y /api/sesion (cookie) |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L1) | Prueba el criterio de aceptación de Crear cuenta |

**Qué hace.** Solo la comunidad UCAB crea cuenta. El **front** valida en el orden del diagrama (`CuentaValidador`: dominio 7.1, contraseña de 8 en 8.1, coinciden 9.1) y muestra el mensaje del escenario; el **back** aplica las reglas de negocio: el rol sale del dominio (sin dominio UCAB no hay cuenta, D-003) y el correo no se repite (10.1). Al crear la cuenta se abre la sesión (cookie httpOnly) y va al mapa. `ControlDeAcceso` (precondición) y `middleware.js` piden sesión en el resto de la app.

---

## HU 1.2 · Detectar si es estudiante o profesor

**Responsable:** Samuel · **Issue:** [#2](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/2) · **Etiqueta:** `@HU-1.2`

| Capa | Archivo | Qué hace |
|---|---|---|
| Front · vista | [PantallaPerfil.js](../front/vistas/perfil/PantallaPerfil.js#L1) | Muestra el rol detectado (`estudiante`, `profesor` o `administrador`) en Perfil |
| Back · controlador | [CuentaControlador.js](../back/logica/controladores/CuentaControlador.js#L1) | Expone el rol detectado dentro de `/api/cuenta` y `/api/sesion` |
| Back · servicio | [CuentaServicio.js](../back/logica/servicios/CuentaServicio.js#L1) | Delega la asignación automática del rol al modelo de usuario |
| Back · modelo | [Usuario.js](../back/logica/modelos/Usuario.js#L1) | Detecta `estudiante` si termina en `@est.ucab.edu.ve` o `profesor` si termina en `@ucab.edu.ve` |
| Pruebas de unidad | [SesionSegura.test.js](../back/pruebas/unidad/SesionSegura.test.js#L1) | Prueba la detección de rol según el dominio del correo UCAB |

**Qué hace.** Al crear una cuenta con correo institucional, el sistema ignora cualquier rol forzado en el formulario y determina automáticamente en el back (`Usuario.rolSegunCorreo`) si corresponde a `estudiante` (`@est.ucab.edu.ve`) o `profesor` (`@ucab.edu.ve`).

---

## HU 1.3 · Mantener la sesión iniciada de forma segura

**Responsable:** Samuel · **Issue:** [#13](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/13) · **Etiqueta:** `@HU-1.3`

| Capa | Archivo | Qué hace |
|---|---|---|
| Front · vista | [PantallaPerfil.js](../front/vistas/perfil/PantallaPerfil.js#L2) | Botón «Cerrar sesión en todos los dispositivos» en Perfil |
| Front · controlador | [CuentaControlador.js](../front/controladores/CuentaControlador.js#L2) | Llama `salirDeTodas()` y redirige a `/entrar` |
| Front · servicio | [CuentaServicio.js](../front/servicios/CuentaServicio.js#L2) | Ejecuta `DELETE /api/sesion?todas=1` |
| Back · controlador | [CuentaControlador.js](../back/logica/controladores/CuentaControlador.js#L2) | Emite cookie HttpOnly con `Max-Age=604800` (7 días) y atiende `?todas=1` |
| Back · servicio | [CuentaServicio.js](../back/logica/servicios/CuentaServicio.js#L2) | Valida vigencia de la sesión, elimina vencidas y cierra todas las de un usuario |
| Back · modelo | [Sesion.js](../back/logica/modelos/Sesion.js#L2) | Define vigencia de 7 días (`DURACION_SEGUNDOS`, `estaVigente`, `renovar`) |
| Back · repositorio | [SesionRepositorio.js](../back/datos/repositorios/SesionRepositorio.js#L1) | Agrega `eliminarPorCorreo(correo)` para revocar todas las sesiones del usuario |
| Pruebas de unidad | [SesionSegura.test.js](../back/pruebas/unidad/SesionSegura.test.js#L2) | Prueba expiración a los 7 días, renovación, cookie `Max-Age` y `?todas=1` |

**Qué hace.** Cada sesión vive 7 días (`Max-Age=604800` + `HttpOnly`, `SameSite=Lax`), se limpia al expirar en el servidor (`usuarioDeLaSesion`) y puede revocarse de forma masiva desde Perfil con «Cerrar sesión en todos los dispositivos» (`DELETE /api/sesion?todas=1`).

---

## HU 2.1 · Registrar mis vehículos

**Responsable:** Samuel · **Issue:** [#14](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/14) · **Etiqueta:** `@HU-2.1`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/vehiculos/route.js#L1) | Dirección web /api/vehiculos para «Mis vehículos» |
| Front · pantalla | [page.js](../front/app/perfil/page.js#L2) | Pantalla Perfil con «Mis vehículos» |
| Front · vista | [FormularioVehiculo.js](../front/vistas/perfil/FormularioVehiculo.js#L3) | Formulario para escribir la placa y agregar el vehículo |
| Front · vista | [MensajeVehiculoRegistrado.js](../front/vistas/perfil/MensajeVehiculoRegistrado.js#L1) | Mensaje «Vehículo AB123CD registrado.» |
| Front · vista | [PantallaPerfil.js](../front/vistas/perfil/PantallaPerfil.js#L3) | Sección «Mis vehículos» dentro de Perfil |
| Front · controlador | [VehiculoControlador.js](../front/controladores/VehiculoControlador.js#L1) | Control de Mis vehículos: valida la placa y los datos y manda el vehículo |
| Front · validador | [VehiculoValidador.js](../front/validadores/VehiculoValidador.js#L1) | Revisa la placa (6 o 7 letras y números) y que estén marca, modelo y color |
| Front · servicio | [VehiculoServicio.js](../front/servicios/VehiculoServicio.js#L1) | Pide mis vehículos y registra uno nuevo (fetch) |
| Front · DTO | [VehiculoDTO.js](../front/dto/VehiculoDTO.js#L1) | Lo que manda el formulario de Mis vehículos |
| Back · controlador | [VehiculoControlador.js](../back/logica/controladores/VehiculoControlador.js#L1) | Lista los vehículos del usuario con sesión y registra uno nuevo |
| Back · servicio | [VehiculoServicio.js](../back/logica/servicios/VehiculoServicio.js#L1) | Registra el vehículo a nombre del usuario; la placa no se repite en el Radar |
| Back · DTO | [VehiculoDTO.js](../back/logica/dto/VehiculoDTO.js#L1) | Lo que llega del formulario y lo que ve el dueño |
| Back · modelo | [Placa.js](../back/logica/modelos/Placa.js#L1) | La placa se guarda en mayúsculas y sin espacios ni guiones |
| Back · modelo | [Vehiculo.js](../back/logica/modelos/Vehiculo.js#L1) | Un vehículo a nombre de su dueño, con la placa normalizada |
| Back · repositorio | [VehiculoRepositorio.js](../back/datos/repositorios/VehiculoRepositorio.js#L1) | Guarda los vehículos de cada usuario |
| Pruebas (front) | [AdministracionControladores.test.js](../front/pruebas/controladores/AdministracionControladores.test.js#L1) | Prueba el control de Mis vehículos |
| Pruebas (front) | [VehiculoValidador.test.js](../front/pruebas/validadores/VehiculoValidador.test.js#L1) | Prueba la validación de la placa y los datos del vehículo |
| Pruebas de unidad | [Vehiculo.test.js](../back/pruebas/unidad/Vehiculo.test.js#L1) | Prueba la placa normalizada y el dueño |
| Pruebas de unidad | [VehiculoServicio.test.js](../back/pruebas/unidad/VehiculoServicio.test.js#L1) | Prueba registrar vehículos, que cada quien vea los suyos y que la placa no se repita |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js#L2) | Prueba /api/vehiculos |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L2) | Prueba el criterio de aceptación de Mis vehículos |

**Qué hace.** En Perfil, el usuario registra uno o varios vehículos. `VehiculoValidador` (front) revisa la placa (6 o 7 letras y números) y los datos; el back guarda la placa normalizada (`Placa`, la misma que usa la garita) y no deja repetirla (`VehiculoServicio`). Cada quien ve solo los suyos.

---

## HU 2.2 · Marcar estacionamientos favoritos

**Responsable:** Samuel · **Issue:** [#15](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/15) · **Etiqueta:** `@HU-2.2`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/favoritos/route.js#L1) | Lista (`GET`) y guarda (`POST`) estacionamientos favoritos en `/api/favoritos` |
| Ruta (API) | [route.js](../front/app/api/favoritos/[id]/route.js#L1) | Quita un favorito (`DELETE`) en `/api/favoritos/:id` |
| Front · vista | [TarjetaEstacionamiento.js](../front/vistas/mapa/TarjetaEstacionamiento.js#L1) | Botón con estrella para marcar o quitar favorito en la tarjeta del mapa |
| Front · vista | [MaquetaCampus.js](../front/vistas/mapa/MaquetaCampus.js#L1) | Carga favoritos del usuario y actualiza su estado al tocar el botón |
| Front · vista | [PantallaPerfil.js](../front/vistas/perfil/PantallaPerfil.js#L4) | Sección «Estacionamientos favoritos» con enlace al mapa y botón Quitar |
| Front · controlador | [FavoritoControlador.js](../front/controladores/FavoritoControlador.js#L1) | Controla `listar`, `alternar` y `quitar` |
| Front · servicio | [FavoritoServicio.js](../front/servicios/FavoritoServicio.js#L1) | Cliente HTTP (`fetch`) contra `/api/favoritos` |
| Back · controlador | [FavoritoControlador.js](../back/logica/controladores/FavoritoControlador.js#L1) | Verifica sesión y atiende `/api/favoritos` y `/api/favoritos/:id` |
| Back · servicio | [FavoritoServicio.js](../back/logica/servicios/FavoritoServicio.js#L1) | Valida existencia del estacionamiento, evita duplicados y protege propiedad |
| Back · DTO | [FavoritoDTO.js](../back/logica/dto/FavoritoDTO.js#L1) | Expone el favorito junto con los libres y semáforo vigentes |
| Back · modelo | [Favorito.js](../back/logica/modelos/Favorito.js#L1) | Vincula cuenta normalizada con `estacionamientoId` |
| Back · repositorio | [FavoritoRepositorio.js](../back/datos/repositorios/FavoritoRepositorio.js#L1) | Persiste favoritos en memoria por usuario |
| Pruebas (front) | [FavoritoControlador.test.js](../front/pruebas/controladores/FavoritoControlador.test.js#L1) | Prueba alternado de favorito y manejo de errores |
| Pruebas de unidad | [FavoritoServicio.test.js](../back/pruebas/unidad/FavoritoServicio.test.js#L1) | Prueba alta, duplicado, aislamiento y borrado de favoritos |
| Pruebas de integración | [favoritos.test.js](../back/pruebas/integracion/favoritos.test.js#L1) | Prueba HTTP `/api/favoritos` (`401`, `201`, `409`, `403`, `200`) |

**Qué hace.** Desde la tarjeta de cualquier estacionamiento en `/mapa` o desde la sección «Estacionamientos favoritos» en `/perfil`, el usuario autenticado guarda o quita sus estacionamientos frecuentes (`POST`/`DELETE /api/favoritos`) sin duplicados y con aislamiento por cuenta.

---

## HU 2.3 · Registrar mis NRC (horario automático)

**Responsable:** Samuel · **Issue:** [#16](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/16) · **Etiqueta:** `@HU-2.3`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/nrc/route.js#L1) | Consulta el catálogo semilla de Ingeniería (`GET /api/nrc` y `?codigo=`) |
| Ruta (API) | [route.js](../front/app/api/mis-nrc/route.js#L1) | Lista (`GET`) y registra (`POST`) los NRC del usuario en `/api/mis-nrc` |
| Front · vista | [FormularioNrc.js](../front/vistas/perfil/FormularioNrc.js#L1) | Formulario plegable en Perfil con vista previa automática del horario |
| Front · vista | [PantallaPerfil.js](../front/vistas/perfil/PantallaPerfil.js#L4) | Sección «Mis materias (NRC · Ingeniería)» dentro de Perfil |
| Front · controlador | [NrcControlador.js](../front/controladores/NrcControlador.js#L1) | Valida formato del NRC, consulta catálogo y registra vía `fetch` |
| Front · validador | [NrcValidador.js](../front/validadores/NrcValidador.js#L1) | Valida código NRC de 5 dígitos y ubicación opcional conjunta |
| Front · servicio | [NrcServicio.js](../front/servicios/NrcServicio.js#L1) | Pide el catálogo de Ingeniería y registra/lista los NRC (`fetch`) |
| Front · DTO | [NrcDTO.js](../front/dto/NrcDTO.js#L1) | Datos enviados al registrar o actualizar un NRC |
| Back · controlador | [NrcControlador.js](../back/logica/controladores/NrcControlador.js#L1) | Expone `/api/nrc` y `/api/mis-nrc` con verificación de sesión |
| Back · servicio | [NrcServicio.js](../back/logica/servicios/NrcServicio.js#L1) | Valida existencia en catálogo de Ingeniería, duplicado y choque de horario |
| Back · DTO | [NrcDTO.js](../back/logica/dto/NrcDTO.js#L1) | Datos de catálogo e inscripciones NRC |
| Back · modelo | [MateriaNrc.js](../back/logica/modelos/MateriaNrc.js#L1) | Materia de Ingeniería con bloques horarios y detección de solapamientos |
| Back · modelo | [InscripcionNrc.js](../back/logica/modelos/InscripcionNrc.js#L1) | NRC registrado a nombre del usuario con horario automático |
| Back · repositorio | [CatalogoNrcRepositorio.js](../back/datos/repositorios/CatalogoNrcRepositorio.js#L1) | Lee el catálogo semilla de la Escuela de Ingeniería |
| Back · repositorio | [NrcRepositorio.js](../back/datos/repositorios/NrcRepositorio.js#L1) | Guarda los NRC inscritos por cada usuario |
| Back · datos | [nrc_ingenieria.js](../back/datos/basedatos/datos_iniciales/nrc_ingenieria.js#L1) | Catálogo semilla de NRC de la Escuela de Ingeniería (Restricción 6) |
| Pruebas (front) | [NrcValidador.test.js](../front/pruebas/validadores/NrcValidador.test.js#L1) | Prueba validación de NRC (5 dígitos) y ubicación |
| Pruebas (front) | [NrcControlador.test.js](../front/pruebas/controladores/NrcControlador.test.js#L1) | Prueba registro y asignación de ubicación en `NrcControlador` |
| Pruebas de unidad | [NrcServicio.test.js](../back/pruebas/unidad/NrcServicio.test.js#L1) | Prueba catálogo, horario automático, duplicados, choques y ubicación |
| Pruebas de integración | [nrc.test.js](../back/pruebas/integracion/nrc.test.js#L1) | Prueba `GET /api/nrc` y `GET/POST/PATCH/DELETE /api/mis-nrc` |

**Qué hace.** En Perfil, al ingresar un código NRC de 5 dígitos, el sistema consulta el catálogo semilla de Ingeniería (`GET /api/nrc`) y muestra/carga automáticamente la materia y sus bloques horarios. El back impide repetir el mismo NRC o inscribir dos materias con choque de horario (`409`).

---

## HU 2.4 · Elegir edificio y aula de cada NRC

**Responsable:** Samuel · **Issue:** [#17](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/17) · **Etiqueta:** `@HU-2.4`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/mis-nrc/[nrc]/route.js#L1) | Asigna edificio/aula (`PATCH`) o quita (`DELETE`) un NRC en `/api/mis-nrc/:nrc` |
| Front · vista | [TarjetaNrc.js](../front/vistas/perfil/TarjetaNrc.js#L1) | Tarjeta por NRC con selector de edificio (`GET /api/edificios`), aula y botón Quitar |
| Front · vista | [PantallaPerfil.js](../front/vistas/perfil/PantallaPerfil.js#L5) | Carga el catálogo de edificios para asignarlos a cada NRC |
| Front · validador | [UbicacionNrcValidador.js](../front/validadores/UbicacionNrcValidador.js#L1) | Exige seleccionar edificio de la lista y escribir el aula (máx. 20 caracteres) |
| Back · controlador | [NrcControlador.js](../back/logica/controladores/NrcControlador.js#L2) | Atiende `PATCH` y `DELETE /api/mis-nrc/:nrc` verificando sesión |
| Back · servicio | [NrcServicio.js](../back/logica/servicios/NrcServicio.js#L2) | Verifica que el NRC sea del usuario y que el edificio exista en `EdificioRepositorio` |
| Back · modelo | [InscripcionNrc.js](../back/logica/modelos/InscripcionNrc.js#L2) | Valida el aula y enlaza `edificioId` + `edificioNombre` |

**Qué hace.** Sobre cada NRC inscrito en Perfil, el usuario elige el edificio desde la lista real del catálogo UCAB (`EdificioControlador` / HU 6.1) e indica el aula (`PATCH /api/mis-nrc/:nrc`), o puede quitar el NRC (`DELETE`).

---

## HU 2.5 · Cargar el catálogo de NRC

**Responsable:** Samuel · **Issue:** [#32](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/32) · **Etiqueta:** `@HU-2.5`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/nrc/route.js#L2) | Expone `POST /api/nrc` para reemplazar el catálogo desde Administración |
| Front · pantalla | [page.js](../front/app/admin/nrc/page.js#L1) | Pantalla `/admin/nrc` protegida para administradores |
| Front · vista | [PantallaCatalogoNrc.js](../front/vistas/admin/PantallaCatalogoNrc.js#L1) | Formulario CSV/JSON (archivo o texto) y lista de materias cargadas |
| Front · vista | [MenuAdmin.js](../front/vistas/comunes/MenuAdmin.js#L1) | Enlace «Catálogo NRC» en la barra de Administración |
| Front · controlador | [NrcControlador.js](../front/controladores/NrcControlador.js#L3) | Valida y envía el catálogo vía `cargarCatalogo` |
| Front · validador | [CatalogoNrcValidador.js](../front/validadores/CatalogoNrcValidador.js#L1) | Parsea JSON o CSV (`NRC,Materia,Día,Inicio,Fin`) agrupando bloques |
| Front · servicio | [NrcServicio.js](../front/servicios/NrcServicio.js#L3) | Envía `POST /api/nrc` con la lista validada |
| Back · controlador | [NrcControlador.js](../back/logica/controladores/NrcControlador.js#L3) | Restringe `POST /api/nrc` al rol administrador (`401`/`403`) |
| Back · servicio | [NrcServicio.js](../back/logica/servicios/NrcServicio.js#L3) | Valida formato, unicidad de NRC, Escuela de Ingeniería y bloques horarios |
| Back · repositorio | [CatalogoNrcRepositorio.js](../back/datos/repositorios/CatalogoNrcRepositorio.js#L2) | Reemplaza el catálogo completo en memoria con `reemplazarTodo` |
| Pruebas (front) | [CatalogoNrcValidador.test.js](../front/pruebas/validadores/CatalogoNrcValidador.test.js#L1) | Prueba análisis CSV/JSON y rechazo de formatos o horarios inválidos |
| Pruebas (front) | [NrcControlador.test.js](../front/pruebas/controladores/NrcControlador.test.js#L3) | Prueba `cargarCatalogo` en el controlador |
| Pruebas de unidad | [NrcServicio.test.js](../back/pruebas/unidad/NrcServicio.test.js#L3) | Prueba `cargarCatalogo` y validaciones de negocio |
| Pruebas de integración | [nrc.test.js](../back/pruebas/integracion/nrc.test.js#L3) | Prueba control de rol (`401`/`403`/`400`/`200`) en `POST /api/nrc` |

**Qué hace.** Desde `/admin/nrc`, el administrador puede cargar un archivo `.csv` o `.json` (o pegar su contenido) con los NRC oficiales de la Escuela de Ingeniería; el sistema valida estructura, horarios y unicidad y actualiza el catálogo disponible para Perfil (`GET /api/nrc`).

---

## HU 3.1 · Recibir avisos de entrada y salida

**Responsable:** Aaron · **Issue:** [#3](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/3) · **Etiqueta:** `@HU-3.1`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/avisos/route.js#L1) | Dirección web /api/avisos: aquí llegan los avisos de los sensores |
| Front · pantalla | [page.js](../front/app/admin/garita/page.js#L2) | Pantalla de la garita: avisos recibidos |
| Front · vista | [PantallaGarita.js](../front/vistas/admin/PantallaGarita.js#L3) | Lista de avisos recibidos y sensores que dejaron de avisar |
| Front · controlador | [GaritaControlador.js](../front/controladores/GaritaControlador.js#L1) | Control de Administrar › Garita: trae los avisos y el estado de los sensores |
| Front · servicio | [GaritaServicio.js](../front/servicios/GaritaServicio.js#L1) | Pide los avisos recibidos y el estado de los sensores (fetch) |
| Back · controlador | [AvisoControlador.js](../back/logica/controladores/AvisoControlador.js#L1) | Recibe los avisos de los sensores (POST /api/avisos) y lista los recibidos (GET) |
| Back · táctica | [AutenticadorDeSensores.js](../back/logica/tacticas/AutenticadorDeSensores.js#L1) | Solo quien tiene la clave de los sensores puede avisar entradas y salidas |
| Back · táctica | [MonitorDeSensores.js](../back/logica/tacticas/MonitorDeSensores.js#L1) | Detecta el sensor que dejó de avisar (timeout) |
| Back · servicio | [AforoServicio.js](../back/logica/servicios/AforoServicio.js#L1) | Registra cada entrada o salida con su hora |
| Back · DTO | [AvisoDTO.js](../back/logica/dto/AvisoDTO.js#L1) | Lo que manda el sensor: estacionamiento, ENTRADA o SALIDA e id del aviso |
| Back · DTO | [MovimientoDTO.js](../back/logica/dto/MovimientoDTO.js#L1) | Un movimiento aceptado tal como sale por la API |
| Back · modelo | [Movimiento.js](../back/logica/modelos/Movimiento.js#L1) | Una entrada o salida aceptada, con su hora |
| Back · repositorio | [MovimientoRepositorio.js](../back/datos/repositorios/MovimientoRepositorio.js#L1) | Guarda cada entrada o salida aceptada |
| Pruebas de unidad | [AforoServicio.test.js](../back/pruebas/unidad/AforoServicio.test.js#L1) | Prueba que cada aviso quede registrado con su hora |
| Pruebas de unidad | [AutenticadorDeSensores.test.js](../back/pruebas/unidad/AutenticadorDeSensores.test.js#L1) | Prueba la táctica que autentica a los sensores |
| Pruebas de unidad | [MonitorDeSensores.test.js](../back/pruebas/unidad/MonitorDeSensores.test.js#L1) | Prueba la táctica de timeout del sensor que deja de avisar |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js#L3) | Prueba POST y GET /api/avisos |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L3) | Prueba el criterio de aceptación de los avisos de los sensores |

**Qué hace.** Cada sensor manda «entró» o «salió» a `POST /api/avisos` con su clave (`AutenticadorDeSensores`) y queda registrado con la hora (`Movimiento`). El simulador y Postman entran por el mismo camino (D-002). `MonitorDeSensores` (táctica de timeout) marca el sensor que deja de avisar.

---

## HU 3.2 · Simular sensores y placas

**Responsable:** Aaron · **Issue:** [#4](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/4) · **Etiqueta:** `@HU-3.2`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/garita/lecturas/route.js#L1) | Dirección web /api/garita/lecturas para las placas |
| Front · pantalla | [page.js](../front/app/admin/garita/page.js#L3) | Pantalla de la garita: placas leídas |
| Front · vista | [PantallaGarita.js](../front/vistas/admin/PantallaGarita.js#L4) | Placas leídas |
| Front · controlador | [GaritaControlador.js](../front/controladores/GaritaControlador.js#L2) | Trae las placas leídas |
| Front · servicio | [GaritaServicio.js](../front/servicios/GaritaServicio.js#L2) | Pide las placas leídas (fetch) |
| Back · controlador | [GaritaControlador.js](../back/logica/controladores/GaritaControlador.js#L1) | Recibe las placas del lector de la garita (POST) y las lista al administrador (GET) |
| Back · táctica | [AutenticadorDeSensores.js](../back/logica/tacticas/AutenticadorDeSensores.js#L2) | Solo el lector de placas (o el simulador) con la clave puede mandar placas |
| Back · servicio | [GaritaServicio.js](../back/logica/servicios/GaritaServicio.js#L1) | Registra cada placa leída en la garita sin duplicar los reintentos |
| Back · DTO | [LecturaDePlacaDTO.js](../back/logica/dto/LecturaDePlacaDTO.js#L1) | Lo que manda el lector de la garita y lo que se devuelve |
| Back · modelo | [LecturaDePlaca.js](../back/logica/modelos/LecturaDePlaca.js#L1) | Una placa leída en la garita, con su sentido y su hora |
| Back · modelo | [Placa.js](../back/logica/modelos/Placa.js#L2) | La garita guarda la placa igual que «Mis vehículos» |
| Back · repositorio | [LecturaDePlacaRepositorio.js](../back/datos/repositorios/LecturaDePlacaRepositorio.js#L1) | Guarda las placas leídas en la garita |
| Pruebas de unidad | [AutenticadorDeSensores.test.js](../back/pruebas/unidad/AutenticadorDeSensores.test.js#L2) | Prueba que el lector de placas (y el simulador) necesite la clave |
| Pruebas de unidad | [GaritaServicio.test.js](../back/pruebas/unidad/GaritaServicio.test.js#L1) | Prueba que la placa leída quede con su hora y no se duplique |
| Pruebas de unidad | [Vehiculo.test.js](../back/pruebas/unidad/Vehiculo.test.js#L2) | La garita guarda la placa igual que «Mis vehículos» |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js#L4) | Prueba /api/garita/lecturas |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L4) | Prueba el criterio de aceptación del lector de placas |

**Qué hace.** El lector de la garita manda la placa a `POST /api/garita/lecturas`; se guarda normalizada con su sentido y hora, sin duplicar reintentos. Las placas solo las ve el administrador y nunca van al canal en vivo. El simulador (proyecto aparte) usa la misma API.

---

## HU 4.1 · Actualizar el aforo con cada entrada o salida

**Responsable:** Aaron · **Issue:** [#5](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/5) · **Etiqueta:** `@HU-4.1`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/avisos/route.js#L2) | Dirección web /api/avisos que actualiza el aforo |
| Front · pantalla | [page.js](../front/app/admin/garita/page.js#L4) | Pantalla de la garita: avisos rechazados |
| Front · vista | [PantallaGarita.js](../front/vistas/admin/PantallaGarita.js#L5) | Avisos rechazados, por qué, y sensores con falla |
| Front · controlador | [GaritaControlador.js](../front/controladores/GaritaControlador.js#L3) | Trae los avisos rechazados |
| Front · servicio | [GaritaServicio.js](../front/servicios/GaritaServicio.js#L3) | Pide los avisos rechazados (fetch) |
| Back · controlador | [AvisoControlador.js](../back/logica/controladores/AvisoControlador.js#L2) | Con cada aviso, actualiza el aforo; los rechazados responden 404 o 409 |
| Back · táctica | [FiltroDeAvisos.js](../back/logica/tacticas/FiltroDeAvisos.js#L1) | Ignora los avisos defectuosos sin detener el sistema y los registra; con N seguidos marca el sensor con falla |
| Back · servicio | [AforoServicio.js](../back/logica/servicios/AforoServicio.js#L2) | Con cada aviso suma o resta un ocupado, pasando por el filtro de avisos |
| Back · DTO | [AvisoRechazadoDTO.js](../back/logica/dto/AvisoRechazadoDTO.js#L1) | Un aviso rechazado tal como lo ve el administrador |
| Back · modelo | [AvisoRechazado.js](../back/logica/modelos/AvisoRechazado.js#L1) | Un aviso que no cambió el aforo, con su hora y su motivo |
| Back · modelo | [Estacionamiento.js](../back/logica/modelos/Estacionamiento.js#L1) | Una entrada ocupa un puesto y una salida lo libera; nunca menos de 0 ni más que la capacidad |
| Back · repositorio | [AvisoRechazadoRepositorio.js](../back/datos/repositorios/AvisoRechazadoRepositorio.js#L1) | Guarda los avisos rechazados y las anomalías |
| Back · repositorio | [EstacionamientoRepositorio.js](../back/datos/repositorios/EstacionamientoRepositorio.js#L1) | Lee y guarda el aforo de cada estacionamiento |
| Pruebas de unidad | [AforoServicio.test.js](../back/pruebas/unidad/AforoServicio.test.js#L2) | Prueba que el aforo cambie y que los rechazos no lo cambien |
| Pruebas de unidad | [Estacionamiento.test.js](../back/pruebas/unidad/Estacionamiento.test.js#L1) | Prueba que el aforo suba y baje sin salirse de 0 y la capacidad |
| Pruebas de unidad | [FiltroDeAvisos.test.js](../back/pruebas/unidad/FiltroDeAvisos.test.js#L1) | Prueba la táctica que ignora los avisos defectuosos y marca el sensor con falla |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js#L5) | Prueba los códigos de los avisos rechazados |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L5) | Prueba el criterio de aceptación del aforo |

**Qué hace.** `AforoServicio` pasa cada aviso por `FiltroDeAvisos` (táctica: ignorar comportamiento defectuoso) y aplica la regla del modelo `Estacionamiento` (`registrarEntrada()` / `registrarSalida()`): nunca menos de 0 ni más que la capacidad. Lo imposible (lleno, vacío) no cambia el aforo, queda registrado como anomalía y, con 3 seguidos, el sensor queda «con falla».

---

## HU 4.2 · Consultar el semáforo de ocupación

**Responsable:** Aaron · **Issue:** [#6](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/6) · **Etiqueta:** `@HU-4.2`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/estacionamientos/route.js#L1) | Dirección web GET /api/estacionamientos con la ocupación y el semáforo |
| Front · pantalla | [page.js](../front/app/mapa/page.js#L3) | Pantalla Mapa con el semáforo de cada estacionamiento |
| Front · pantalla | [page.js](../front/app/page.js#L2) | Pantalla Inicio con el semáforo de cada estacionamiento |
| Front · vista | [ColoresSemaforo.js](../front/vistas/comunes/ColoresSemaforo.js#L1) | Colores del semáforo: verde «Hay puesto», rojo «No hay puesto» y gris «Cerrado» (D-007, D-009) |
| Front · vista | [Inicio.js](../front/vistas/inicio/Inicio.js#L3) | Rejilla de Inicio con libres y estado de cada estacionamiento |
| Front · vista | [MaquetaCampus.js](../front/vistas/mapa/MaquetaCampus.js#L4) | En el mapa, muestra libres y el estado en texto |
| Front · vista | [PanelPuestos.js](../front/vistas/mapa/PanelPuestos.js#L3) | Lista «¿Dónde hay puesto?» al lado del mapa |
| Front · controlador | [EstacionamientoControlador.js](../front/controladores/EstacionamientoControlador.js#L1) | Control del mapa y del Inicio: trae los estacionamientos y los mantiene en vivo |
| Front · servicio | [EstacionamientoServicio.js](../front/servicios/EstacionamientoServicio.js#L1) | Pide los estacionamientos con sus libres y su semáforo (fetch) |
| Front · DTO | [EstacionamientoDTO.js](../front/dto/EstacionamientoDTO.js#L1) | Lo que el front recibe de cada estacionamiento: libres, porcentaje y semáforo |
| Back · controlador | [EstacionamientoControlador.js](../back/logica/controladores/EstacionamientoControlador.js#L1) | Entrega la ocupación y el semáforo de cada estacionamiento (GET) |
| Back · servicio | [EstacionamientoServicio.js](../back/logica/servicios/EstacionamientoServicio.js#L1) | Entrega cada estacionamiento con sus libres y su semáforo |
| Back · DTO | [EstacionamientoDTO.js](../back/logica/dto/EstacionamientoDTO.js#L1) | Lo que cualquiera puede ver: libres, porcentaje y semáforo, sin datos personales |
| Back · modelo | [Estacionamiento.js](../back/logica/modelos/Estacionamiento.js#L2) | Calcula los libres, el porcentaje y el semáforo |
| Back · modelo | [Semaforo.js](../back/logica/modelos/Semaforo.js#L1) | Los tres estados del semáforo: «Hay puesto», «No hay puesto» y «Cerrado» (D-009) |
| Pruebas de unidad | [Estacionamiento.test.js](../back/pruebas/unidad/Estacionamiento.test.js#L2) | Prueba libres, porcentaje y semáforo |
| Pruebas de unidad | [EstacionamientoServicio.test.js](../back/pruebas/unidad/EstacionamientoServicio.test.js#L1) | Prueba la lista con libres y semáforo |
| Pruebas de unidad | [Semaforo.test.js](../back/pruebas/unidad/Semaforo.test.js#L1) | Prueba los tres estados y sus textos (D-009) |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js#L6) | Prueba GET /api/estacionamientos |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L6) | Prueba el criterio de aceptación del semáforo |

**Qué hace.** `Semaforo` decide (D-009): verde «Hay puesto» con al menos un libre, rojo «No hay puesto» sin libres, gris «Cerrado». Viaja en `EstacionamientoDTO.semaforo`; el front solo elige los colores (`ColoresSemaforo`).

---

## HU 3.3 · Probar escenarios: hora pico, lleno y vaciado

**Responsable:** Aaron · **Issue:** [#18](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/18) · **Etiqueta:** `@HU-3.3`

| Capa | Archivo | Qué hace |
|---|---|---|
| Simulador · vista | [PanelDeControl.js](../../RadarEstacionamientos_simulador/componentes_visuales/PanelDeControl.js) | Botones de escenarios y resultado de verificación |
| Simulador · controlador | [SimuladorControlador.js](../../RadarEstacionamientos_simulador/controladores/SimuladorControlador.js) | Ejecuta hora pico, llenar, fin de clases y vaciado |
| Simulador · escenarios | [GeneradorDeEscenarios.js](../../RadarEstacionamientos_simulador/escenarios_prueba/GeneradorDeEscenarios.js) | Genera la secuencia de avisos de cada escenario |
| Simulador · verificador | [VerificadorDeEscenarios.js](../../RadarEstacionamientos_simulador/escenarios_prueba/VerificadorDeEscenarios.js) | Comprueba contra la app si el aforo final quedó correcto |
| Pruebas (simulador) | [escenarios.test.js](../../RadarEstacionamientos_simulador/pruebas_automaticas/escenarios.test.js) | Prueba generación y verificación de escenarios |
| Pruebas de aceptación | [criterios_sprint2_aaron.test.js](../back/pruebas/aceptacion/criterios_sprint2_aaron.test.js) | Prueba escenarios completos contra la API del back |

**Qué hace.** Al ejecutar hora pico, llenar o vaciar el campus en el simulador, `VerificadorDeEscenarios` consulta el estado resultante en la app base y reporta si cada estacionamiento cumplió las reglas esperadas.

---

## HU 4.3 · Actualizar el mapa al instante

**Responsable:** Aaron · **Issue:** [#19](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/19) · **Etiqueta:** `@HU-4.3`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/eventos/route.js) | Stream Server-Sent Events `/api/eventos` |
| Front · vista | [MaquetaCampus.js](../front/vistas/mapa/MaquetaCampus.js) | Aplica cada cambio en vivo y recarga al volver a la pestaña |
| Front · servicio | [EventosEnVivoServicio.js](../front/servicios/EventosEnVivoServicio.js) | Escucha `EventSource` y maneja `visibilitychange` (celular dormido) |
| Back · servicio | [EventosEnVivoServicio.js](../back/logica/servicios/EventosEnVivoServicio.js) | Emite eventos `AVISO` y `ESTACIONAMIENTO` sin datos personales |
| Pruebas (front) | [EnVivoYSinDatos.test.js](../front/pruebas/controladores/EnVivoYSinDatos.test.js) | Prueba reconexión y actualización al volver |
| Pruebas de aceptación | [criterios_sprint2_aaron.test.js](../back/pruebas/aceptacion/criterios_sprint2_aaron.test.js) | Prueba stream SSE sin caché ni fugas |

**Qué hace.** El mapa se actualiza en tiempo real vía SSE (`/api/eventos`) y se resincroniza automáticamente si el navegador/teléfono durmió la pestaña.

---

## HU 4.4 · Ver qué estacionamientos no tienen datos

**Responsable:** Aaron · **Issue:** [#29](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/29) · **Etiqueta:** `@HU-4.4`

| Capa | Archivo | Qué hace |
|---|---|---|
| Back · táctica | [VigiaDeDatos.js](../back/logica/tacticas/VigiaDeDatos.js) | Detecta sensor sin avisos o con fallas y avisa cambios |
| Back · servicio | [EstacionamientoServicio.js](../back/logica/servicios/EstacionamientoServicio.js) | Marca `sinDatos` y revisa sensores cada minuto desde `Fabrica.js` |
| Back · DTO | [EstacionamientoDTO.js](../back/logica/dto/EstacionamientoDTO.js) | Expone `sinDatos: { motivo, ultimoAviso, minutosSinAviso }` |
| Front · controlador | [EstacionamientoControlador.js](../front/controladores/EstacionamientoControlador.js) | Excluye los «sin datos» del total y ordena el listado |
| Front · vista | [ColoresSemaforo.js](../front/vistas/comunes/ColoresSemaforo.js) | Estilo visual «Sin datos» (gris punteado, respetando D-009) |
| Front · vista | [Inicio.js](../front/vistas/inicio/Inicio.js), [PanelPuestos.js](../front/vistas/mapa/PanelPuestos.js), [TarjetaEstacionamiento.js](../front/vistas/mapa/TarjetaEstacionamiento.js) | Muestra advertencia y motivo sin sumar cifras dudosas |
| Pruebas (front) | [EnVivoYSinDatos.test.js](../front/pruebas/controladores/EnVivoYSinDatos.test.js) | Prueba totales, orden y textos de «Sin datos» |
| Pruebas de aceptación | [criterios_sprint2_aaron.test.js](../back/pruebas/aceptacion/criterios_sprint2_aaron.test.js) | Prueba detección, aviso SSE y recuperación al llegar un aviso bueno |

**Qué hace.** Combina `MonitorDeSensores` y `FiltroDeAvisos` en `VigiaDeDatos`: si un sensor deja de avisar o falla, su estacionamiento aparece en gris punteado como «Sin datos» sin falsear el conteo del campus.

---

## HU 5.1 · Consultar los estacionamientos en el mapa del campus

**Responsable:** German · **Issue:** [#7](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/7) · **Etiqueta:** `@HU-5.1`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/estacionamientos/route.js#L2) | Dirección web GET /api/estacionamientos para dibujar el mapa |
| Front · pantalla | [page.js](../front/app/mapa/page.js#L2) | Pantalla Mapa del campus |
| Front · vista | [MaquetaCampus.js](../front/vistas/mapa/MaquetaCampus.js#L3) | Dibuja el mapa con el nombre de cada estacionamiento |
| Back · controlador | [EstacionamientoControlador.js](../back/logica/controladores/EstacionamientoControlador.js#L2) | Con su forma para dibujarlos (GET) |
| Back · servicio | [EstacionamientoServicio.js](../back/logica/servicios/EstacionamientoServicio.js#L2) | Con la forma para dibujarlos |
| Back · DTO | [EstacionamientoDTO.js](../back/logica/dto/EstacionamientoDTO.js#L2) | Con la forma (polígono y pisos) para dibujarlo |
| Back · modelo | [Estacionamiento.js](../back/logica/modelos/Estacionamiento.js#L3) | Guarda la forma (polígono y pisos) para dibujarlo |
| Back · datos | [capacidad_inicial.js](../back/datos/basedatos/datos_iniciales/capacidad_inicial.js#L1) | Capacidad de ejemplo (todavía no real) de cada estacionamiento |
| Back · datos | [estacionamientos.js](../back/datos/basedatos/datos_iniciales/estacionamientos.js#L1) | Catálogo de estacionamientos del campus que se dibujan en el mapa |
| Pruebas de unidad | [DatosIniciales.test.js](../back/pruebas/unidad/DatosIniciales.test.js#L1) | Prueba que la lista sirva para dibujar el mapa |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L7) | Prueba el criterio de aceptación del mapa |

**Qué hace.** `GET /api/estacionamientos` entrega cada estacionamiento con su polígono; `MaquetaCampus` lo dibuja sobre la maqueta y se actualiza por el canal en vivo.

---

## HU 5.4 · Modificar la capacidad y el estado de un estacionamiento

**Responsable:** Sebastian · **Issue:** [#12](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/12) · **Etiqueta:** `@HU-5.4`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/estacionamientos/[id]/route.js#L1) | Dirección web PATCH /api/estacionamientos/:id |
| Front · pantalla | [page.js](../front/app/admin/puestos/page.js#L2) | Pantalla Administrar › Puestos |
| Front · vista | [FilaPuesto.js](../front/vistas/admin/FilaPuesto.js#L3) | Fila de un estacionamiento con su capacidad y el interruptor «Activo» |
| Front · vista | [MensajeCambiosGuardados.js](../front/vistas/admin/MensajeCambiosGuardados.js#L1) | Mensaje «Cambios guardados.» |
| Front · vista | [PantallaPuestos.js](../front/vistas/admin/PantallaPuestos.js#L3) | Pantalla Administrar › Puestos |
| Front · controlador | [EstacionamientoControlador.js](../front/controladores/EstacionamientoControlador.js#L2) | Control de Administrar › Puestos: valida y guarda capacidad y estado |
| Front · validador | [CapacidadValidador.js](../front/validadores/CapacidadValidador.js#L1) | Revisa que la capacidad sea un entero entre 1 y 2000 y que «activo» sea sí o no |
| Front · servicio | [EstacionamientoServicio.js](../front/servicios/EstacionamientoServicio.js#L2) | Manda la capacidad y el estado nuevos (fetch PATCH) |
| Front · DTO | [CambioDeEstacionamientoDTO.js](../front/dto/CambioDeEstacionamientoDTO.js#L1) | Lo que manda el administrador: capacidad y abierto o cerrado |
| Back · controlador | [EstacionamientoControlador.js](../back/logica/controladores/EstacionamientoControlador.js#L3) | Recibe el cambio de capacidad o estado (PATCH, solo administrador) |
| Back · servicio | [EstacionamientoServicio.js](../back/logica/servicios/EstacionamientoServicio.js#L3) | Cambia la capacidad y abre o cierra |
| Back · DTO | [EstacionamientoDTO.js](../back/logica/dto/EstacionamientoDTO.js#L3) | Los cambios que manda el administrador |
| Back · modelo | [Estacionamiento.js](../back/logica/modelos/Estacionamiento.js#L4) | Cambia la capacidad y abre o cierra; si la capacidad queda por debajo de los ocupados, hay 0 libres |
| Back · repositorio | [EstacionamientoRepositorio.js](../back/datos/repositorios/EstacionamientoRepositorio.js#L2) | Guarda la capacidad nueva y si está abierto |
| Pruebas (front) | [AdministracionControladores.test.js](../front/pruebas/controladores/AdministracionControladores.test.js#L2) | Prueba el control de Administrar › Puestos |
| Pruebas (front) | [CapacidadValidador.test.js](../front/pruebas/validadores/CapacidadValidador.test.js#L1) | Prueba la validación de la capacidad nueva y de «activo» |
| Pruebas de unidad | [Estacionamiento.test.js](../back/pruebas/unidad/Estacionamiento.test.js#L3) | Prueba la capacidad nueva y abrir o cerrar |
| Pruebas de unidad | [EstacionamientoServicio.test.js](../back/pruebas/unidad/EstacionamientoServicio.test.js#L2) | Prueba cambiar capacidad y abrir o cerrar |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js#L7) | Prueba PATCH /api/estacionamientos/:id |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L8) | Prueba el criterio de aceptación de capacidad y estado |

**Qué hace.** El administrador cambia la capacidad y abre o cierra. `CapacidadValidador` (front) pide un entero de 1 a 2000; el back revisa la precondición (administrador) y el modelo aplica la regla: si la capacidad queda por debajo de los ocupados, hay 0 libres. Un cerrado no se sugiere ni se reporta.

---

## HU 6.1 · Registrar y actualizar el catálogo de edificios UCAB

**Responsable:** German · **Issue:** [#8](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/8) · **Etiqueta:** `@HU-6.1`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/edificios/[id]/route.js#L1) | Dirección web /api/edificios/:id para modificar y quitar |
| Ruta (API) | [route.js](../front/app/api/edificios/route.js#L1) | Dirección web /api/edificios para el catálogo |
| Front · pantalla | [page.js](../front/app/admin/edificios/page.js#L2) | Pantalla Administrar › Edificios |
| Front · vista | [CamposEdificio.js](../front/vistas/admin/CamposEdificio.js#L2) | Campos de nombre y ubicación que usan los formularios de edificio |
| Front · vista | [FilaEdificio.js](../front/vistas/admin/FilaEdificio.js#L3) | Fila de un edificio con los botones Guardar y Quitar |
| Front · vista | [NuevoEdificio.js](../front/vistas/admin/NuevoEdificio.js#L3) | Formulario para agregar un edificio nuevo |
| Front · vista | [PantallaEdificios.js](../front/vistas/admin/PantallaEdificios.js#L3) | Pantalla Administrar › Edificios |
| Front · vista | [SelectorEdificio.js](../front/vistas/comunes/SelectorEdificio.js#L2) | Lista de edificios que ve el usuario para elegir |
| Front · controlador | [EdificioControlador.js](../front/controladores/EdificioControlador.js#L1) | Control de Administrar › Edificios: valida y manda agregar, modificar o quitar |
| Front · validador | [EdificioValidador.js](../front/validadores/EdificioValidador.js#L1) | Revisa el nombre (con letras, 2 a 80) y que la ubicación esté dentro del campus |
| Front · servicio | [EdificioServicio.js](../front/servicios/EdificioServicio.js#L1) | Pide el catálogo y manda agregar, modificar o quitar (fetch) |
| Front · DTO | [EdificioDTO.js](../front/dto/EdificioDTO.js#L1) | Lo que manda el administrador: nombre y ubicación |
| Back · controlador | [EdificioControlador.js](../back/logica/controladores/EdificioControlador.js#L1) | Lista el catálogo (GET) y deja al administrador agregar, modificar y quitar |
| Back · servicio | [EdificioServicio.js](../back/logica/servicios/EdificioServicio.js#L1) | Agrega, modifica y quita edificios; el nombre no se repite |
| Back · DTO | [EdificioDTO.js](../back/logica/dto/EdificioDTO.js#L1) | Lo que manda el administrador y lo que ve el usuario |
| Back · modelo | [Edificio.js](../back/logica/modelos/Edificio.js#L1) | Un edificio del catálogo: nombre, ubicación e id que no se repite |
| Back · repositorio | [EdificioRepositorio.js](../back/datos/repositorios/EdificioRepositorio.js#L1) | Guarda el catálogo de edificios |
| Back · datos | [edificios.js](../back/datos/basedatos/datos_iniciales/edificios.js#L1) | Lista inicial de edificios de la UCAB |
| Pruebas (front) | [AdministracionControladores.test.js](../front/pruebas/controladores/AdministracionControladores.test.js#L3) | Prueba el control de Administrar › Edificios |
| Pruebas (front) | [EdificioValidador.test.js](../front/pruebas/validadores/EdificioValidador.test.js#L1) | Prueba la validación del nombre y la ubicación del edificio |
| Pruebas de unidad | [DatosIniciales.test.js](../back/pruebas/unidad/DatosIniciales.test.js#L2) | Prueba el catálogo inicial de edificios |
| Pruebas de unidad | [Edificio.test.js](../back/pruebas/unidad/Edificio.test.js#L1) | Prueba el id, el nombre normalizado y los cambios |
| Pruebas de unidad | [EdificioServicio.test.js](../back/pruebas/unidad/EdificioServicio.test.js#L1) | Prueba agregar, modificar y quitar; el nombre no se repite |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js#L8) | Prueba /api/edificios |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L9) | Prueba el criterio de aceptación del catálogo de edificios |

**Qué hace.** El administrador agrega, modifica y quita edificios. `EdificioValidador` (front) revisa el nombre y que la ubicación esté en el campus; `EdificioServicio` (back) no deja repetir el nombre. La misma lista la ve el usuario (chips del Inicio y Sugerir).

---

## HU 5.2 · Ver los colores en vivo

**Responsable:** German · **Sprint:** 2 · **Etiqueta:** `@HU-5.2`

| Capa | Archivo | Qué hace |
|---|---|---|
| Front · vista | [Formato.js](../front/vistas/comunes/Formato.js#L17) | Fecha ISO → solo la hora de Caracas («3:45 p. m.»). |
| Front · vista | [MaquetaCampus.js](../front/vistas/mapa/MaquetaCampus.js#L5) | El color cambia al momento, se resalta el que cambió y dice a qué hora se actualizó |
| Front · vista | [PanelPuestos.js](../front/vistas/mapa/PanelPuestos.js#L4) | «Actualizado hh:mm» y resalta el que cambió de color |
| Front · estilos | [globales.css](../front/estilos/globales.css#L447) | el que cambió de color (hay ↔ no hay ↔ cerrado) parpadea su borde dos veces. */ |
| Front · controlador | [EstacionamientoControlador.js](../front/controladores/EstacionamientoControlador.js#L3) | Escucha también los estacionamientos nuevos y eliminados para que el mapa siempre tenga el color de ahora |
| Back · servicio | [EstacionamientoServicio.js](../back/logica/servicios/EstacionamientoServicio.js#L4) | Cada cambio sale por el canal en vivo con su semáforo, para que el mapa cambie de color al instante |
| Pruebas (front) | [EstacionamientoSprint2.test.js](../front/pruebas/controladores/EstacionamientoSprint2.test.js#L1) | Prueba que los cambios del canal en vivo se apliquen a la lista y se detecte el cambio de color |
| Pruebas de aceptación | [criterios_sprint2_german.test.js](../back/pruebas/aceptacion/criterios_sprint2_german.test.js#L1) | Prueba los criterios de aceptación de los colores en vivo |

**Qué hace.** Cuando entra o sale un carro, o el administrador cambia o cierra un estacionamiento, el back manda el estacionamiento con su semáforo nuevo por el canal en vivo (`/api/eventos`). El mapa lo aplica sin recargar (`EstacionamientoControlador.aplicarCambio`), resalta el que cambió de color (`cambiosDeColor`) y muestra «Actualizado hh:mm». **Nota honesta:** el semáforo en vivo ya venía de las HU 4.2 y 4.3; la 5.2 agrega el resaltado, la hora y que los estacionamientos nuevos o eliminados también lleguen en vivo, y las pruebas de aceptación.

---

## HU 5.3 · Ver el detalle de cada estacionamiento

**Responsable:** German · **Sprint:** 2 · **Etiqueta:** `@HU-5.3`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/estacionamientos/[id]/route.js#L3) | GET /api/estacionamientos/:id |
| Front · vista | [TarjetaEstacionamiento.js](../front/vistas/mapa/TarjetaEstacionamiento.js#L4) | La tarjeta trae el detalle: puestos especiales, último movimiento, entradas y salidas de hoy e incidencias pendientes |
| Front · estilos | [globales.css](../front/estilos/globales.css#L824) | detalle debajo de las tres cifras */ |
| Front · controlador | [EstacionamientoControlador.js](../front/controladores/EstacionamientoControlador.js#L4) | Trae el detalle de uno |
| Front · servicio | [EstacionamientoServicio.js](../front/servicios/EstacionamientoServicio.js#L3) | Pide el detalle de uno (fetch GET /api/estacionamientos/:id) |
| Front · DTO | [EstacionamientoDTO.js](../front/dto/EstacionamientoDTO.js#L2) | El detalle trae además el último movimiento, las cuentas de hoy y las incidencias pendientes |
| Back · controlador | [EstacionamientoControlador.js](../back/logica/controladores/EstacionamientoControlador.js#L4) | Entrega el detalle de uno (GET /api/estacionamientos/:id) |
| Back · servicio | [EstacionamientoServicio.js](../back/logica/servicios/EstacionamientoServicio.js#L5) | Arma el detalle con el último movimiento, lo de hoy y las incidencias pendientes |
| Back · DTO | [EstacionamientoDTO.js](../back/logica/dto/EstacionamientoDTO.js#L4) | El detalle: último movimiento, entradas y salidas de hoy e incidencias pendientes |
| Pruebas (front) | [EstacionamientoSprint2.test.js](../front/pruebas/controladores/EstacionamientoSprint2.test.js#L2) | Prueba el control del detalle |
| Pruebas de unidad | [EstacionamientoSprint2.test.js](../back/pruebas/unidad/EstacionamientoSprint2.test.js#L1) | Prueba el detalle (último movimiento, hoy e incidencias) |
| Pruebas de aceptación | [criterios_sprint2_german.test.js](../back/pruebas/aceptacion/criterios_sprint2_german.test.js#L2) | Prueba los criterios de aceptación del detalle |

**Qué hace.** Al tocar un estacionamiento, la tarjeta pide `GET /api/estacionamientos/:id`. El back (`EstacionamientoServicio.detalle`) junta libres, ocupación, capacidad, puestos especiales, el último movimiento, las entradas y salidas de hoy (hora de Caracas) y cuántas incidencias siguen pendientes, sin datos de quién reportó.

---

## HU 5.5 · Crear y eliminar un estacionamiento

**Responsable:** German · **Sprint:** 2 · **Etiqueta:** `@HU-5.5`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/estacionamientos/[id]/route.js#L4) | DELETE /api/estacionamientos/:id |
| Ruta (API) | [route.js](../front/app/api/estacionamientos/route.js#L4) | POST /api/estacionamientos para crear uno |
| Front · vista | [FilaPuesto.js](../front/vistas/admin/FilaPuesto.js#L4) | Botón «Eliminar» (solo si está cerrado y vacío) |
| Front · vista | [MaquetaCampus.js](../front/vistas/mapa/MaquetaCampus.js#L6) | Un estacionamiento creado aparece (y uno eliminado desaparece) sin recargar |
| Front · vista | [NuevoEstacionamiento.js](../front/vistas/admin/NuevoEstacionamiento.js#L3) | Formulario para crear un estacionamiento nuevo |
| Front · vista | [PantallaPuestos.js](../front/vistas/admin/PantallaPuestos.js#L4) | Arriba, el formulario para crear uno; cada fila puede eliminarse |
| Front · vista | [ProyeccionMaqueta.js](../front/vistas/mapa/ProyeccionMaqueta.js#L1) | Ubica en la imagen de la maqueta un estacionamiento recién creado |
| Front · controlador | [EstacionamientoControlador.js](../front/controladores/EstacionamientoControlador.js#L5) | Control de Administrar › Puestos: valida y crea, y elimina |
| Front · validador | [NuevoEstacionamientoValidador.js](../front/validadores/NuevoEstacionamientoValidador.js#L1) | Revisa el nombre, la capacidad, los puestos especiales y que el contorno quede dentro del campus |
| Front · servicio | [EstacionamientoServicio.js](../front/servicios/EstacionamientoServicio.js#L4) | Crea (fetch POST) y elimina (fetch DELETE) un estacionamiento |
| Front · DTO | [NuevoEstacionamientoDTO.js](../front/dto/NuevoEstacionamientoDTO.js#L1) | Lo que manda el administrador para crear un estacionamiento |
| Back · controlador | [EstacionamientoControlador.js](../back/logica/controladores/EstacionamientoControlador.js#L5) | Crea (POST) y elimina (DELETE), solo administrador |
| Back · servicio | [EstacionamientoServicio.js](../back/logica/servicios/EstacionamientoServicio.js#L6) | Crea uno con nombre único y elimina solo uno cerrado y vacío |
| Back · DTO | [EstacionamientoDTO.js](../back/logica/dto/EstacionamientoDTO.js#L5) | Lo que manda el administrador para crear uno |
| Back · modelo | [Estacionamiento.js](../back/logica/modelos/Estacionamiento.js#L5) | Crea uno nuevo con id único y dice si se puede eliminar (cerrado y vacío) |
| Pruebas (front) | [EstacionamientoSprint2.test.js](../front/pruebas/controladores/EstacionamientoSprint2.test.js#L3) | Prueba el control de crear y eliminar |
| Pruebas (front) | [NuevoEstacionamientoValidador.test.js](../front/pruebas/validadores/NuevoEstacionamientoValidador.test.js#L1) | Prueba el validador del formulario «Crear un estacionamiento» |
| Pruebas de unidad | [EstacionamientoSprint2.test.js](../back/pruebas/unidad/EstacionamientoSprint2.test.js#L2) | Prueba crear con nombre único y eliminar solo cerrado y vacío |
| Pruebas de aceptación | [criterios_sprint2_german.test.js](../back/pruebas/aceptacion/criterios_sprint2_german.test.js#L3) | Prueba los criterios de aceptación de crear y eliminar |

**Qué hace.** En Administrar › Puestos, el administrador llena «Crear un estacionamiento». `NuevoEstacionamientoValidador` (front) revisa el formato; el back (`Estacionamiento.crear`) le da un id sin tildes que no se repite y no deja repetir el nombre (409). Solo se elimina uno cerrado y sin carros (`motivoParaNoEliminar`, 409). Ambos avisan por el canal en vivo (`ESTACIONAMIENTO_NUEVO` / `ESTACIONAMIENTO_ELIMINADO`) y el mapa lo ubica en la maqueta con `ProyeccionMaqueta` (transformación afín calculada con las esquinas de los que ya estaban).

---

## HU 6.2 · Ver cuánto se camina hasta el edificio

**Responsable:** German · **Sprint:** 2 · **Etiqueta:** `@HU-6.2`

| Capa | Archivo | Qué hace |
|---|---|---|
| Front · vista | [BuscadorSugerencia.js](../front/vistas/sugerencia/BuscadorSugerencia.js#L4) | Dice cuántos minutos y metros se camina desde el sugerido |
| Front · vista | [Formato.js](../front/vistas/comunes/Formato.js#L22) | { metros, minutos } → «≈ 4 min caminando (290 m)». |
| Front · vista | [Inicio.js](../front/vistas/inicio/Inicio.js#L3) | En la tarjeta de la sugerencia, los minutos caminando |
| Back · servicio | [SugerenciaServicio.js](../back/logica/servicios/SugerenciaServicio.js#L5) | Cada candidato lleva los metros y minutos caminando |
| Back · DTO | [SugerenciaDTO.js](../back/logica/dto/SugerenciaDTO.js#L2) | Cada estacionamiento lleva «caminando»: { metros, minutos } |
| Back · modelo | [Caminata.js](../back/logica/modelos/Caminata.js#L1) | Convierte la distancia en línea recta en metros y minutos caminando |
| Pruebas (front) | [EstacionamientoSprint2.test.js](../front/pruebas/controladores/EstacionamientoSprint2.test.js#L4) | Prueba el texto de la caminata |
| Pruebas de unidad | [Caminata.test.js](../back/pruebas/unidad/Caminata.test.js#L1) | Prueba los metros y minutos caminando |
| Pruebas de aceptación | [criterios_sprint2_german.test.js](../back/pruebas/aceptacion/criterios_sprint2_german.test.js#L4) | Prueba los criterios de aceptación de la distancia caminando |

**Qué hace.** La sugerencia trae `caminando: { metros, minutos }`. `Caminata` toma la línea recta, le suma 30 % por los rodeos (`FACTOR_DE_RODEO = 1.3`), redondea a 10 m y cuenta 75 m por minuto (paso normal). El Inicio y Sugerir lo muestran como «≈ N min caminando (M m)».

---

## HU 6.3 · Filtrar por puestos para motos o movilidad reducida

**Responsable:** German · **Sprint:** 2 · **Etiqueta:** `@HU-6.3`

| Capa | Archivo | Qué hace |
|---|---|---|
| Front · vista | [BuscadorSugerencia.js](../front/vistas/sugerencia/BuscadorSugerencia.js#L5) | «¿Qué puesto necesitas?»: cualquiera, moto o movilidad reducida |
| Front · vista | [FilaPuesto.js](../front/vistas/admin/FilaPuesto.js#L5) | Puestos para motos y movilidad reducida |
| Front · vista | [MaquetaCampus.js](../front/vistas/mapa/MaquetaCampus.js#L7) | Filtro «Motos» / «Movilidad reducida» |
| Front · vista | [PanelPuestos.js](../front/vistas/mapa/PanelPuestos.js#L5) | Muestra cuántos puestos para motos y movilidad reducida tiene cada uno |
| Front · estilos | [globales.css](../front/estilos/globales.css#L848) | chips sobre el mapa */ |
| Front · controlador | [EstacionamientoControlador.js](../front/controladores/EstacionamientoControlador.js#L6) | Filtra la lista y el mapa por tipo de puesto |
| Front · controlador | [SugerenciaControlador.js](../front/controladores/SugerenciaControlador.js#L2) | Pide la sugerencia solo con puestos para motos o movilidad reducida |
| Front · validador | [CapacidadValidador.js](../front/validadores/CapacidadValidador.js#L2) | Revisa que los puestos para motos y movilidad reducida sean enteros entre 0 y la capacidad |
| Front · servicio | [SugerenciaServicio.js](../front/servicios/SugerenciaServicio.js#L2) | Manda «necesito=motos|movilidad» si el usuario lo pidió |
| Front · DTO | [CambioDeEstacionamientoDTO.js](../front/dto/CambioDeEstacionamientoDTO.js#L2) | También manda cuántos puestos son para motos y para movilidad reducida |
| Front · DTO | [EstacionamientoDTO.js](../front/dto/EstacionamientoDTO.js#L3) | Cada estacionamiento dice cuántos puestos tiene para motos y para movilidad reducida |
| Back · controlador | [EstacionamientoControlador.js](../back/logica/controladores/EstacionamientoControlador.js#L6) | El PATCH acepta también motos y movilidadReducida |
| Back · controlador | [SugerenciaControlador.js](../back/logica/controladores/SugerenciaControlador.js#L5) | Lee «necesito» de la dirección |
| Back · servicio | [EstacionamientoServicio.js](../back/logica/servicios/EstacionamientoServicio.js#L7) | Guarda los puestos para motos y para movilidad reducida |
| Back · servicio | [SugerenciaServicio.js](../back/logica/servicios/SugerenciaServicio.js#L6) | Con «necesito», solo los que tienen esos puestos |
| Back · DTO | [EstacionamientoDTO.js](../back/logica/dto/EstacionamientoDTO.js#L6) | Cuántos puestos para motos y para movilidad reducida tiene |
| Back · modelo | [Estacionamiento.js](../back/logica/modelos/Estacionamiento.js#L6) | Guarda cuántos puestos especiales tiene y si sirve para una necesidad |
| Pruebas (front) | [EstacionamientoSprint2.test.js](../front/pruebas/controladores/EstacionamientoSprint2.test.js#L5) | Prueba el filtro y la sugerencia con necesidad |
| Pruebas (front) | [NuevoEstacionamientoValidador.test.js](../front/pruebas/validadores/NuevoEstacionamientoValidador.test.js#L2) | Prueba los puestos especiales en CapacidadValidador |
| Pruebas de unidad | [EstacionamientoSprint2.test.js](../back/pruebas/unidad/EstacionamientoSprint2.test.js#L3) | Prueba los puestos especiales y el filtro |
| Pruebas de aceptación | [criterios_sprint2_german.test.js](../back/pruebas/aceptacion/criterios_sprint2_german.test.js#L5) | Prueba los criterios de aceptación del filtro |

**Qué hace.** Cada estacionamiento tiene `motos` y `movilidadReducida` (el administrador los cambia en su fila; enteros de 0 a la capacidad). Sugerir acepta `?necesito=motos|movilidad` y solo sugiere los que tienen ese puesto (409 si ninguno; 400 si la necesidad no existe). El mapa tiene los chips «Motos» y «Movilidad reducida» para filtrar.

---

## HU 7.2 · Sugerir el estacionamiento libre más cercano

**Responsable:** Manuel · **Issue:** [#9](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/9) · **Etiqueta:** `@HU-7.2`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/sugerencia/route.js#L1) | Dirección web GET /api/sugerencia |
| Front · pantalla | [page.js](../front/app/page.js#L3) | Pantalla Inicio con el atajo «Más cerca» |
| Front · pantalla | [page.js](../front/app/sugerencia/page.js#L2) | Pantalla Sugerir |
| Front · vista | [SelectorEdificio.js](../front/vistas/comunes/SelectorEdificio.js#L3) | Lista de edificios para pedir la sugerencia |
| Front · vista | [Inicio.js](../front/vistas/inicio/Inicio.js#L4) | Botones de edificios y «Más cerca» en Inicio |
| Front · vista | [BuscadorSugerencia.js](../front/vistas/sugerencia/BuscadorSugerencia.js#L3) | Elige el edificio y muestra el estacionamiento sugerido |
| Front · controlador | [SugerenciaControlador.js](../front/controladores/SugerenciaControlador.js#L1) | Control de la sugerencia: pide el más cercano y recuerda el último edificio elegido |
| Front · servicio | [SugerenciaServicio.js](../front/servicios/SugerenciaServicio.js#L1) | Pide la sugerencia para un edificio (fetch GET /api/sugerencia) |
| Back · controlador | [SugerenciaControlador.js](../back/logica/controladores/SugerenciaControlador.js#L1) | Recibe el edificio y responde el estacionamiento sugerido |
| Back · servicio | [SugerenciaServicio.js](../back/logica/servicios/SugerenciaServicio.js#L1) | Elige el estacionamiento abierto con puestos libres más cercano al edificio |
| Back · DTO | [SugerenciaDTO.js](../back/logica/dto/SugerenciaDTO.js#L1) | El edificio, el sugerido y hasta dos alternativas, con su distancia |
| Pruebas de unidad | [SugerenciaServicio.test.js](../back/pruebas/unidad/SugerenciaServicio.test.js#L1) | Prueba que sugiera el abierto con libres más cercano |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js#L9) | Prueba GET /api/sugerencia |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L10) | Prueba el criterio de aceptación de la sugerencia |

**Qué hace.** `SugerenciaServicio` elige, entre los abiertos con libres, el más cercano al edificio elegido (Haversine) y hasta dos alternativas.

---

## HU 7.1 · Tomar en cuenta el horario de clases

**Responsable:** Manuel · **Issue:** [#24](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/24) · **Etiqueta:** `@HU-7.1`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/sugerencia/horario/route.js#L1) | Expone `GET /api/sugerencia/horario` para el usuario autenticado |
| Front · vista | [RecomendacionHorario.js](../front/vistas/inicio/RecomendacionHorario.js#L2) | Tarjeta en Inicio con el estacionamiento sugerido para la próxima clase |
| Front · controlador | [SugerenciaControlador.js](../front/controladores/SugerenciaControlador.js) | Solicita `sugerirPorHorario()` |
| Front · servicio | [SugerenciaServicio.js](../front/servicios/SugerenciaServicio.js) | `fetch GET /api/sugerencia/horario` |
| Back · controlador | [SugerenciaControlador.js](../back/logica/controladores/SugerenciaControlador.js) | Valida sesión (401) y atiende `sugerirPorHorario` |
| Back · servicio | [SugerenciaServicio.js](../back/logica/servicios/SugerenciaServicio.js) | Selecciona clase en curso o próxima del día y recomienda estacionamiento |
| Pruebas de unidad | [SugerenciaServicio.test.js](../back/pruebas/unidad/SugerenciaServicio.test.js) | Prueba selección de clase en Caracas y ventana de anticipación |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js) | Prueba `GET /api/sugerencia/horario` |

**Qué hace.** Revisa los NRC del usuario (`NrcRepositorio`), ubica su próxima clase del día con edificio asignado y recomienda el estacionamiento abierto más cercano.

---

## HU 7.3 · Priorizar puestos docentes (profesor)

**Responsable:** Manuel · **Issue:** [#25](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/25) · **Etiqueta:** `@HU-7.3`

| Capa | Archivo | Qué hace |
|---|---|---|
| Front · vista | [Inicio.js](../front/vistas/inicio/Inicio.js) y [BuscadorSugerencia.js](../front/vistas/sugerencia/BuscadorSugerencia.js) | Etiqueta «Estacionamiento exclusivo para docentes» y aviso de respaldo general |
| Back · servicio | [SugerenciaServicio.js](../back/logica/servicios/SugerenciaServicio.js) | Prioriza `soloProfesores` solo cuando el usuario tiene rol `profesor` |
| Back · DTO | [SugerenciaDTO.js](../back/logica/dto/SugerenciaDTO.js#L2) | Incluye `soloProfesores` y `fallbackDocente` |

**Qué hace.** Si el usuario es profesor, prioriza los estacionamientos exclusivos para docentes; si no tienen cupo, recomienda uno general marcando `fallbackDocente`. Estacionamientos exclusivos nunca se sugieren a estudiantes.

---

## HU 8.1 · Activar las notificaciones

**Responsable:** Manuel · **Issue:** [#10](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/10) · **Etiqueta:** `@HU-8.1`

| Capa | Archivo | Qué hace |
|---|---|---|
| Front · pantalla | [page.js](../front/app/page.js#L4) | Pantalla Inicio, donde aparece la invitación a activar notificaciones |
| Front · vista | [Notificaciones.js](../front/vistas/notificaciones/Notificaciones.js#L5) | Invitación al entrar y el interruptor de Perfil |
| Front · vista | [PantallaPerfil.js](../front/vistas/perfil/PantallaPerfil.js#L4) | Interruptor de notificaciones en Perfil |
| Front · controlador | [NotificacionControlador.js](../front/controladores/NotificacionControlador.js#L1) | Control: pide el permiso, recuerda la decisión y manda la notificación de prueba |
| Front · modelo | [Notificacion.js](../front/modelos/Notificacion.js#L2) | La notificación de prueba que se muestra |
| Pruebas (front) | [NotificacionControlador.test.js](../front/pruebas/controladores/NotificacionControlador.test.js#L1) | Prueba el permiso y la notificación de prueba |
| Otro | [sw.js](../front/public/sw.js#L1) | Service worker: muestra la notificación de prueba |

**Qué hace.** `NotificacionControlador` pide el permiso del navegador, recuerda la respuesta y manda la notificación de prueba (`Notificacion`).

---

## HU 8.2 · Recibir el aviso al pasar por la garita

**Responsable:** Manuel · **Issue:** [#26](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/26) · **Etiqueta:** `@HU-8.2`

| Capa | Archivo | Qué hace |
|---|---|---|
| Front · pantalla | [page.js](../front/app/page.js) | Monta `MonitorUbicacionGarita` en Inicio |
| Front · vista | [MonitorUbicacionGarita.js](../front/componentes/MonitorUbicacionGarita.js#L2) | Inicia monitoreo GPS continuo y muestra alertas |
| Front · modelo | [Garita.js](../front/notificaciones/Garita.js#L1) | Define geocerca de la garita de entrada UCAB (50 m) |
| Front · servicio | [MonitorGarita.js](../front/notificaciones/MonitorGarita.js#L1) | Evalúa distancia con cooldown de 30 min y dispara la notificación |
| Pruebas (front) | [monitor-garita.test.js](../front/pruebas/monitor-garita.test.js) | Prueba detección al entrar a la geocerca y cooldown |

**Qué hace.** Cuando el usuario está llegando al campus (radio de 50 m de la garita UCAB) y tiene notificaciones activas, dispara automáticamente el aviso con el estacionamiento recomendado.

---

## HU 8.3 · Abrir el mapa con el estacionamiento sugerido

**Responsable:** Manuel · **Issue:** [#27](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/27) · **Etiqueta:** `@HU-8.3`

| Capa | Archivo | Qué hace |
|---|---|---|
| Service Worker | [sw.js](../front/public/sw.js) | Abre `/mapa?estacionamiento=<id>` al tocar la notificación |
| Front · controlador | [NotificacionControlador.js](../front/controladores/NotificacionControlador.js) | Pasa la URL de destino al service worker |
| Front · vista | [MonitorUbicacionGarita.js](../front/componentes/MonitorUbicacionGarita.js#L3) y [MonitorGarita.js](../front/notificaciones/MonitorGarita.js#L2) | Envía al destino `/mapa?estacionamiento=...` |
| Pruebas (front) | [service-worker.test.js](../front/pruebas/service-worker.test.js) | Prueba evento `notificationclick` hacia el mapa |

**Qué hace.** Al tocar la notificación enviada en la garita, la app/PWA enfoca o abre `/mapa` con ese estacionamiento preseleccionado.

---

## HU 9.1 · Crear una incidencia

**Responsable:** Sebastian · **Issue:** [#11](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/11) · **Etiqueta:** `@HU-9.1`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/incidencias/route.js#L1) | Dirección web /api/incidencias para los reportes |
| Front · pantalla | [page.js](../front/app/reportar/page.js#L2) | Pantalla «Reportar» |
| Front · vista | [TarjetaEstacionamiento.js](../front/vistas/mapa/TarjetaEstacionamiento.js#L3) | Tarjeta del estacionamiento con el botón «Reportar un problema aquí» |
| Front · vista | [AspectoIncidencia.js](../front/vistas/reportar/AspectoIncidencia.js#L1) | Color e ícono de cada tipo de problema en Reportar |
| Front · vista | [FormularioIncidencia.js](../front/vistas/reportar/FormularioIncidencia.js#L3) | Formulario: elegir el estacionamiento y el tipo de problema |
| Front · vista | [MensajeEstacionamientoCerrado.js](../front/vistas/reportar/MensajeEstacionamientoCerrado.js#L1) | Mensaje «estacionamiento cerrado»: el administrador lo cerró mientras se llenaba el formulario |
| Front · vista | [MensajeIncidenciaCreada.js](../front/vistas/reportar/MensajeIncidenciaCreada.js#L1) | Mensaje «incidencia creada»: el tipo, el estacionamiento, la hora y la línea Enviado › Pendiente › Atendido |
| Front · controlador | [IncidenciaControlador.js](../front/controladores/IncidenciaControlador.js#L1) | Control del formulario Reportar: valida, manda el reporte y decide qué mensaje mostrar |
| Front · validador | [IncidenciaValidador.js](../front/validadores/IncidenciaValidador.js#L1) | Revisa que se elija un estacionamiento de la lista y un tipo de problema; dice todo lo que falta |
| Front · servicio | [IncidenciaServicio.js](../front/servicios/IncidenciaServicio.js#L1) | Manda el reporte al back con fetch POST /api/incidencias |
| Front · DTO | [IncidenciaDTO.js](../front/dto/IncidenciaDTO.js#L1) | Lo que manda el formulario de Reportar: estacionamiento y tipo de problema |
| Back · controlador | [IncidenciaControlador.js](../back/logica/controladores/IncidenciaControlador.js#L1) | Recibe el reporte, revisa que haya sesión y devuelve la incidencia creada |
| Back · servicio | [IncidenciaServicio.js](../back/logica/servicios/IncidenciaServicio.js#L1) | Registra la incidencia como «pendiente» si el estacionamiento existe y está abierto |
| Back · DTO | [IncidenciaDTO.js](../back/logica/dto/IncidenciaDTO.js#L1) | Lo que llega del formulario y lo que se devuelve, sin el correo de quien reporta |
| Back · modelo | [Incidencia.js](../back/logica/modelos/Incidencia.js#L1) | La incidencia nace «pendiente», con fecha y hora, solo en estacionamientos abiertos |
| Back · repositorio | [EstacionamientoRepositorio.js](../back/datos/repositorios/EstacionamientoRepositorio.js#L12) | solo los abiertos aparecen en el formulario |
| Back · repositorio | [IncidenciaRepositorio.js](../back/datos/repositorios/IncidenciaRepositorio.js#L1) | Guarda las incidencias reportadas |
| Pruebas (front) | [IncidenciaControlador.test.js](../front/pruebas/controladores/IncidenciaControlador.test.js#L1) | Prueba el control de Reportar: valida, manda por fetch y elige el mensaje |
| Pruebas (front) | [IncidenciaValidador.test.js](../front/pruebas/validadores/IncidenciaValidador.test.js#L1) | Prueba que el formulario diga todo lo que falta elegir (CA2) |
| Pruebas de unidad | [Incidencia.test.js](../back/pruebas/unidad/Incidencia.test.js#L1) | Prueba las reglas de negocio de la incidencia |
| Pruebas de unidad | [IncidenciaServicio.test.js](../back/pruebas/unidad/IncidenciaServicio.test.js#L1) | Prueba que la incidencia se guarde pendiente y solo en estacionamientos abiertos |
| Pruebas de integración | [api.test.js](../back/pruebas/integracion/api.test.js#L10) | Prueba GET y POST /api/incidencias |
| Pruebas de aceptación | [criterios_sprint1.test.js](../back/pruebas/aceptacion/criterios_sprint1.test.js#L11) | Prueba el criterio de aceptación de Crear una incidencia |

**Qué hace.** `IncidenciaControlador` (front) valida con `IncidenciaValidador` (dice todo lo que falta, CA2), manda el `IncidenciaDTO` por fetch y muestra el mensaje que toca. En el back, `ControlDeAcceso` exige la sesión (precondición) e `IncidenciaServicio` + el modelo `Incidencia` aplican las reglas: solo en abiertos, tres tipos, nace «pendiente» con fecha y hora.

---

## Piezas que usan todas las HU (sin etiqueta de una HU)

| Capa | Archivo | Qué hace |
|---|---|---|
| Back | [Fabrica.js](../back/Fabrica.js) | Crea una sola vez cada pieza y las conecta: repositorios → tácticas → servicios → controladores |
| Back · controlador | [Controlador.js](../back/logica/controladores/Controlador.js) | Clase base: leer el cuerpo, responder y convertir un `ErrorDeNegocio` en su código HTTP |
| Back · controlador | [EventoControlador.js](../back/logica/controladores/EventoControlador.js) | Canal en vivo `GET /api/eventos` (HU 4.3) |
| Back · controlador | [PruebasControlador.js](../back/logica/controladores/PruebasControlador.js) | `POST /api/pruebas/reiniciar` (solo desarrollo) |
| Back · servicio | [EventosEnVivoServicio.js](../back/logica/servicios/EventosEnVivoServicio.js) | Avisa a quien esté mirando cada cambio (HU 4.3) |
| Back · servicio | [PruebasServicio.js](../back/logica/servicios/PruebasServicio.js) | Vuelve a los datos de ejemplo |
| Back · repositorio | [Repositorio.js](../back/datos/repositorios/Repositorio.js) | Clase base de acceso a datos |
| Back · modelo | [ErrorDeNegocio.js](../back/logica/modelos/ErrorDeNegocio.js) | Error que lanza una regla de negocio, con su motivo |
| Back · datos | [AlmacenEnMemoria.js](../back/datos/basedatos/AlmacenEnMemoria.js) | Los datos mientras no hay base de datos |
| Front · controlador | [Controlador.js](../front/controladores/Controlador.js) | Clase base: `+valida()` `+muestra()` `+redirige()` |
| Front · validador | [Validador.js](../front/validadores/Validador.js) | Clase base de las validaciones |
| Front · servicio | [ClienteHttp.js](../front/servicios/ClienteHttp.js) | Clase base de los servicios: `fetch` a la API |
| Front · servicio | [EventosEnVivoServicio.js](../front/servicios/EventosEnVivoServicio.js) | Escucha el canal en vivo |
| Front · vista | [MensajeDatosNoValidos.js](../front/vistas/comunes/MensajeDatosNoValidos.js), [MensajeHecho.js](../front/vistas/comunes/MensajeHecho.js) | Mensajes comunes de los formularios |
| Front · vista | [MenuPrincipal.js](../front/vistas/comunes/MenuPrincipal.js), [Pestanas.js](../front/vistas/comunes/Pestanas.js), [MenuAdmin.js](../front/vistas/comunes/MenuAdmin.js), [Iconos.js](../front/vistas/comunes/Iconos.js), [Formato.js](../front/vistas/comunes/Formato.js), [ActualizacionPWA.js](../front/vistas/comunes/ActualizacionPWA.js) | Encabezado, pestañas, íconos, formato de cifras y aviso de versión nueva (D-008) |

---

## Preguntas típicas de la profesora

**¿Reglas y datos son clases?**
Sí. Todo lo que decide o guarda algo es una clase con el nombre de su capa: el modelo
[Estacionamiento](../back/logica/modelos/Estacionamiento.js) tiene sus atributos privados (`#capacidad`, `#ocupados`) y sus
reglas como métodos (`registrarEntrada()`, `libres()`, `semaforo()`); los datos los toca solo su
[EstacionamientoRepositorio](../back/datos/repositorios/EstacionamientoRepositorio.js), que hereda de [Repositorio](../back/datos/repositorios/Repositorio.js).
Los componentes de React son la vista; la lógica del front está en controladores, validadores, servicios y modelos.

## HU 9.2 · Actualizar el estado de una incidencia

**Responsable:** Sebastian · **Sprint:** 2 · **Etiqueta:** `@HU-9.2`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/incidencias/[id]/route.js) | PATCH /api/incidencias/:id |
| Front · vista | [PantallaIncidencias.js](../front/vistas/admin/PantallaIncidencias.js) | Pantalla Administrar › Incidencias |
| Front · vista | [FilaIncidencia.js](../front/vistas/admin/FilaIncidencia.js) | Selector de estado (Pendiente / En proceso / Atendida) y botón «Guardar» |
| Front · vista | [MenuAdmin.js](../front/vistas/comunes/MenuAdmin.js) | Chip «Incidencias» en el menú de administración |
| Front · controlador | [IncidenciaControlador.js](../front/controladores/IncidenciaControlador.js) | Valida el estado en front y llama al servicio |
| Front · validador | [EstadoIncidenciaValidador.js](../front/validadores/EstadoIncidenciaValidador.js) | Verifica que el estado esté dentro del ciclo permitido |
| Front · servicio | [IncidenciaServicio.js](../front/servicios/IncidenciaServicio.js) | Envía `fetch PATCH /api/incidencias/:id` |
| Back · controlador | [IncidenciaControlador.js](../back/logica/controladores/IncidenciaControlador.js) | Exige sesión (401) y rol administrador/vigilancia (403) |
| Back · servicio | [IncidenciaServicio.js](../back/logica/servicios/IncidenciaServicio.js) | Cambia el estado, persiste y emite `INCIDENCIA_ACTUALIZADA` |
| Back · modelo | [Incidencia.js](../back/logica/modelos/Incidencia.js) | `ESTADOS`, `nombreDelEstado()` y `cambiarEstado()` con `actualizadaEn` |
| Back · DTO | [IncidenciaDTO.js](../back/logica/dto/IncidenciaDTO.js) | `cambioDeEstado()`, `nombreEstado` y `actualizadaEn` (sin `reportadaPor`) |
| Pruebas | [IncidenciaSprint2.test.js](../back/pruebas/unidad/IncidenciaSprint2.test.js) · [incidencias.test.js](../back/pruebas/integracion/incidencias.test.js) · [criterios_sprint2_sebastian.test.js](../back/pruebas/aceptacion/criterios_sprint2_sebastian.test.js) | Pruebas de unidad, integración y aceptación |

**Qué hace.** Desde Administrar › Incidencias (`/admin/incidencias`), vigilancia/administración cambia el estado de una incidencia entre «Pendiente», «En proceso» y «Atendida». Se registra `actualizadaEn`, se emite el evento en vivo y nunca se expone el correo de quien la reportó.

---

## HU 9.3 · Consultar el listado y el estado de las incidencias

**Responsable:** Sebastian · **Sprint:** 2 · **Etiqueta:** `@HU-9.3`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/incidencias/route.js) | GET /api/incidencias (con filtros `?estado=...&estacionamientoId=...`) |
| Front · vista | [PantallaReportar.js](../front/vistas/reportar/PantallaReportar.js) · [ListaIncidencias.js](../front/vistas/reportar/ListaIncidencias.js) | Listado en `/reportar` con chips de filtro por estado y refresco al reportar |
| Front · vista | [PantallaIncidencias.js](../front/vistas/admin/PantallaIncidencias.js) | Listado con filtros en `/admin/incidencias` |
| Front · controlador | [IncidenciaControlador.js](../front/controladores/IncidenciaControlador.js) | `listar(filtros)` |
| Front · servicio | [IncidenciaServicio.js](../front/servicios/IncidenciaServicio.js) | `fetch GET /api/incidencias` con query params opcionales |
| Back · controlador | [IncidenciaControlador.js](../back/logica/controladores/IncidenciaControlador.js) | Exige sesión (401), lee filtros y devuelve `{ incidencias, tipos, estados }` |
| Back · servicio | [IncidenciaServicio.js](../back/logica/servicios/IncidenciaServicio.js) | Ordena de más reciente a más antigua y aplica filtros opcionales |

**Qué hace.** Cualquier usuario con sesión iniciada puede ver las incidencias reportadas con su estado actual y filtrarlas por estado en `/reportar` (y administración en `/admin/incidencias`), sin mostrar nunca quién las reportó.

---

## HU 9.4 · Eliminar una incidencia

**Responsable:** Sebastian · **Sprint:** 2 · **Etiqueta:** `@HU-9.4`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/incidencias/[id]/route.js) | DELETE /api/incidencias/:id |
| Front · vista | [FilaIncidencia.js](../front/vistas/admin/FilaIncidencia.js) | Botón «Eliminar» con confirmación en dos pasos |
| Front · controlador | [IncidenciaControlador.js](../front/controladores/IncidenciaControlador.js) | `eliminar(id)` |
| Front · servicio | [IncidenciaServicio.js](../front/servicios/IncidenciaServicio.js) | `fetch DELETE /api/incidencias/:id` |
| Back · controlador | [IncidenciaControlador.js](../back/logica/controladores/IncidenciaControlador.js) | Exige sesión (401) y rol administrador/vigilancia (403) |
| Back · servicio | [IncidenciaServicio.js](../back/logica/servicios/IncidenciaServicio.js) | Elimina del repositorio y emite `INCIDENCIA_ELIMINADA` |

**Qué hace.** Solo vigilancia/administración puede eliminar una incidencia desde `/admin/incidencias` (previa confirmación en la interfaz). Si el ID no existe responde 404; al eliminarla desaparece del listado y se avisa por el canal en vivo.

---

## HU 10.2 · Ver gráficos de ocupación por hora y día

**Responsable:** Sebastian · **Issue:** [#30](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/30) · **Etiqueta:** `@HU-10.2`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/reportes/afluencia/route.js#L1) | Expone `GET /api/reportes/afluencia` con filtros por estacionamiento y día |
| Front · pantalla | [page.js](../front/app/admin/reportes/page.js#L2) | Pantalla `/admin/reportes` (solo administrador) |
| Front · vista | [PantallaReportes.js](../front/vistas/admin/PantallaReportes.js#L3) | Filtros, métricas resumen y gráficos SVG por hora y por día |
| Front · vista | [MenuAdmin.js](../front/vistas/comunes/MenuAdmin.js#L5) | Enlace «Reportes» en la barra de Administración |
| Front · controlador | [ReporteControlador.js](../front/controladores/ReporteControlador.js#L1) | Carga métricas y construye enlaces de exportación |
| Front · servicio | [ReporteServicio.js](../front/servicios/ReporteServicio.js#L1) | Consulta `/api/reportes/afluencia` |
| Back · controlador | [ReporteControlador.js](../back/logica/controladores/ReporteControlador.js#L1) | Verifica sesión/rol administrador (`401`/`403`) y responde métricas |
| Back · servicio | [ReporteAfluenciaServicio.js](../back/logica/servicios/ReporteAfluenciaServicio.js#L1) | Agrega entradas, salidas y ocupación estimada por hora (07:00–20:00) y día |
| Back · DTO | [ReporteAfluenciaDTO.js](../back/logica/dto/ReporteAfluenciaDTO.js#L1) | Estructura de resumen, series por hora, por día y por estacionamiento |
| Pruebas (front) | [ReporteControlador.test.js](../front/pruebas/controladores/ReporteControlador.test.js#L1) | Prueba consulta y errores de formato |
| Pruebas de unidad | [ReporteAfluenciaServicio.test.js](../back/pruebas/unidad/ReporteAfluenciaServicio.test.js#L1) | Prueba agregación horaria/diaria y filtros válidos/inválidos |
| Pruebas de integración | [reportes.test.js](../back/pruebas/integracion/reportes.test.js#L1) | Prueba `401`, `403` y `200` en `/api/reportes/afluencia` |

**Qué hace.** En `/admin/reportes`, el administrador filtra por estacionamiento y día y visualiza gráficos de barras SVG por hora (07:00–20:00) y por día (Lunes–Sábado) junto con la hora pico y el detalle por estacionamiento.

---

## HU 10.3 · Descargar reportes en PDF o CSV

**Responsable:** Sebastian · **Issue:** [#31](https://github.com/sebastianmoreno1793/Proyecto-Estacionamientos-UCAB/issues/31) · **Etiqueta:** `@HU-10.3`

| Capa | Archivo | Qué hace |
|---|---|---|
| Ruta (API) | [route.js](../front/app/api/reportes/afluencia/exportar/route.js#L1) | Expone `GET /api/reportes/afluencia/exportar?formato=csv|pdf` |
| Front · vista | [PantallaReportes.js](../front/vistas/admin/PantallaReportes.js#L4) | Botones «Descargar CSV» y «Descargar PDF» con filtros aplicados |
| Back · controlador | [ReporteControlador.js](../back/logica/controladores/ReporteControlador.js#L2) | Valida administrador y devuelve archivo con `Content-Disposition: attachment` |
| Back · servicio | [ReporteAfluenciaServicio.js](../back/logica/servicios/ReporteAfluenciaServicio.js#L2) | Genera CSV UTF-8 BOM y PDF 1.4 binario nativo sin dependencias |
| Pruebas de unidad | [ReporteAfluenciaServicio.test.js](../back/pruebas/unidad/ReporteAfluenciaServicio.test.js#L2) | Valida contenido CSV y firma binaria `%PDF-1.4` / `%%EOF` |
| Pruebas de integración | [reportes.test.js](../back/pruebas/integracion/reportes.test.js#L2) | Prueba descarga `csv`, `pdf` y error `400` en formato inválido |

**Qué hace.** Genera y descarga el reporte de afluencia filtrado en formato **CSV** (compatible con Excel, UTF-8 BOM) o **PDF 1.4** directamente desde el servidor sin librerías externas de pago (D-005).

---

**¿Cómo llega la data del front al back?** (HU 9.1)
Siempre por `fetch`: [FormularioIncidencia](../front/vistas/reportar/FormularioIncidencia.js) →
[IncidenciaControlador (front)](../front/controladores/IncidenciaControlador.js) `reportar()` →
[IncidenciaValidador](../front/validadores/IncidenciaValidador.js) → [IncidenciaServicio (front)](../front/servicios/IncidenciaServicio.js)
`POST /api/incidencias` → [route.js](../front/app/api/incidencias/route.js) →
[IncidenciaControlador (back)](../back/logica/controladores/IncidenciaControlador.js) `crear()` →
[ControlDeAcceso](../back/logica/tacticas/ControlDeAcceso.js) (precondición) → [IncidenciaServicio (back)](../back/logica/servicios/IncidenciaServicio.js)
`reportar()` → [Incidencia](../back/logica/modelos/Incidencia.js) `crear()` → [IncidenciaRepositorio](../back/datos/repositorios/IncidenciaRepositorio.js)
→ ← [IncidenciaDTO](../back/logica/dto/IncidenciaDTO.js) (201) → el front muestra [MensajeIncidenciaCreada](../front/vistas/reportar/MensajeIncidenciaCreada.js).

**¿Y si alguien se salta el front (Postman) y manda datos mal escritos?**
El back no repite las validaciones de formato (decisión del equipo). Lo que protege al sistema sigue
en el back: la **precondición** (sesión y rol, [ControlDeAcceso](../back/logica/tacticas/ControlDeAcceso.js)), la
clave de los sensores ([AutenticadorDeSensores](../back/logica/tacticas/AutenticadorDeSensores.js)) y las **reglas de
negocio** de modelos y servicios (lleno/vacío, solo abiertos, «pendiente», placa y nombre únicos,
rol según el dominio).

**¿Qué pasa si un sensor falla y manda avisos imposibles?** (táctica de disponibilidad)
[FiltroDeAvisos](../back/logica/tacticas/FiltroDeAvisos.js) los ignora sin detener el sistema y los registra como
[AvisoRechazado](../back/logica/modelos/AvisoRechazado.js); con 3 seguidos marca el sensor «con falla». Si un sensor
deja de avisar, [MonitorDeSensores](../back/logica/tacticas/MonitorDeSensores.js) lo marca «sin avisar» pasado el
tiempo límite (30 min). Los dos se ven en Administrar › Garita.

**¿Qué pasa con un aviso de un estacionamiento cerrado?**
Se acepta y se cuenta: los carros siguen entrando y saliendo aunque esté cerrado; solo deja de
mostrarse con libres y de sugerirse ([Estacionamiento.motivoDeRechazo](../back/logica/modelos/Estacionamiento.js)).

**¿Cómo entra el simulador a la app?**
Por la misma API que usaría un sensor real ([ClienteAppBase.aviso](../../RadarEstacionamientos_simulador/conexion_app/ClienteAppBase.js)
→ `POST /api/avisos` con `x-clave-sensor`). La app no tiene código del simulador (D-002, D-006).

**¿Dónde se guardan los datos?**
En memoria ([AlmacenEnMemoria](../back/datos/basedatos/AlmacenEnMemoria.js)) mientras el equipo elige la base de
datos; solo lo usan los repositorios, así que al llegar la base de datos se cambia esa capa y nada más.

**¿Dónde se prueba el criterio N de la HU X?**
En [`criterios_sprint1.test.js`](../back/pruebas/aceptacion/criterios_sprint1.test.js) hay un `describe` por HU y cada
`test` nombra su criterio (CA) o regla (RN). Los criterios de mensajes de formulario están en
`front/pruebas/validadores/`. Todo corre con `npm test` dentro de `RadarEstacionamientos_code/`.
