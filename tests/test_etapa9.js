import { nuevaPartida, repartir, calcularEnvido, ganadorBaza, aplicarJugada } from '../src/engine/motor.js';
import { obtenerRival } from '../src/data/rivales.js';
import {
  ejecutarHabilidadArcade,
  aplicarSena,
  crearProgreso,
  exportarProgreso,
  importarProgreso
} from '../src/modes/extensiones.js';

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

// 1. Con Arcade ON, el motor devuelve los mismos resultados para la misma mano
const mano = [
  { valor: 7, palo: 'espada' },
  { valor: 6, palo: 'espada' },
  { valor: 1, palo: 'basto' }
];
const envidoAntes = calcularEnvido(mano);
const bazaAntes = ganadorBaza(mano[0], mano[2]);

let st = repartir(nuevaPartida({ objetivo: 30, flor: false }));
st.manos[0] = mano.slice();
st.cartasIniciales[0] = mano.slice();

ejecutarHabilidadArcade(obtenerRival('davoo'), st, { onMensaje: () => {} });
ejecutarHabilidadArcade(obtenerRival('pombero'), st, { onOcultarCarta: () => {} });

const envidoDespues = calcularEnvido(st.manos[0]);
const bazaDespues = ganadorBaza(st.manos[0][0], st.manos[0][2]);
const stJugado = aplicarJugada(st, { tipo: 'JUGAR_CARTA', indice: 0 });

assert(envidoAntes === envidoDespues && bazaAntes === bazaDespues && stJugado.mesa[0].length === 1, 'Con Arcade ON el motor devuelve los mismos resultados');

// 2. Señas
const sena = aplicarSena('guino', 0.5);
assert(Math.abs(sena.probCambio - 0.25) < 1e-9, 'Probabilidad de seña = (1 - percepcion) * 0.5');

// 3. Progreso en memoria (copiar/pegar código)
const prog = crearProgreso();
prog.categoriasVencidas.push('Streamers');
const cod = exportarProgreso(prog);
const imp = importarProgreso(cod);
assert(imp && imp.categoriasVencidas[0] === 'Streamers', 'Exportar e importar código de progreso funciona sin localStorage');

console.log(`RESUMEN ETAPA 9: ${ok} OK, ${fallo} FALLO`);
if (fallo > 0) process.exit(1);
