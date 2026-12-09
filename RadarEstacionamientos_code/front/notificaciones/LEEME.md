# front/notificaciones · HU 8

`Garita.js` modela la geocerca de entrada UCAB en coordenadas WGS84. `MonitorGarita.js`
detecta el ingreso, aplica un cooldown y coordina la notificación con el controlador y el
servicio de sugerencias.

El monitor cliente está en `../componentes/MonitorUbicacionGarita.js`; observa la ubicación
solo con el permiso de notificaciones activo. `../controladores/NotificacionControlador.js`
administra permisos, preferencias y envío mediante el Service Worker.
`../modelos/Notificacion.js` define el contenido y los datos de destino de cada aviso.

El único Service Worker es `../public/sw.js`. El aviso de garita lleva el destino `/mapa` y,
cuando hay una recomendación, el identificador de estacionamiento en la query
`?estacionamiento=<id>`.
