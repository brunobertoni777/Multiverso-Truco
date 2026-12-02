import { emit } from '../events.js';

export const PALOS = ['espada', 'basto', 'oro', 'copa'];
export const VALORES = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

export const FASES = {
  REPARTO: 'REPARTO',
  TURNO: 'TURNO',
  APUESTA_PENDIENTE: 'APUESTA_PENDIENTE',
  RESOLUCION_BAZA: 'RESOLUCION_BAZA',
  FIN_RONDA: 'FIN_RONDA',
  FIN_PARTIDA: 'FIN_PARTIDA'
};

function crearMazo() {
  const mazo = [];
  for (const palo of PALOS) {
    for (const valor of VALORES) {
      mazo.push({ valor, palo });
    }
  }
  return mazo;
}

function barajar(mazo) {
  const copia = mazo.slice();
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export function poderCarta(carta) {
  const { valor, palo } = carta;
  if (valor === 1 && palo === 'espada') return 14;
  if (valor === 1 && palo === 'basto') return 13;
  if (valor === 7 && palo === 'espada') return 12;
  if (valor === 7 && palo === 'oro') return 11;
  if (valor === 3) return 10;
  if (valor === 2) return 9;
  if (valor === 1 && (palo === 'copa' || palo === 'oro')) return 8;
  if (valor === 12) return 7;
  if (valor === 11) return 6;
  if (valor === 10) return 5;
  if (valor === 7 && (palo === 'copa' || palo === 'basto')) return 4;
  if (valor === 6) return 3;
  if (valor === 5) return 2;
  if (valor === 4) return 1;
  return 0;
}

export function ganadorBaza(a, b) {
  const pa = poderCarta(a);
  const pb = poderCarta(b);
  if (pa > pb) return 'a';
  if (pb > pa) return 'b';
  return 'parda';
}

function valorEnvidoCarta(carta) {
  return carta.valor >= 10 ? 0 : carta.valor;
}

export function calcularEnvido(cartas) {
  let max = 0;
  for (let i = 0; i < cartas.length; i++) {
    const vi = valorEnvidoCarta(cartas[i]);
    if (vi > max) max = vi;
    for (let j = i + 1; j < cartas.length; j++) {
      if (cartas[i].palo === cartas[j].palo) {
        const tanto = 20 + vi + valorEnvidoCarta(cartas[j]);
        if (tanto > max) max = tanto;
      }
    }
  }
  return max;
}

export function tieneFlor(cartas) {
  return cartas.length === 3 &&
    cartas[0].palo === cartas[1].palo &&
    cartas[1].palo === cartas[2].palo;
}

export function calcularFlor(cartas) {
  if (!tieneFlor(cartas)) return 0;
  return 20 + cartas.reduce((acc, c) => acc + valorEnvidoCarta(c), 0);
}

export function ganadorRonda(bazas, mano) {
  const g0 = bazas.filter(b => b === 0).length;
  const g1 = bazas.filter(b => b === 1).length;

  if (bazas.length === 2) {
    if (g0 === 2) return 0;
    if (g1 === 2) return 1;
    if (bazas[0] === 'parda' && bazas[1] !== 'parda') return bazas[1];
    if (bazas[0] !== 'parda' && bazas[1] === 'parda') return bazas[0];
  }
  if (bazas.length === 3) {
    if (g0 > g1) return 0;
    if (g1 > g0) return 1;
    return mano;
  }
  return null;
}

function clonarEstado(estado) {
  return JSON.parse(JSON.stringify(estado));
}

function sumarPuntos(estado, jugador, puntos) {
  estado.puntos[jugador] = Math.min(estado.config.objetivo, estado.puntos[jugador] + puntos);
  if (estado.puntos[jugador] >= estado.config.objetivo) {
    estado.fase = FASES.FIN_PARTIDA;
    estado.ganadorPartida = jugador;
  }
}

export function nuevaPartida(config = {}) {
  const objetivo = config.objetivo === 15 ? 15 : 30;
  const flor = Boolean(config.flor);
  return {
    config: { objetivo, flor },
    puntos: [0, 0],
    mano: 1,
    ronda: 0,
    fase: FASES.REPARTO,
    ganadorPartida: null,
    manos: [[], []],
    cartasIniciales: [[], []],
    mesa: [[], []],
    bazas: [],
    turno: 0,
    truco: { nivel: 0, cantadoPor: null, aceptado: false },
    envido: { estado: 'pendiente', historial: [], puntosEnJuego: 0, puntosNoQuiero: 1, cantadoPor: null },
    flor: { estado: flor ? 'disponible' : 'desactivada', nivel: 0, cantadoPor: null },
    apuestaPendiente: null,
    ultimoEvento: null
  };
}

export function repartir(estadoPrevio) {
  const estado = clonarEstado(estadoPrevio);
  if (estado.fase === FASES.FIN_PARTIDA) return estado;

  const mazo = barajar(crearMazo());
  const mano = estado.ronda === 0 ? 0 : (1 - estado.mano);
  const c0 = mazo.slice(0, 3);
  const c1 = mazo.slice(3, 6);

  estado.mano = mano;
  estado.ronda += 1;
  estado.fase = FASES.TURNO;
  estado.manos = [c0, c1];
  estado.cartasIniciales = [c0.slice(), c1.slice()];
  estado.mesa = [[], []];
  estado.bazas = [];
  estado.turno = mano;
  estado.truco = { nivel: 0, cantadoPor: null, aceptado: false };
  estado.envido = { estado: 'pendiente', historial: [], puntosEnJuego: 0, puntosNoQuiero: 1, cantadoPor: null };
  estado.flor = { estado: estado.config.flor ? 'disponible' : 'desactivada', nivel: 0, cantadoPor: null };
  estado.apuestaPendiente = null;
  estado.ultimoEvento = { tipo: 'REPARTO', mano };
  emit('motor:reparto', { estado });
  return estado;
}

function esPrimeraBaza(estado) {
  return estado.bazas.length === 0;
}

function puedeCantarEnvido(estado) {
  if (!esPrimeraBaza(estado)) return false;
  if (estado.envido.estado !== 'pendiente') return false;
  if (estado.flor.estado === 'cantada' || estado.flor.estado === 'resuelta') return false;
  return true;
}

export function jugadasLegales(estado, jugador) {
  const jugadas = [];
  if (estado.fase === FASES.REPARTO || estado.fase === FASES.FIN_RONDA || estado.fase === FASES.FIN_PARTIDA) {
    return jugadas;
  }

  if (estado.fase === FASES.APUESTA_PENDIENTE) {
    const ap = estado.apuestaPendiente;
    if (!ap || ap.a !== jugador) return jugadas;

    jugadas.push({ tipo: 'QUIERO' });
    jugadas.push({ tipo: 'NO_QUIERO' });

    if (ap.tipo === 'truco') {
      if (estado.truco.nivel === 1) jugadas.push({ tipo: 'CANTAR_RETRUCO' });
      if (estado.truco.nivel === 2) jugadas.push({ tipo: 'CANTAR_VALE_CUATRO' });
      if (esPrimeraBaza(estado) && estado.envido.estado === 'pendiente' && estado.flor.estado !== 'resuelta') {
        jugadas.push({ tipo: 'CANTAR_ENVIDO' });
        jugadas.push({ tipo: 'CANTAR_REAL_ENVIDO' });
        jugadas.push({ tipo: 'CANTAR_FALTA_ENVIDO' });
      }
      if (estado.config.flor && esPrimeraBaza(estado) && estado.flor.estado === 'disponible' && tieneFlor(estado.cartasIniciales[jugador])) {
        jugadas.push({ tipo: 'CANTAR_FLOR' });
      }
    } else if (ap.tipo === 'envido') {
      const hist = estado.envido.historial;
      const ultimo = hist[hist.length - 1];
      if (ultimo === 'ENVIDO' && hist.length === 1) {
        jugadas.push({ tipo: 'CANTAR_ENVIDO' });
        jugadas.push({ tipo: 'CANTAR_REAL_ENVIDO' });
        jugadas.push({ tipo: 'CANTAR_FALTA_ENVIDO' });
      } else if (ultimo === 'ENVIDO' && hist.length === 2) {
        jugadas.push({ tipo: 'CANTAR_REAL_ENVIDO' });
        jugadas.push({ tipo: 'CANTAR_FALTA_ENVIDO' });
      } else if (ultimo === 'REAL_ENVIDO') {
        jugadas.push({ tipo: 'CANTAR_FALTA_ENVIDO' });
      }
      if (estado.config.flor && estado.flor.estado === 'disponible' && tieneFlor(estado.cartasIniciales[jugador])) {
        jugadas.push({ tipo: 'CANTAR_FLOR' });
      }
    } else if (ap.tipo === 'flor') {
      if (tieneFlor(estado.cartasIniciales[jugador])) {
        if (estado.flor.nivel === 1) {
          jugadas.push({ tipo: 'CANTAR_CONTRAFLOR' });
          jugadas.push({ tipo: 'CANTAR_CONTRAFLOR_RESTO' });
        } else if (estado.flor.nivel === 2) {
          jugadas.push({ tipo: 'CANTAR_CONTRAFLOR_RESTO' });
        }
      }
    }
    return jugadas;
  }

  if (estado.fase === FASES.TURNO && estado.turno === jugador) {
    const manoJugador = estado.manos[jugador];
    for (let i = 0; i < manoJugador.length; i++) {
      jugadas.push({ tipo: 'JUGAR_CARTA', indice: i });
    }

    if (puedeCantarEnvido(estado)) {
      jugadas.push({ tipo: 'CANTAR_ENVIDO' });
      jugadas.push({ tipo: 'CANTAR_REAL_ENVIDO' });
      jugadas.push({ tipo: 'CANTAR_FALTA_ENVIDO' });
    }

    if (estado.config.flor && esPrimeraBaza(estado) && estado.flor.estado === 'disponible' && tieneFlor(estado.cartasIniciales[jugador])) {
      jugadas.push({ tipo: 'CANTAR_FLOR' });
    }

    if (estado.truco.nivel === 0) {
      jugadas.push({ tipo: 'CANTAR_TRUCO' });
    } else if (estado.truco.nivel === 1 && estado.truco.cantadoPor !== jugador) {
      jugadas.push({ tipo: 'CANTAR_RETRUCO' });
    } else if (estado.truco.nivel === 2 && estado.truco.cantadoPor !== jugador) {
      jugadas.push({ tipo: 'CANTAR_VALE_CUATRO' });
    }

    jugadas.push({ tipo: 'IRSE_AL_MAZO' });
  }

  return jugadas;
}

function puntosTruco(nivel) {
  if (nivel === 0) return 1;
  if (nivel === 1) return 2;
  if (nivel === 2) return 3;
  return 4;
}

function valorCantoEnvido(tipo, estado) {
  if (tipo === 'ENVIDO') return 2;
  if (tipo === 'REAL_ENVIDO') return 3;
  const lider = Math.max(estado.puntos[0], estado.puntos[1]);
  return Math.max(1, estado.config.objetivo - lider);
}

function calcularPuntosEnvidoAcumulados(historial, estado) {
  let total = 0;
  for (const h of historial) {
    if (h === 'FALTA_ENVIDO') {
      const lider = Math.max(estado.puntos[0], estado.puntos[1]);
      return Math.max(1, estado.config.objetivo - lider);
    }
    total += valorCantoEnvido(h, estado);
  }
  return total;
}

function resolverBazaSiCompleta(estado) {
  const bIdx = estado.bazas.length;
  if (estado.mesa[0].length > bIdx && estado.mesa[1].length > bIdx) {
    const c0 = estado.mesa[0][bIdx];
    const c1 = estado.mesa[1][bIdx];
    const res = ganadorBaza(c0, c1);
    const ganador = res === 'a' ? 0 : res === 'b' ? 1 : 'parda';
    estado.bazas.push(ganador);

    const gRonda = ganadorRonda(estado.bazas, estado.mano);
    if (gRonda !== null) {
      const pts = puntosTruco(estado.truco.nivel);
      sumarPuntos(estado, gRonda, pts);
      if (estado.fase !== FASES.FIN_PARTIDA) {
        estado.fase = FASES.FIN_RONDA;
      }
      estado.ultimoEvento = { tipo: 'FIN_RONDA', ganador: gRonda, puntos: pts };
    } else {
      estado.turno = ganador === 'parda' ? estado.mano : ganador;
      estado.fase = FASES.TURNO;
      estado.ultimoEvento = { tipo: 'BAZA_RESUELTA', baza: bIdx, ganador };
    }
  } else {
    estado.turno = 1 - estado.turno;
  }
}

function esJugadaLegal(jugadas, jugada) {
  return jugadas.some(j => j.tipo === jugada.tipo && (jugada.indice === undefined || j.indice === jugada.indice));
}

export function aplicarJugada(estadoPrevio, jugada) {
  const estado = clonarEstado(estadoPrevio);
  const jugador = estado.fase === FASES.APUESTA_PENDIENTE
    ? estado.apuestaPendiente.a
    : estado.turno;

  const legales = jugadasLegales(estado, jugador);
  if (!esJugadaLegal(legales, jugada)) {
    throw new Error(`Jugada ilegal: ${JSON.stringify(jugada)} para jugador ${jugador} en fase ${estado.fase}`);
  }

  const rival = 1 - jugador;

  if (jugada.tipo === 'JUGAR_CARTA') {
    const carta = estado.manos[jugador].splice(jugada.indice, 1)[0];
    estado.mesa[jugador].push(carta);
    estado.ultimoEvento = { tipo: 'CARTA_JUGADA', jugador, carta };
    resolverBazaSiCompleta(estado);
  } else if (jugada.tipo === 'IRSE_AL_MAZO') {
    const pts = puntosTruco(estado.truco.nivel);
    sumarPuntos(estado, rival, pts);
    if (estado.fase !== FASES.FIN_PARTIDA) {
      estado.fase = FASES.FIN_RONDA;
    }
    estado.ultimoEvento = { tipo: 'MAZO', jugador, ganador: rival, puntos: pts };
  } else if (jugada.tipo === 'CANTAR_TRUCO' || jugada.tipo === 'CANTAR_RETRUCO' || jugada.tipo === 'CANTAR_VALE_CUATRO') {
    const nuevoNivel = jugada.tipo === 'CANTAR_TRUCO' ? 1 : jugada.tipo === 'CANTAR_RETRUCO' ? 2 : 3;
    const turnoOriginal = estado.fase === FASES.APUESTA_PENDIENTE && estado.apuestaPendiente.turnoOriginal !== undefined
      ? estado.apuestaPendiente.turnoOriginal
      : estado.turno;
    estado.truco = { nivel: nuevoNivel, cantadoPor: jugador, aceptado: false };
    estado.fase = FASES.APUESTA_PENDIENTE;
    estado.apuestaPendiente = { tipo: 'truco', nivel: nuevoNivel, de: jugador, a: rival, turnoOriginal };
    estado.ultimoEvento = { tipo: jugada.tipo, jugador };
  } else if (jugada.tipo === 'CANTAR_ENVIDO' || jugada.tipo === 'CANTAR_REAL_ENVIDO' || jugada.tipo === 'CANTAR_FALTA_ENVIDO') {
    const subtipo = jugada.tipo.replace('CANTAR_', '');
    const turnoOriginal = estado.fase === FASES.APUESTA_PENDIENTE && estado.apuestaPendiente.turnoOriginal !== undefined
      ? estado.apuestaPendiente.turnoOriginal
      : estado.turno;
    const trucoPrevio = estado.fase === FASES.APUESTA_PENDIENTE && estado.apuestaPendiente.tipo === 'truco'
      ? { ...estado.apuestaPendiente }
      : (estado.apuestaPendiente && estado.apuestaPendiente.trucoPrevio ? estado.apuestaPendiente.trucoPrevio : null);

    const puntosPrevios = estado.envido.historial.length > 0
      ? calcularPuntosEnvidoAcumulados(estado.envido.historial, estado)
      : 1;

    estado.envido.historial.push(subtipo);
    estado.envido.puntosNoQuiero = puntosPrevios;
    estado.envido.puntosEnJuego = calcularPuntosEnvidoAcumulados(estado.envido.historial, estado);
    estado.envido.cantadoPor = jugador;
    estado.fase = FASES.APUESTA_PENDIENTE;
    estado.apuestaPendiente = { tipo: 'envido', subtipo, de: jugador, a: rival, turnoOriginal, trucoPrevio };
    estado.ultimoEvento = { tipo: jugada.tipo, jugador };
  } else if (jugada.tipo === 'CANTAR_FLOR' || jugada.tipo === 'CANTAR_CONTRAFLOR' || jugada.tipo === 'CANTAR_CONTRAFLOR_RESTO') {
    const nuevoNivel = jugada.tipo === 'CANTAR_FLOR' ? 1 : jugada.tipo === 'CANTAR_CONTRAFLOR' ? 2 : 3;
    const turnoOriginal = estado.fase === FASES.APUESTA_PENDIENTE && estado.apuestaPendiente.turnoOriginal !== undefined
      ? estado.apuestaPendiente.turnoOriginal
      : estado.turno;
    const trucoPrevio = estado.fase === FASES.APUESTA_PENDIENTE && estado.apuestaPendiente.tipo === 'truco'
      ? { ...estado.apuestaPendiente }
      : (estado.apuestaPendiente && estado.apuestaPendiente.trucoPrevio ? estado.apuestaPendiente.trucoPrevio : null);

    estado.envido.estado = 'anulado';
    estado.flor.estado = 'cantada';
    estado.flor.nivel = nuevoNivel;
    estado.flor.cantadoPor = jugador;
    estado.fase = FASES.APUESTA_PENDIENTE;
    estado.apuestaPendiente = { tipo: 'flor', nivel: nuevoNivel, de: jugador, a: rival, turnoOriginal, trucoPrevio };
    estado.ultimoEvento = { tipo: jugada.tipo, jugador };
  } else if (jugada.tipo === 'QUIERO' || jugada.tipo === 'NO_QUIERO') {
    const ap = estado.apuestaPendiente;
    const quiere = jugada.tipo === 'QUIERO';

    if (ap.tipo === 'truco') {
      if (quiere) {
        estado.truco.aceptado = true;
        estado.fase = FASES.TURNO;
        estado.turno = ap.turnoOriginal;
        estado.apuestaPendiente = null;
        estado.ultimoEvento = { tipo: 'TRUCO_QUIERO', jugador, nivel: estado.truco.nivel };
      } else {
        const pts = puntosTruco(estado.truco.nivel - 1);
        sumarPuntos(estado, ap.de, pts);
        if (estado.fase !== FASES.FIN_PARTIDA) {
          estado.fase = FASES.FIN_RONDA;
        }
        estado.apuestaPendiente = null;
        estado.ultimoEvento = { tipo: 'TRUCO_NO_QUIERO', jugador, ganador: ap.de, puntos: pts };
      }
    } else if (ap.tipo === 'envido') {
      estado.envido.estado = 'resuelto';
      if (quiere) {
        const t0 = calcularEnvido(estado.cartasIniciales[0]);
        const t1 = calcularEnvido(estado.cartasIniciales[1]);
        const ganador = t0 > t1 ? 0 : t1 > t0 ? 1 : estado.mano;
        const pts = estado.envido.puntosEnJuego;
        sumarPuntos(estado, ganador, pts);
        estado.ultimoEvento = { tipo: 'ENVIDO_QUIERO', ganador, puntos: pts, tantos: [t0, t1] };
      } else {
        const pts = estado.envido.puntosNoQuiero;
        sumarPuntos(estado, ap.de, pts);
        estado.ultimoEvento = { tipo: 'ENVIDO_NO_QUIERO', ganador: ap.de, puntos: pts };
      }

      if (estado.fase === FASES.FIN_PARTIDA) {
        estado.apuestaPendiente = null;
      } else if (ap.trucoPrevio) {
        estado.fase = FASES.APUESTA_PENDIENTE;
        estado.apuestaPendiente = ap.trucoPrevio;
      } else {
        estado.fase = FASES.TURNO;
        estado.turno = ap.turnoOriginal;
        estado.apuestaPendiente = null;
      }
    } else if (ap.tipo === 'flor') {
      estado.flor.estado = 'resuelta';
      if (quiere) {
        const f0 = calcularFlor(estado.cartasIniciales[0]);
        const f1 = calcularFlor(estado.cartasIniciales[1]);
        const ganador = f0 > f1 ? 0 : f1 > f0 ? 1 : estado.mano;
        let pts = 3;
        if (estado.flor.nivel === 2) pts = 6;
        if (estado.flor.nivel === 3) {
          const lider = Math.max(estado.puntos[0], estado.puntos[1]);
          pts = Math.max(1, estado.config.objetivo - lider);
        }
        sumarPuntos(estado, ganador, pts);
        estado.ultimoEvento = { tipo: 'FLOR_QUIERO', ganador, puntos: pts, flores: [f0, f1] };
      } else {
        const pts = estado.flor.nivel === 1 ? 3 : estado.flor.nivel === 2 ? 4 : 6;
        sumarPuntos(estado, ap.de, pts);
        estado.ultimoEvento = { tipo: 'FLOR_NO_QUIERO', ganador: ap.de, puntos: pts };
      }

      if (estado.fase === FASES.FIN_PARTIDA) {
        estado.apuestaPendiente = null;
      } else if (ap.trucoPrevio) {
        estado.fase = FASES.APUESTA_PENDIENTE;
        estado.apuestaPendiente = ap.trucoPrevio;
      } else {
        estado.fase = FASES.TURNO;
        estado.turno = ap.turnoOriginal;
        estado.apuestaPendiente = null;
      }
    }
  }

  emit('motor:jugada', { estado, jugada, evento: estado.ultimoEvento });
  return estado;
}
