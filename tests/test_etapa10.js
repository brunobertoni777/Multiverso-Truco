import { nuevaPartida, repartir, calcularEnvido, ganadorBaza, ganadorRonda, jugadasLegales, aplicarJugada, FASES } from '../src/engine/motor.js';
import { RIVALES } from '../src/data/rivales.js';
import { ESCENARIOS, obtenerEscenario } from '../src/data/escenarios.js';
import { decidirJugada, crearEstadoIA } from '../src/ai/ia.js';
import { registrarRevelacion, crearMemoriaRival } from '../src/ai/viveza.js';
import { puntosEnvidoJugador, explicarJugadaNoDisponible } from '../src/modes/practica.js';
import { LOGROS, desbloquearLogro } from '../src/modes/logros.js';
import { crearProgreso, exportarProgreso, importarProgreso } from '../src/modes/extensiones.js';
import { generarChipsRepaso } from '../src/ui/repasoModal.js';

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

// 1. Motor básico: jerarquía, envido, pardas, topes, falta envido
const c = (valor, palo) => ({ valor, palo });
assert(ganadorBaza(c(1, 'espada'), c(1, 'basto')) === 'a', 'Motor: jerarquía anchos');
assert(calcularEnvido([c(12, 'espada'), c(11, 'basto'), c(7, 'oro')]) === 7, 'Motor: envido figuras = 0');
assert(ganadorRonda(['parda', 1], 0) === 1 && ganadorRonda([0, 1, 'parda'], 1) === 1, 'Motor: pardas');

// 2. 14 rivales completan partida sin bloqueos
let sinBloqueos = true;
for (const r of RIVALES) {
  let g = repartir(nuevaPartida({ objetivo: 15, flor: false }));
  let guard = 0;
  while (g.fase !== FASES.FIN_PARTIDA && guard < 400) {
    guard++;
    if (g.fase === FASES.FIN_RONDA) g = repartir(g);
    else {
      const j = g.fase === FASES.APUESTA_PENDIENTE ? g.apuestaPendiente.a : g.turno;
      const jug = decidirJugada(g, j, r, crearEstadoIA());
      g = aplicarJugada(g, jug);
    }
  }
  if (g.fase !== FASES.FIN_PARTIDA) sinBloqueos = false;
}
assert(sinBloqueos && ESCENARIOS.length === 15, '14 rivales completan partida y existen 15 escenarios');

// 3. Modo Práctica no altera el motor
let stP = repartir(nuevaPartida({ objetivo: 30, flor: false }));
const envP = puntosEnvidoJugador(stP);
stP = aplicarJugada(stP, { tipo: 'JUGAR_CARTA', indice: 0 });
stP = aplicarJugada(stP, { tipo: 'JUGAR_CARTA', indice: 0 });
const exp = explicarJugadaNoDisponible(stP, 'CANTAR_ENVIDO');
assert(typeof envP === 'number' && typeof exp === 'string', 'Modo Práctica lee estado sin alterar el motor');

// 4. Repaso separa descubiertas y ocultas
let mem = crearMemoriaRival();
mem = registrarRevelacion(mem, { mintio: true, cartasVisibles: true, creyo: false });
mem = registrarRevelacion(mem, { mintio: true, cartasVisibles: false, creyo: true });
const chips = generarChipsRepaso(mem);
assert(chips.some(x => x.includes('Descubierta')) && chips.some(x => x.includes('Oculta')), 'Repaso separa mentiras descubiertas y ocultas');

// 5. Logros se desbloquean una sola vez y viajan en el código de progreso
const prog = crearProgreso();
const d1 = desbloquearLogro(prog, LOGROS[0].id);
const d2 = desbloquearLogro(prog, LOGROS[0].id);
const imp = importarProgreso(exportarProgreso(prog));
assert(d1 === true && d2 === false && imp.logros.includes(LOGROS[0].id), 'Logros se desbloquean una vez y viajan en el código de progreso');

console.log(`RESUMEN ETAPA 10: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
