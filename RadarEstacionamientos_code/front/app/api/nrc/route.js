// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Dirección web /api/nrc (catálogo de Ingeniería)
// @HU-2.5 Cargar el catálogo de NRC · Samuel — POST /api/nrc para actualizar el catálogo desde Administración
// LA RUTA: solo reenvía la petición a NrcControlador.
// GET  /api/nrc              → catálogo completo de la Escuela de Ingeniería
// GET  /api/nrc?codigo=10421 → consulta una materia específica con su horario automático
// POST /api/nrc              → reemplaza el catálogo (solo administrador)
import { Fabrica } from "@back/Fabrica.js";

export const GET = (peticion) => Fabrica.obtener().nrcControlador.catalogo(peticion);
export const POST = (peticion) => Fabrica.obtener().nrcControlador.cargarCatalogo(peticion);

export const dynamic = "force-dynamic";
