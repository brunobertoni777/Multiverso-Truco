import { jugadasLegales, poderCarta, calcularEnvido, FASES } from '../engine/motor.js';
import { factorPagoSospechoso } from './viveza.js';

export function crearEstadoIA() {
  return {
    tilteado: 0
  };
}

export function actualizarEstadoIA(estadoIA, evento, jugadorIA) {
  if (!evento) return estadoIA;
  const nuevo = { ...estadoIA };
  if (evento.tipo === 'REPARTO' && nuevo.tilteado > 0) {
    nuevo.tilteado = Math.max(0, nuevo.tilteado - 1);
  }
  if (evento.tipo === 'ENVIDO_QUIERO' && evento.ganador !== jugadorIA) {
    // Si perdió un envido habiendo mentido con pocos tantos o perdió falta envido
    const tantosIA = evento.tantos ? evento.tantos[jugadorIA] : 30;
    if (tantosIA < 23 || evento.puntos >= 6) {
      nuevo.tilteado = 2;
    }
  }
  return nuevo;
}

export function obtenerDelay(rival) {
  const min = rival?.delayMin ?? 600;
  const max = rival?.delayMax ?? 1400;
  return Math.floor(min + Math.random() * (max - min + 1));
}

function fuerzaMano(cartas, impredecibilidad) {
  if (!cartas || cartas.length === 0) return 0.5;
  const envido = calcularEnvido(cartas) / 33; // 0..1
  const sumaPoder = cartas.reduce((acc, c) => acc + poderCarta(c), 0) / (14 * cartas.length);
  const base = 0.35 * envido + 0.65 * sumaPoder;
  const ruido = (Math.random() - 0.5) * 0.5 * impredecibilidad;
  return Math.max(0, Math.min(1, base + ruido));
}

function estimarFuerzaRival(estado, jugadorIA, lecturaMesa) {
  const rival = 1 - jugadorIA;
  const jugadasRival = estado.mesa[rival] || [];
  let est = 0.5;
  if (jugadasRival.length > 0) {
    const p0 = poderCarta(jugadasRival[0]);
    // Si jugó carta baja en 1ª baza, puede estar escondiendo una alta
    if (p0 <= 4) {
      est += 0.2 * lecturaMesa;
    } else if (p0 >= 11) {
      est += 0.15 * lecturaMesa;
    } else {
      est -= 0.05 * lecturaMesa;
    }
  }
  return Math.max(0, Math.min(1, est));
}

function paramsEfectivos(estado, jugadorIA, rival, estadoIA) {
  const p = { ...rival.params };
  const maxPts = Math.max(estado.puntos[0], estado.puntos[1]);

  if (p.agresividadDesde25 !== undefined && maxPts >= 25) {
    p.agresividad = p.agresividadDesde25;
  }
  if (p.conservadorEnMalas) {
    if (estado.puntos[jugadorIA] < 15) {
      p.agresividad = Math.max(0.15, p.agresividad - 0.15);
    } else {
      p.agresividad = Math.min(0.85, p.agresividad + 0.25);
    }
  }
  if (estadoIA && estadoIA.tilteado > 0) {
    const boost = 0.25 * (p.tilt ?? 0.5);
    p.agresividad = Math.min(1, p.agresividad + boost);
    p.mentiraEnvido = Math.min(1, p.mentiraEnvido + boost);
    p.mentiraTruco = Math.min(1, p.mentiraTruco + boost);
  }
  return p;
}

