// @HU-4.3 Actualizar el mapa al instante · Aaron — Escucha el canal en vivo y se pone al día al volver a la pestaña
// Servicio · Canal en vivo (HU 4.3): escucha GET /api/eventos con EventSource y avisa cuando llega
// un mensaje de las clases pedidas (AVISO, ESTACIONAMIENTO, REINICIO…). [en-vivo]
export class EventosEnVivoServicio {
  #url;

  constructor(url = "/api/eventos") {
    this.#url = url;
  }

  // Llama a alRecibir(mensaje) con cada mensaje de esas clases. alConectar() corre al conectarse (y al
  // reconectar) y alCortarse() cuando se cae. alVolver() corre cuando la pestaña vuelve a verse (HU 4.3):
  // el celular duerme la pestaña y el canal se puede perder mensajes sin avisar; si además el canal
  // quedó cerrado, se abre otro. Devuelve una función para dejar de escuchar.
  escuchar(clases, alRecibir, { alConectar = () => {}, alCortarse = () => {}, alVolver = () => {} } = {}) {
    if (typeof EventSource === "undefined") return () => {};
    let canal = null;
    const abrir = () => {
      canal = new EventSource(this.#url);
      canal.onopen = () => alConectar();
      canal.onerror = () => alCortarse();
      canal.onmessage = (evento) => {
        try {
          const mensaje = JSON.parse(evento.data);
          if (clases.includes(mensaje.clase)) alRecibir(mensaje);
        } catch {
          // un mensaje que no es JSON se ignora
        }
      };
    };
    abrir();

    const documento = typeof document === "undefined" ? null : document;
    const alCambiarVisibilidad = () => {
      if (documento.visibilityState !== "visible") return;
      if (canal.readyState === EventSource.CLOSED) abrir();
      alVolver();
    };
    documento?.addEventListener("visibilitychange", alCambiarVisibilidad);

    return () => {
      documento?.removeEventListener("visibilitychange", alCambiarVisibilidad);
      canal.close();
    };
  }
}
