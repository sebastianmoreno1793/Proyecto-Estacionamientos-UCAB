# front/notificaciones · HU 8

`GestorNotificaciones.js` pide el permiso del navegador, recuerda la respuesta y manda la
notificación de prueba. También muestra avisos de dominio mediante el Service Worker activo.
`Notificacion.js` modela la notificación; `componentes/Notificaciones.js` administra su
preferencia.

`Garita.js` define la geocerca de entrada UCAB en coordenadas WGS84 `[10.465055, -66.97326]`
con radio de 50 m. El punto de maqueta en `back/campus/maqueta.json` está en coordenadas de
imagen y no incluye una calibración para convertirlo a latitud/longitud.

`MonitorGarita.js` observa `watchPosition` solo en la pantalla principal y cuando las
notificaciones están activadas. Emite un aviso al entrar en la zona, y persiste el último envío
con un cooldown predeterminado de 30 minutos. En pruebas o demostraciones se puede inyectar
`cooldownMs` (por ejemplo, `0`) y `reloj` para controlar el tiempo sin esperar.
