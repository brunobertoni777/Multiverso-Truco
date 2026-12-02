import { nuevaPartida, repartir, calcularEnvido, ganadorBaza } from '../src/engine/motor.js';
import { obtenerEfectosNivel, arrastrarTextoChamuyo } from '../src/effects/borrachera.js';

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

// 1. Cada nivel activa exactamente su conjunto de efectos
const e0 = obtenerEfectosNivel(0);
assert(!e0.tinteCalido && e0.blurPx === 0 && e0.temporizadorSeg === 0, 'Nivel 0 Sobrio sin efectos');

const e2 = obtenerEfectosNivel(2);
assert(e2.tinteCalido && e2.bonusChamuyo === 0.10 && e2.balanceoCartasDeg === 0, 'Nivel 1-2 Alegre con tinte y bonus +10%');

const e4 = obtenerEfectosNivel(4);
assert(e4.balanceoCartasDeg === 1 && e4.bonusChamuyo === 0 && e4.chamuyoArrastrado === 'leve', 'Nivel 3-4 Entonado con balanceo y chamuyo arrastrado');

const e5 = obtenerEfectosNivel(5);
const e6 = obtenerEfectosNivel(6);
assert(e5.dobleVision && e5.blurPx === 1 && e5.temporizadorSeg === 14 && e6.temporizadorSeg === 10, 'Nivel 5-6 Pasado con doble visión, blur 1px y timer 14s/10s');

const e7 = obtenerEfectosNivel(7);
const e8 = obtenerEfectosNivel(8);
assert(e7.blurPx === 2 && e7.cafeGratisMozo && e7.temporizadorSeg === 7 && e8.temporizadorSeg === 5, 'Nivel 7-8 Hecho pelota con blur 2px, café y timer 7s/5s');

// 2. prefers-reduced-motion sin oscilación ni doble visión
const eRed = obtenerEfectosNivel(8, { reducedMotion: true });
assert(eRed.oscilacionMesaDeg === 0 && eRed.balanceoCartasDeg === 0 && !eRed.dobleVision && eRed.tinteCalido, 'prefers-reduced-motion desactiva oscilación y doble visión');

// 3. Toggle de tiempo apagado -> sin temporizador
const eNoTiempo = obtenerEfectosNivel(8, { efectosTiempo: false });
assert(eNoTiempo.temporizadorSeg === 0, 'Con toggle de tiempo apagado no hay temporizador');

// 4. Invariancia del motor en todos los niveles 0..8
const mano = [
  { valor: 7, palo: 'espada' },
  { valor: 6, palo: 'espada' },
  { valor: 1, palo: 'espada' }
];
const refEnvido = calcularEnvido(mano);
const refBaza = ganadorBaza(mano[2], mano[0]);
let invariante = true;
for (let n = 0; n <= 8; n++) {
  obtenerEfectosNivel(n);
  if (calcularEnvido(mano) !== refEnvido || ganadorBaza(mano[2], mano[0]) !== refBaza) {
    invariante = false;
  }
}
assert(invariante, 'El motor devuelve resultados idénticos en todos los niveles 0..8');

console.log(`RESUMEN ETAPA 11B: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
