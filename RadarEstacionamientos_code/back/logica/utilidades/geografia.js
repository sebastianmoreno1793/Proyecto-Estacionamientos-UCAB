export function distanciaEnMetros([lat1, lon1], [lat2, lon2]) {
  const radianes = (grados) => (grados * Math.PI) / 180;
  const diferenciaLatitud = radianes(lat2 - lat1);
  const diferenciaLongitud = radianes(lon2 - lon1);
  const a =
    Math.sin(diferenciaLatitud / 2) ** 2 +
    Math.cos(radianes(lat1)) *
      Math.cos(radianes(lat2)) *
      Math.sin(diferenciaLongitud / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.sqrt(a)));
}
