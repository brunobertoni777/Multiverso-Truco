import { emit } from '../src/events.js';
import { calcularEnvido, ganadorBaza } from '../src/engine/motor.js';
import { elegirEscenarioConVariante } from '../src/data/escenariosBodegon.js';
import { MOZO, crearEstadoBodegon, suscribirBodegonBus } from '../src/modes/bodegon.js';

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

// 1. Hub aparece al terminar partida y en Copa entre categorías
const est = crearEstadoBodegon();
let hubActivado = 0;
const unsub = suscribirBodegonBus(est, { onHub: () => { hubActivado++; } });

emit('partida_terminada', { gano: true });
assert(est.hubVisible === true && !est.entreRondas && hubActivado === 1, 'Hub aparece al terminar partida');

est.hubVisible = false;
emit('copa:categoria_ganada', { categoria: 'Streamers' });
assert(est.hubVisible === true && hubActivado === 2, 'Hub aparece en Copa entre categorías');

// 2. Barra solo accesible entre rondas
emit('ronda_terminada', {});
assert(est.entreRondas === true, 'Barra accesible entre rondas tras ronda_terminada');
unsub();

// 3. Variante bodegón se activa según probabilidad y no altera el motor
let variantes = 0;
for (let i = 0; i < 400; i++) {
  const res = elegirEscenarioConVariante('cordillera', 'san_martin', 0.25);
  if (res.esVarianteBodegon && res.escenarioId === 'bodegon') variantes++;
}
assert(variantes > 50 && variantes < 150, `Variante bodegón se activa ~25% (${variantes}/400)`);

const mano = [{ valor: 7, palo: 'espada' }, { valor: 6, palo: 'espada' }, { valor: 4, palo: 'oro' }];
assert(calcularEnvido(mano) === 33 && ganadorBaza(mano[0], mano[2]) === 'a', 'Variante bodegón no cambia resultados del motor');

// 4. Don Casimiro tiene mínimo 12 líneas originales
const totalFrases = Object.values(MOZO.frases).reduce((acc, arr) => acc + arr.length, 0);
assert(totalFrases >= 12, `Don Casimiro tiene ${totalFrases} líneas (>= 12)`);

console.log(`RESUMEN ETAPA 11C: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
