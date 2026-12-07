// @HU-2.3 Registrar mis NRC (horario automático) · Samuel — Catálogo semilla de la Escuela de Ingeniería (Restricción 6)
// Datos iniciales · Catálogo de NRC de Ingeniería UCAB.
// Al registrar un NRC de 5 dígitos, el sistema carga automáticamente la materia y sus bloques horarios.

export const CATALOGO_NRC_INGENIERIA = [
  {
    nrc: "10421",
    materia: "Ingeniería de Software",
    escuela: "Ingeniería",
    bloques: [
      { dia: "Martes", inicio: "07:00", fin: "09:00" },
      { dia: "Jueves", inicio: "07:00", fin: "09:00" },
    ],
  },
  {
    nrc: "10422",
    materia: "Bases de Datos II",
    escuela: "Ingeniería",
    bloques: [
      { dia: "Lunes", inicio: "09:00", fin: "11:00" },
      { dia: "Miércoles", inicio: "09:00", fin: "11:00" },
    ],
  },
  {
    nrc: "10315",
    materia: "Redes de Computadores I",
    escuela: "Ingeniería",
    bloques: [
      { dia: "Lunes", inicio: "11:00", fin: "13:00" },
      { dia: "Miércoles", inicio: "11:00", fin: "13:00" },
    ],
  },
  {
    nrc: "10208",
    materia: "Cálculo III",
    escuela: "Ingeniería",
    bloques: [
      { dia: "Martes", inicio: "09:00", fin: "11:00" },
      { dia: "Jueves", inicio: "09:00", fin: "11:00" },
    ],
  },
  {
    nrc: "10114",
    materia: "Algoritmos y Estructuras II",
    escuela: "Ingeniería",
    bloques: [
      { dia: "Lunes", inicio: "07:00", fin: "09:00" },
      { dia: "Viernes", inicio: "07:00", fin: "09:00" },
    ],
  },
  {
    nrc: "10509",
    materia: "Sistemas Distribuidos",
    escuela: "Ingeniería",
    bloques: [
      { dia: "Martes", inicio: "08:00", fin: "10:00" },
      { dia: "Viernes", inicio: "08:00", fin: "10:00" },
    ],
  },
  {
    nrc: "10430",
    materia: "Interacción Humano-Computador",
    escuela: "Ingeniería",
    bloques: [
      { dia: "Miércoles", inicio: "14:00", fin: "16:00" },
      { dia: "Viernes", inicio: "14:00", fin: "16:00" },
    ],
  },
  {
    nrc: "10612",
    materia: "Gestión de Proyectos Informáticos",
    escuela: "Ingeniería",
    bloques: [
      { dia: "Jueves", inicio: "14:00", fin: "16:00" },
    ],
  },
];
