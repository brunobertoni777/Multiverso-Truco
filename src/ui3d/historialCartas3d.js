// Historial de cartas jugadas (capa visual). Se alimenta SOLO del bus de eventos;
// el motor no se entera. Conserva las últimas N rondas (default 10).
// Eventos consumidos: carta_jugada, baza_resuelta, ronda_terminada (+ cantado).
//
// Estructura por ronda:
// {
//   ronda, mano, rivalNombre,
//   cartasIniciales: { jugador:[], rival:[] },
//   bazas: [ { n, jugador, rival, ganador, parda } ],
//   cantados: [ { quien, tipo, etiqueta, resultado } ],
//   ganador, puntos
// }

import { on } from '../events.js';

export const MAX_RONDAS_HISTORIAL = 10;

export function crearHistorialCartas({ nombreRival = 'Rival', maxRondas = MAX_RONDAS_HISTORIAL, rivalNombre = null } = {}) {
  const nombre = rivalNombre || nombreRival;
  let rondas = [];
  let actual = null;
  let escuchas = [];

  function nombreJugador(quien) {
    return quien === 0 ? 'Vos' : nombre;
  }

  function rondaActual() {
    if (!actual) {
      actual = {
        ronda: rondas.length ? rondas[rondas.length - 1].ronda : 1,
        mano: 0,
        rivalNombre: nombre,
        cartasIniciales: { jugador: [], rival: [] },
        bazas: [],
        cantados: [],
        ganador: null,
        puntos: 0
      };
    }
    return actual;
  }

  function cerrarRondaActual(datos = {}) {
    if (!actual && rondas.length === 0 && !datos.ronda) {
      // sin datos no cerramos
    }
    const ronda = actual || rondaActual();
    const cerrada = {
      ...ronda,
      ...datos,
      ronda: datos.ronda ?? ronda.ronda,
      rivalNombre: nombre
    };
    rondas.push(cerrada);
    while (rondas.length > maxRondas) rondas.shift();
    actual = null;
    return cerrada;
  }

  // --- Manejadores de eventos del bus ---
  function onCartaJugada(payload = {}) {
    const quien = payload.quien ?? payload.jugador ?? 0;
    const carta = payload.carta || null;
    const baza = payload.baza ?? payload.indice ?? null;
    const r = rondaActual();
    if (carta && r.cartasIniciales) {
      // No es necesario; se conservan si vienen en ronda_terminada.
    }
    r.bazasEnCurso = r.bazasEnCurso || [];
    const idx = baza ?? r.bazasEnCurso.length;
    let slot = r.bazasEnCurso[idx];
    if (!slot) {
      slot = { n: idx + 1, jugador: null, rival: null, ganador: null, parda: false };
      r.bazasEnCurso[idx] = slot;
    }
    if (quien === 0) slot.jugador = carta;
    else slot.rival = carta;
    slot.cartaJugadorNombre = nombreJugador(0);
    slot.cartaRivalNombre = nombreJugador(1);
  }

  function onBazaResuelta(payload = {}) {
    const r = rondaActual();
    const idx = payload.baza ?? payload.indice ?? payload.n ?? (r.bazas.length);
    r.bazasEnCurso = r.bazasEnCurso || [];
    const slot = r.bazasEnCurso[idx] || { n: idx + 1, jugador: null, rival: null };
    const ganador = payload.ganador ?? payload.quienGano ?? null;
    const parda = ganador === 'parda' || payload.parda === true;
    const cartaJugador = payload.jugador ?? payload.cartaJugador ?? slot.jugador ?? null;
    const cartaRival = payload.rival ?? payload.cartaRival ?? slot.rival ?? null;
    const registro = {
      n: idx + 1,
      jugador: cartaJugador,
      rival: cartaRival,
      ganador: parda ? 'parda' : ganador,
      parda,
      quienGano: parda ? null : nombreJugador(ganador)
    };
    // Reemplaza o agrega
    const existente = r.bazas.findIndex((b) => b.n === registro.n);
    if (existente >= 0) r.bazas[existente] = { ...r.bazas[existente], ...registro };
    else r.bazas.push(registro);
    r.bazas.sort((a, b) => a.n - b.n);
  }

  function onCantado(payload = {}) {
    const r = rondaActual();
    const quien = payload.quien ?? payload.jugador ?? 0;
    r.cantados.push({
      quien,
      quienNombre: nombreJugador(quien),
      tipo: payload.tipo || payload.jugada || '',
      etiqueta: payload.etiqueta || payload.label || payload.tipo || '',
      resultado: payload.resultado ?? null
    });
  }

  function onRondaTerminada(payload = {}) {
    const r = rondaActual();
    // completa bazas pendientes
    if (Array.isArray(payload.bazas)) {
      r.bazas = payload.bazas.map((b, i) => normalizarBaza(b, i));
    } else if (Array.isArray(r.bazasEnCurso)) {
      for (const slot of r.bazasEnCurso) {
        if (!slot) continue;
        if (!r.bazas.some((b) => b.n === slot.n)) {
          r.bazas.push({
            n: slot.n,
            jugador: slot.jugador,
            rival: slot.rival,
            ganador: slot.ganador ?? null,
            parda: slot.parda ?? false,
            quienGano: slot.quienGano ?? null
          });
        }
      }
      r.bazas.sort((a, b) => a.n - b.n);
    }
    delete r.bazasEnCurso;
    cerrarRondaActual({
      ronda: payload.ronda ?? r.ronda,
      mano: payload.mano ?? r.mano,
      cartasIniciales: payload.cartasIniciales ?? r.cartasIniciales,
      cantados: payload.cantados ?? r.cantados,
      ganador: payload.ganador ?? payload.quienGano ?? null,
      puntos: payload.puntos ?? payload.puntosGanados ?? 0
    });
  }

  function normalizarBaza(b, i) {
    if (typeof b === 'number' || b === 'parda') {
      return { n: i + 1, jugador: null, rival: null, ganador: b, parda: b === 'parda', quienGano: null };
    }
    const ganador = b.ganador ?? b.quienGano ?? null;
    return {
      n: b.n ?? i + 1,
      jugador: b.jugador ?? b.cartaJugador ?? null,
      rival: b.rival ?? b.cartaRival ?? null,
      ganador,
      parda: ganador === 'parda' || b.parda === true,
      quienGano: ganador === 'parda' ? null : nombreJugador(ganador)
    };
  }

  // Inicia una nueva ronda (p. ej. al repartir).
  function iniciarRonda(datos = {}) {
    actual = {
      ronda: datos.ronda ?? (rondas.length ? rondas[rondas.length - 1].ronda + 1 : 1),
      mano: datos.mano ?? 0,
      rivalNombre: nombre,
      cartasIniciales: datos.cartasIniciales || { jugador: [], rival: [] },
      bazas: [],
      bazasEnCurso: [],
      cantados: [],
      ganador: null,
      puntos: 0
    };
  }

  function lista() {
    return rondas.map((r) => ({ ...r, bazas: r.bazas.map((b) => ({ ...b })), cantados: [...r.cantados] }));
  }

  function conectar() {
    escuchas.push(on('carta_jugada', onCartaJugada));
    escuchas.push(on('baza_resuelta', onBazaResuelta));
    escuchas.push(on('ronda_terminada', onRondaTerminada));
    escuchas.push(on('cantado', onCantado));
    // Compatibilidad con el bus actual del motor.
    escuchas.push(on('motor:reparto', ({ estado } = {}) => {
      if (!estado) return;
      iniciarRonda({
        ronda: estado.ronda,
        mano: estado.mano,
        cartasIniciales: {
          jugador: (estado.cartasIniciales?.[0] || estado.manos?.[0] || []).map(clonarCarta),
          rival: (estado.cartasIniciales?.[1] || estado.manos?.[1] || []).map(clonarCarta)
        }
      });
    }));
  }

  function dispose() {
    for (const quitar of escuchas) quitar();
    escuchas = [];
  }

  return {
    iniciarRonda,
    registrarCartaJugada: onCartaJugada,
    registrarBazaResuelta: onBazaResuelta,
    registrarCantado: onCantado,
    registrarRondaTerminada: onRondaTerminada,
    lista,
    conectar,
    dispose,
    get rondas() { return lista(); },
    get maxRondas() { return maxRondas; }
  };
}

function clonarCarta(c) {
  return c ? { palo: c.palo, valor: c.valor } : null;
}
