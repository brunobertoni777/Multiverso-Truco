import {
  nuevaPartida,
  repartir,
  jugadasLegales,
  aplicarJugada,
  FASES
} from '../src/engine/motor.js';
import { obtenerRival } from '../src/data/rivales.js';
import { decidirJugada, crearEstadoIA, actualizarEstadoIA } from '../src/ai/ia.js';
import { crearMemoriaRival, crearEstadoChamuyo } from '../src/ai/viveza.js';
import { MOTOR_3D } from '../src/ui3d/main3d.js';
import { clavesAtlas, claveCarta, crearSistemaTweens } from '../src/ui3d/cartas3d.js';
import { obtenerAjustesCalidad, crearRegistroDisposables } from '../src/ui3d/escena.js';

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

// 1. La capa 3D no duplica reglas: usa las mismas funciones del motor.
assert(
  MOTOR_3D.nuevaPartida === nuevaPartida &&
  MOTOR_3D.repartir === repartir &&
  MOTOR_3D.jugadasLegales === jugadasLegales &&
  MOTOR_3D.aplicarJugada === aplicarJugada &&
  MOTOR_3D.FASES === FASES,
  'La vista 3D reutiliza exactamente las funciones del motor'
);

// 2. Atlas de las 40 cartas + dorso.
const claves = clavesAtlas();
assert(claves.length === 41, `Atlas 3D contiene 40 caras + dorso (${claves.length})`);
assert(claveCarta({ palo: 'espada', valor: 1 }) === 'espada-1', 'Clave de carta 3D estable');
assert(claves.includes('cara-falsa') === false && claves.includes('dorso'), 'El atlas incluye dorso y no inventa palos');

// 3. Calidades Alta/Media/Baja con sombras, antialias y resolución configurables.
const alta = obtenerAjustesCalidad('alta');
const media = obtenerAjustesCalidad('media');
const baja = obtenerAjustesCalidad('baja');
assert(alta.sombras && media.sombras && !baja.sombras, 'Calidad controla las sombras');
assert(alta.antialias && media.antialias && !baja.antialias, 'Calidad controla el antialias');
assert(
  alta.maxPixelRatio > media.maxPixelRatio && media.maxPixelRatio > baja.maxPixelRatio,
  'Calidad controla la resolución del canvas'
);
assert(obtenerAjustesCalidad('inexistente').id === 'alta', 'Calidad inválida cae en Alta');

// 4. Registro de recursos: libera geometrías/texturas una sola vez y sin fugas.
const registro = crearRegistroDisposables();
let liberados = 0;
const recursoA = { dispose: () => { liberados++; } };
const recursoB = { dispose: () => { liberados++; } };
registro.agregar(recursoA);
registro.agregar(recursoA);
registro.agregar(recursoB);
registro.agregar(null);
assert(registro.tamano === 2, 'El registro deduplica recursos compartidos');
registro.disponer();
assert(liberados === 2 && registro.tamano === 0, 'El registro libera geometrías y texturas y se vacía');

// 5. Sistema de tweens propio (repartir / tirar / levantar).
const tweens = crearSistemaTweens();
let avance = 0;
let termino = false;
tweens.agregar({
  duracion: 100,
  actualizar: (p) => { avance = p; },
  alTerminar: () => { termino = true; }
});
tweens.update(50);
assert(avance > 0.4 && avance < 1 && !termino, 'Tween avanza proporcionalmente al tiempo');
tweens.update(60);
assert(avance === 1 && termino && tweens.activos === 0, 'Tween termina y se descarta');

// 6. Partida completa contra la IA con semilla fija.
function conSemilla(semilla, fn) {
  const original = Math.random;
  let s = (semilla >>> 0) || 1;
  Math.random = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  try {
    return fn();
  } finally {
    Math.random = original;
  }
}

function jugarPartidaCompleta(motor, semilla) {
  return conSemilla(semilla, () => {
    const rival = obtenerRival('san_martin');
    let estado = repartir(motor.nuevaPartida({ objetivo: 30, flor: false }));
    let estadoIA = crearEstadoIA();
    const memoria = crearMemoriaRival();
    const chamuyo = crearEstadoChamuyo();
    let guard = 0;

    while (estado.fase !== motor.FASES.FIN_PARTIDA && guard < 900) {
      guard++;
      if (estado.fase === motor.FASES.FIN_RONDA) {
        estado = motor.repartir(estado);
        continue;
      }
      const jugador = estado.fase === motor.FASES.APUESTA_PENDIENTE
        ? estado.apuestaPendiente.a
        : estado.turno;
      const legales = motor.jugadasLegales(estado, jugador);
      if (!legales.length) break;

      let jugada;
      if (jugador === 1) {
        jugada = decidirJugada(estado, 1, rival, {
          ...estadoIA,
          memoria,
          sesgoChamuyo: chamuyo.sesgoActual
        });
      } else {
        jugada = legales.find((j) => j.tipo === 'JUGAR_CARTA') || legales[0];
      }
      const valida = jugada && legales.some((j) =>
        j.tipo === jugada.tipo && (jugada.indice === undefined || j.indice === jugada.indice)
      );
      if (!valida) jugada = legales[0];

      estado = motor.aplicarJugada(estado, jugada);
      estadoIA = actualizarEstadoIA(estadoIA, estado.ultimoEvento, 1);
    }

    return {
      fase: estado.fase,
      ganador: estado.ganadorPartida,
      puntos: estado.puntos.slice(),
      ronda: estado.ronda,
      guard
    };
  });
}

const desde2D = jugarPartidaCompleta(
  { nuevaPartida, repartir, jugadasLegales, aplicarJugada, FASES },
  20261201
);
const desde3D = jugarPartidaCompleta(MOTOR_3D, 20261201);

assert(desde2D.fase === FASES.FIN_PARTIDA, `Partida completa 2D termina (ronda ${desde2D.ronda}, guard ${desde2D.guard})`);
assert(desde3D.fase === FASES.FIN_PARTIDA, `Partida completa 3D termina (ronda ${desde3D.ronda}, guard ${desde3D.guard})`);
assert(
  JSON.stringify(desde2D) === JSON.stringify(desde3D),
  'Misma semilla: el motor devuelve resultados idénticos en 2D y 3D'
);
assert(
  desde3D.ganador === 0 || desde3D.ganador === 1,
  `La partida 3D tiene ganador (${desde3D.ganador}) con ${desde3D.puntos.join('-')}`
);

// 7. Distinta semilla produce otra mano (no hay estado global compartido).
const otra = jugarPartidaCompleta(MOTOR_3D, 999);
assert(
  typeof otra.ronda === 'number' && (otra.ronda !== desde3D.ronda || JSON.stringify(otra.puntos) !== JSON.stringify(desde3D.puntos)),
  'Semilla distinta produce un desarrollo distinto'
);

console.log(`RESUMEN ETAPA 12A: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
