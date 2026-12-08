// @HU-2.2 Marcar estacionamientos favoritos · Samuel — DTO público de estacionamiento favorito
export class FavoritoDTO {
  constructor(datos) {
    Object.assign(this, datos);
  }

  static desdeModelo(favorito, estacionamiento) {
    return new FavoritoDTO({
      id: favorito.id,
      estacionamientoId: favorito.estacionamientoId,
      creadoEn: favorito.creadoEn,
      estacionamiento: estacionamiento
        ? {
            id: estacionamiento.id,
            nombre: estacionamiento.nombre,
            etiqueta: estacionamiento.etiqueta,
            soloProfesores: estacionamiento.soloProfesores,
            capacidad: estacionamiento.capacidad,
            ocupados: estacionamiento.ocupados,
            libres: estacionamiento.libres(),
            porcentaje: estacionamiento.porcentaje(),
            activo: estacionamiento.activo,
            semaforo: estacionamiento.semaforo().aJSON(),
          }
        : null,
    });
  }
}