export function decidirJugada(estado, jugador, rival, estadoIA = { tilteado: 0 }) {
  const legales = jugadasLegales(estado, jugador);
  if (legales.length === 0) return null;

  const p = paramsEfectivos(estado, jugador, rival, estadoIA);
  const fuerza = fuerzaMano(estado.manos[jugador], p.impredecibilidad);
  const sesgoChamuyo = estadoIA?.sesgoChamuyo ?? 0;
  const fuerzaRival = Math.max(0, Math.min(1, estimarFuerzaRival(estado, jugador, p.lecturaMesa) + sesgoChamuyo));
  const envido = calcularEnvido(estado.cartasIniciales[jugador]);
  const sospecha = factorPagoSospechoso(estadoIA?.memoria, p.ingenuidad);

  if (estado.fase === FASES.APUESTA_PENDIENTE) {
    const ap = estado.apuestaPendiente;
    if (ap.tipo === 'envido') {
      const quiere = legales.find(j => j.tipo === 'QUIERO');
      const noQuiero = legales.find(j => j.tipo === 'NO_QUIERO');
      const subir = legales.find(j => j.tipo === 'CANTAR_REAL_ENVIDO' || j.tipo === 'CANTAR_ENVIDO');
      const falta = legales.find(j => j.tipo === 'CANTAR_FALTA_ENVIDO');

      if (envido >= 30 && falta && Math.random() < p.agresividad) return falta;
      if (envido >= 27 && subir && Math.random() < p.agresividad * 0.8) return subir;
      // Si la reputación del jugador indica que miente, paga más seguido para verlo
      const probPagarPorSospecha = sospecha * 0.65;
      if (envido >= 24 || Math.random() < p.ingenuidad * 0.6 || Math.random() < probPagarPorSospecha) {
        return quiere;
      }
      return noQuiero;
    }

    if (ap.tipo === 'flor') {
      const contra = legales.find(j => j.tipo === 'CANTAR_CONTRAFLOR');
      if (contra && Math.random() < p.agresividad) return contra;
      return legales.find(j => j.tipo === 'QUIERO') || legales[0];
    }

    if (ap.tipo === 'truco') {
      const quiere = legales.find(j => j.tipo === 'QUIERO');
      const noQuiero = legales.find(j => j.tipo === 'NO_QUIERO');
      const subir = legales.find(j => j.tipo === 'CANTAR_RETRUCO' || j.tipo === 'CANTAR_VALE_CUATRO');
      const envidoCanto = legales.find(j => j.tipo === 'CANTAR_ENVIDO');

      if (envidoCanto && (envido >= 26 || Math.random() < p.mentiraEnvido * 0.4)) {
        return envidoCanto;
      }
      if (subir && (fuerza > 0.72 || Math.random() < p.mentiraTruco * 0.45) && Math.random() < p.agresividad) {
        return subir;
      }
      const umbralAcepta = 0.55 - p.aceptaTruco * 0.35 + (fuerzaRival - 0.5) * 0.2;
      if (fuerza >= umbralAcepta || Math.random() < p.ingenuidad * 0.4) {
        return quiere;
      }
      return noQuiero;
    }
  }

  // Fase TURNO
  const flor = legales.find(j => j.tipo === 'CANTAR_FLOR');
  if (flor) return flor;

  // Envido en primera baza
  const cantoEnvido = legales.find(j => j.tipo === 'CANTAR_ENVIDO');
  const cantoReal = legales.find(j => j.tipo === 'CANTAR_REAL_ENVIDO');
  if (cantoEnvido && Math.random() < (envido >= 26 ? 0.75 : p.mentiraEnvido * 0.45)) {
    if (envido >= 29 && cantoReal && Math.random() < p.agresividad) return cantoReal;
    return cantoEnvido;
  }

  // Truco / Retruco / Vale Cuatro
  const cantoTruco = legales.find(j =>
    j.tipo === 'CANTAR_TRUCO' || j.tipo === 'CANTAR_RETRUCO' || j.tipo === 'CANTAR_VALE_CUATRO'
  );
  if (cantoTruco) {
    const probTruco = (fuerza > 0.62 ? 0.55 : p.mentiraTruco * 0.35) * p.agresividad;
    if (Math.random() < probTruco) return cantoTruco;
  }

  // Irse al mazo si mano muy débil y perfil propenso
  const mazo = legales.find(j => j.tipo === 'IRSE_AL_MAZO');
  if (mazo && fuerza < 0.2 && estado.bazas.length >= 1 && Math.random() < p.irseAlMazo * 0.3) {
    return mazo;
  }

  // Jugar carta: ordenar por poder
  const cartasLegales = legales.filter(j => j.tipo === 'JUGAR_CARTA');
  if (cartasLegales.length > 0) {
    const mano = estado.manos[jugador];
    const ordenadas = cartasLegales.slice().sort((a, b) => poderCarta(mano[b.indice]) - poderCarta(mano[a.indice]));
    // Si ya hay carta del rival en mesa en esta baza, intentar ganarle con la menor posible
    const bIdx = estado.bazas.length;
    const cartaRival = estado.mesa[1 - jugador][bIdx];
    if (cartaRival) {
      const poderRival = poderCarta(cartaRival);
      const ganadoras = ordenadas.filter(j => poderCarta(mano[j.indice]) > poderRival);
      if (ganadoras.length > 0) {
        return ganadoras[ganadoras.length - 1]; // la menor que gana
      }
      return ordenadas[ordenadas.length - 1]; // la más baja si no gana
    }
    // Si empieza la baza: según agresividad juega alta o media
    if (Math.random() < p.agresividad * 0.6) return ordenadas[0];
    return ordenadas[Math.floor(ordenadas.length / 2)];
  }

  return legales[0];
}
