import { nuevaPartida, repartir, aplicarJugada, FASES } from '../src/engine/motor.js';
import { RIVALES, obtenerRival } from '../src/data/rivales.js';
import { decidirJugada, crearEstadoIA, actualizarEstadoIA, obtenerDelay } from '../src/ai/ia.js';

const RIVAL_NEUTRO = {
  id: 'neutro',
  nombre: 'Neutro',
  delayMin: 600,
  delayMax: 1400,
  params: {
    agresividad: 0.5,
    mentiraEnvido: 0.5,
    mentiraTruco: 0.5,
    aceptaTruco: 0.5,
    irseAlMazo: 0.3,
    impredecibilidad: 0.3,
    lecturaMesa: 0.5,
    percepcion: 0.5,
    ingenuidad: 0.4,
    tilt: 0.4
  }
};

let ok = 0;
let fallo = 0;

function assert(cond, msg) {
  if (cond) {
    ok++;
    console.log(`OK: ${msg}`);
  } else {
    fallo++;
    console.error(`FALLO: ${msg}`);
  }
}

function simularPartidas(rival, cantidad = 200) {
  let cantosTruco = 0;
  let cantosEnvido = 0;

  for (let i = 0; i < cantidad; i++) {
    let g = nuevaPartida({ objetivo: 30, flor: i % 4 === 0 });
    let ia0 = crearEstadoIA();
    let ia1 = crearEstadoIA();
    let guard = 0;

    while (g.fase !== FASES.FIN_PARTIDA && guard < 600) {
      guard++;
      if (g.fase === FASES.REPARTO || g.fase === FASES.FIN_RONDA) {
        g = repartir(g);
        ia0 = actualizarEstadoIA(ia0, g.ultimoEvento, 0);
        ia1 = actualizarEstadoIA(ia1, g.ultimoEvento, 1);
      } else {
        const jug = g.fase === FASES.APUESTA_PENDIENTE ? g.apuestaPendiente.a : g.turno;
        const perfil = jug === 0 ? rival : RIVAL_NEUTRO;
        const estIA = jug === 0 ? ia0 : ia1;
        const jugada = decidirJugada(g, jug, perfil, estIA);
        if (jug === 0 && jugada) {
          if (jugada.tipo === 'CANTAR_TRUCO') cantosTruco++;
          if (jugada.tipo === 'CANTAR_ENVIDO') cantosEnvido++;
        }
        g = aplicarJugada(g, jugada);
        ia0 = actualizarEstadoIA(ia0, g.ultimoEvento, 0);
        ia1 = actualizarEstadoIA(ia1, g.ultimoEvento, 1);
      }
    }
    if (g.fase !== FASES.FIN_PARTIDA) {
      throw new Error(`Bloqueo en partida ${i} con ${rival.nombre}`);
    }
  }
  return { cantosTruco, cantosEnvido };
}

assert(RIVALES.length === 14, 'Existen los 14 rivales');
const spreen = obtenerRival('spreen');
const delaySpreen = obtenerDelay(spreen);
assert(delaySpreen >= 200 && delaySpreen <= 400, `Delay de Spreen en rango 200-400 ms (${delaySpreen} ms)`);

const stats = {};
let todosSinBloqueo = true;
for (const rival of RIVALES) {
  try {
    stats[rival.id] = simularPartidas(rival, 200);
  } catch (e) {
    todosSinBloqueo = false;
    console.error(e.message);
  }
}
assert(todosSinBloqueo, '200 partidas IA vs IA por cada uno de los 14 rivales sin bloqueos');
assert(
  stats.sarmiento.cantosTruco > stats.san_martin.cantosTruco,
  `Sarmiento canta más Truco (${stats.sarmiento.cantosTruco}) que San Martín (${stats.san_martin.cantosTruco})`
);
assert(
  stats.guemes.cantosEnvido > stats.san_martin.cantosEnvido,
  `Güemes canta más Envido (${stats.guemes.cantosEnvido}) que San Martín (${stats.san_martin.cantosEnvido})`
);

console.log(`RESUMEN ETAPA 2: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
