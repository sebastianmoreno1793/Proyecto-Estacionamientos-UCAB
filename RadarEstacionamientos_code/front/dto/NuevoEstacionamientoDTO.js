// @HU-5.5 Crear y eliminar un estacionamiento · German — Lo que manda el administrador para crear un estacionamiento
// DTO · Estacionamiento nuevo: { nombre, capacidad, soloProfesores, motos, movilidadReducida, poligono: [[lat, lon], ...] }.
export class NuevoEstacionamientoDTO {
  constructor({ nombre, capacidad, soloProfesores = false, motos = 0, movilidadReducida = 0, poligono = [] }) {
    Object.assign(this, { nombre, capacidad, soloProfesores, motos, movilidadReducida, poligono });
  }
}
