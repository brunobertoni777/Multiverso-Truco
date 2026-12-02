import { nuevaPartida, repartir, aplicarJugada } from '../src/engine/motor.js';
import { obtenerRival } from '../src/data/rivales.js';
import { decidirJugada } from '../src/ai/ia.js';
import {
  crearMemoriaRival,
  calcularReputacion,
  registrarRevelacion,
  crearEstadoChamuyo,
  usarChamuyo,
  CHAMUYOS
} from '../src/ai/viveza.js';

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

// 1. Misma mano, distinta reputación -> distinta probabilidad de pagar envido
const rival = obtenerRival('pinarello');
let st = repartir(nuevaPartida({ objetivo: 30, flor: false }));
st.cartasIniciales[1] = [
  { valor: 4, palo: 'espada' },
  { valor: 5, palo: 'basto' },
  { valor: 10, palo: 'oro' }
]; // 5 de envido (mano floja para envido)
st = aplicarJugada(st, { tipo: 'CANTAR_ENVIDO' });

const memConfiable = { mentirasTuyasDescubiertas: 0, mentirasTuyasSospechadas: 0, vecesQueTeCreyo: 3, rachaDeVerdades: 5 };
const memMentiroso = { mentirasTuyasDescubiertas: 4, mentirasTuyasSospechadas: 2, vecesQueTeCreyo: 0, rachaDeVerdades: 0 };

let pagosConfiable = 0;
let pagosMentiroso = 0;
const N = 300;
for (let i = 0; i < N; i++) {
  const j1 = decidirJugada(st, 1, rival, { tilteado: 0, memoria: memConfiable });
  if (j1.tipo === 'QUIERO') pagosConfiable++;
  const j2 = decidirJugada(st, 1, rival, { tilteado: 0, memoria: memMentiroso });
  if (j2.tipo === 'QUIERO') pagosMentiroso++;
}

assert(
  pagosMentiroso > pagosConfiable,
  `Con mayor reputación de mentiroso paga más el envido (${pagosMentiroso}/${N} vs ${pagosConfiable}/${N})`
);

// 2. Chamuyo 1 vez por ronda
let ch = crearEstadoChamuyo();
const r1 = usarChamuyo(ch, CHAMUYOS[0].id, 0.5);
assert(r1.ok === true, 'Primer uso de chamuyo en la ronda permitido');
const r2 = usarChamuyo(r1.estado, CHAMUYOS[0].id, 0.5);
assert(r2.ok === false, 'Segundo uso del mismo chamuyo en la ronda bloqueado');

// 3. Revelación y reputación
let mem = crearMemoriaRival();
const repInicial = calcularReputacion(mem);
mem = registrarRevelacion(mem, { mintio: true, cartasVisibles: false, creyo: true });
assert(mem.mentirasTuyasSospechadas === 1 && mem.mentirasTuyasDescubiertas === 0, 'Mentira oculta suma a sospechadas');
mem = registrarRevelacion(mem, { mintio: true, cartasVisibles: true, creyo: false });
assert(mem.mentirasTuyasDescubiertas === 1 && calcularReputacion(mem) > repInicial, 'Mentira descubierta sube reputación');

console.log(`RESUMEN ETAPA 3: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
