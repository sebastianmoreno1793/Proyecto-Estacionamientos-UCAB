# escenarios_prueba · qué avisos mandar

`GeneradorDeEscenarios` decide **qué** avisos se envían en cada escenario: repartir llegadas o
salidas, llenar o vaciar estacionamientos, placas al azar e incidencias al azar. No llama a la app;
eso lo hace `conexion_app/`. La ocupación nunca se fija a mano: la calcula la app con cada aviso.

`VerificadorDeEscenarios` (HU 3.3) dice si el campus **quedó como debía** al terminar cada escenario:
pide `GET /api/estacionamientos` y lo compara con el estado de antes. Llenar → todos los abiertos con 0
libres; Vaciar → ningún carro; Hora pico / Fin de clases → los libres se mueven en la dirección
correcta y nunca más que los avisos mandados. Siempre: 0 ≤ libres ≤ capacidad. El resultado sale en la
pestaña 🎬 Escenarios y en el registro.
