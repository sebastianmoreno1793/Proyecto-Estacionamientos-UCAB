// @HU-5.4 Modificar la capacidad y el estado de un estacionamiento · Sebastian — Lo que manda el administrador: capacidad y abierto o cerrado
// @HU-6.3 Filtrar por puestos para motos o movilidad reducida · German — También manda cuántos puestos son para motos y para movilidad reducida
// DTO · Cambio de un estacionamiento: { capacidad: número, activo: true | false, motos?: número, movilidadReducida?: número }.
export class CambioDeEstacionamientoDTO {
  constructor({ capacidad, activo, motos, movilidadReducida }) {
    this.capacidad = capacidad;
    this.activo = activo;
    if (motos !== undefined && motos !== null) this.motos = motos;
    if (movilidadReducida !== undefined && movilidadReducida !== null) this.movilidadReducida = movilidadReducida;
  }
}
