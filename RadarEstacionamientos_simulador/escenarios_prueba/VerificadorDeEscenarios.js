// @HU-3.3 Probar escenarios: hora pico, lleno y vaciado · Aaron — Dice si el campus quedó como debía después de cada escenario
// VerificadorDeEscenarios · Compara cómo estaba el campus antes de un escenario con cómo lo deja la
// app base después (lo que responde GET /api/estacionamientos). No toca la app: solo mira.
// Devuelve { ok, texto, fallas: [texto…] } para mostrarlo en el simulador.

export class VerificadorDeEscenarios {
  static HORA_PICO = "horaPico";
  static FIN_DE_CLASES = "finDeClases";
  static LLENAR = "llenar";
  static VACIAR = "vaciar";

  // tipo: uno de los de arriba. cantidad: avisos que mandó el escenario.
  static verificar(tipo, antes, despues, { cantidad = 0 } = {}) {
    const fallas = [...VerificadorDeEscenarios.#limites(despues)];
    const abiertos = despues.filter((e) => e.activo);
    const libresAntes = VerificadorDeEscenarios.libres(antes);
    const libresDespues = VerificadorDeEscenarios.libres(despues);

    if (tipo === VerificadorDeEscenarios.LLENAR) {
      for (const e of abiertos) if (e.libres !== 0) fallas.push(`${VerificadorDeEscenarios.#nombre(e)} quedó con ${e.libres} libres (debía quedar lleno)`);
    } else if (tipo === VerificadorDeEscenarios.VACIAR) {
      for (const e of abiertos) if (e.ocupados !== 0) fallas.push(`${VerificadorDeEscenarios.#nombre(e)} quedó con ${e.ocupados} carros (debía quedar vacío)`);
    } else if (tipo === VerificadorDeEscenarios.HORA_PICO) {
      const bajaron = libresAntes - libresDespues;
      if (bajaron < 0) fallas.push(`Los puestos libres subieron ${-bajaron} en una hora pico`);
      if (bajaron > cantidad) fallas.push(`Bajaron ${bajaron} puestos libres con solo ${cantidad} llegadas`);
    } else if (tipo === VerificadorDeEscenarios.FIN_DE_CLASES) {
      const subieron = libresDespues - libresAntes;
      if (subieron < 0) fallas.push(`Los puestos libres bajaron ${-subieron} en un fin de clases`);
      if (subieron > cantidad) fallas.push(`Subieron ${subieron} puestos libres con solo ${cantidad} salidas`);
    }

    const cambio = libresDespues - libresAntes;
    const resumen = `libres en el campus: ${libresAntes} → ${libresDespues} (${cambio >= 0 ? "+" : ""}${cambio})`;
    return fallas.length
      ? { ok: false, texto: `❌ El campus no quedó como debía · ${resumen}`, fallas }
      : { ok: true, texto: `✅ El campus quedó como debía · ${resumen}`, fallas };
  }

  static libres(estacionamientos) {
    return estacionamientos.filter((e) => e.activo).reduce((s, e) => s + e.libres, 0);
  }

  // Reglas que valen siempre: nunca menos de 0 libres ni más que la capacidad, y libres = capacidad − carros.
  static *#limites(estacionamientos) {
    for (const e of estacionamientos) {
      if (e.libres < 0 || e.libres > e.capacidad) yield `${VerificadorDeEscenarios.#nombre(e)} tiene ${e.libres} libres con capacidad ${e.capacidad}`;
      // Si el administrador bajó la capacidad, puede haber más carros que puestos: libres queda en 0.
      else if (e.activo && e.libres !== Math.max(0, e.capacidad - e.ocupados)) yield `${VerificadorDeEscenarios.#nombre(e)}: los libres no cuadran con la capacidad y los carros`;
    }
  }

  static #nombre(e) {
    return e.etiqueta ?? e.nombre ?? e.id;
  }
}
