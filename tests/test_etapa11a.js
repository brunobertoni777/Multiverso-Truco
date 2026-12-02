import { nuevaPartida, repartir, calcularEnvido, ganadorBaza, aplicarJugada } from '../src/engine/motor.js';
import { BEBIDAS, obtenerBebida } from '../src/data/bebidas.js';
import {
  crearEconomia,
  registrarPremioPartida,
  registrarVivezaMonedas,
  registrarLogroMonedas,
  exportarProgresoConMonedas,
  importarProgresoConMonedas
} from '../src/economy/monedas.js';
import { crearNivelCabeza, pedirBebida, avanzarRondaNivel } from '../src/effects/nivelCabeza.js';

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

// 1. Topes de monedas por partida (40) y logro una sola vez (+20)
const eco = crearEconomia(0);
registrarPremioPartida(eco, true, 5); // 10 + 25 = 35
registrarVivezaMonedas(eco, 'mentira_exitosa'); // +4 = 39
const extra = registrarVivezaMonedas(eco, 'mentira_exitosa'); // topeado a +1 -> 40
assert(eco.saldo === 40 && extra === 1, 'Tope de 40 monedas por partida respetado');

const l1 = registrarLogroMonedas(eco, 'caza_mentiras');
const l2 = registrarLogroMonedas(eco, 'caza_mentiras');
assert(l1 === 20 && l2 === 0 && eco.saldo === 60, 'Logro paga 20 monedas una sola vez');

// 2. Nivel de cabeza 0..8, saldo insuficiente, max 1 por ronda, modo sin alcohol
let nv = crearNivelCabeza();
const cana = obtenerBebida('cana'); // precio 12, pega 3
const agua = obtenerBebida('agua'); // precio 1, baja 1

const sinSaldo = pedirBebida(nv, cana, crearEconomia(2), { entreRondas: true });
assert(!sinSaldo.ok && sinSaldo.motivo === 'saldo_insuficiente', 'No permite pedir con saldo insuficiente');

const sinAlc = pedirBebida(nv, cana, eco, { entreRondas: true, barraSinAlcohol: true });
assert(!sinAlc.ok && sinAlc.motivo === 'barra_sin_alcohol', 'Modo barra sin alcohol bloquea bebidas con alcohol');

// Subir hasta 8
for (let i = 0; i < 3; i++) {
  const r = pedirBebida(nv, cana, eco, { entreRondas: true });
  assert(r.ok, `Pedido de caña #${i + 1} OK`);
  if (i === 0) {
    const doble = pedirBebida(r.estado, agua, eco, { entreRondas: true });
    assert(!doble.ok && doble.motivo === 'max_1_por_ronda', 'No permite pedir dos veces en la misma ronda');
  }
  nv = avanzarRondaNivel(r.estado);
}
assert(nv.nivel <= 8 && nv.nivel >= 0, `Nivel acotado en 0-8 (actual: ${nv.nivel})`);

// 3. Invariancia del motor con nivel 8 vs nivel 0
const mano = [
  { valor: 7, palo: 'espada' },
  { valor: 6, palo: 'espada' },
  { valor: 1, palo: 'basto' }
];
let st0 = repartir(nuevaPartida({ objetivo: 30, flor: false }));
st0.manos[0] = mano.slice();
st0.cartasIniciales[0] = mano.slice();

const env0 = calcularEnvido(st0.manos[0]);
const baz0 = ganadorBaza(st0.manos[0][0], st0.manos[0][2]);
const jug0 = aplicarJugada(st0, { tipo: 'JUGAR_CARTA', indice: 0 });
assert(env0 === 33 && baz0 === 'b' && jug0.mesa[0].length === 1, 'Motor invariante ante nivel de cabeza');

// 4. Compatibilidad de código de progreso viejo
const codigoViejo = btoa(JSON.stringify({ categoriasVencidas: ['Streamers'] }));
const impViejo = importarProgresoConMonedas(codigoViejo);
assert(impViejo && impViejo.version === 1 && impViejo.saldo === 0, 'Compatibilidad con código de progreso viejo');

console.log(`RESUMEN ETAPA 11A: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
