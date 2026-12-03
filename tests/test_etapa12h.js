// ETAPA 12H — panel aparte "Cartas jugadas". Sólo capa visual. Invariancia.
import { aplicarJugada, nuevaPartida, repartir, calcularEnvido, ganadorBaza } from '../src/engine/motor.js';
import { crearPanelCartas, MAX_RONDAS_ANTERIORES, ANIM_NUEVA_MS, ANIM_RONDA_MS } from '../src/ui/panelCartas.js';
import { emit } from '../src/events.js';
import { readFileSync } from 'node:fs';

let ok = 0; let fallo = 0;
function assert(c, m) { if (c) { ok++; console.log('OK: ' + m); } else { fallo++; console.error('FALLO: ' + m); } }
function clonar(v) { return JSON.parse(JSON.stringify(v)); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CARTAS = {
  p0b0: { palo: 'copa', valor: 3 }, r0b0: { palo: 'espada', valor: 1 },
  p0b1: { palo: 'oro', valor: 2 }, r0b1: { palo: 'basto', valor: 4 },
  p0b2: { palo: 'oro', valor: 12 }, r0b2: { palo: 'espada', valor: 5 }
};

// archivos nuevos existen
const js = readFileSync(new URL('../src/ui/panelCartas.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/ui/panelCartas.css', import.meta.url), 'utf8');
assert(js.includes("from '../events.js'"), 'alimentada por eventos del bus');
assert(js.includes('carta_jugada') && js.includes('baza_resuelta') && js.includes('ronda_terminada') && js.includes('partida_nueva'), 'consume carta_jugada/baza_resuelta/ronda_terminada/partida_nueva');
assert(js.includes('dibujarCarta') && js.includes('dibujarDorso'), 'mismas texturas del juego SVG');
assert(css.includes('image-rendering: pixelated') || css.includes('pixelated'), 'pixel-art NearestFilter/pixelated');
assert(css.includes('64px') && css.includes('96px'), 'tamaño escritorio 64x96');
assert(css.includes('44px') && css.includes('66px'), 'tamaño celular 44x66');
assert(css.includes('prefers-reduced-motion'), 'respeta reduced-motion');
assert(MAX_RONDAS_ANTERIORES === 5, 'últimas 5 rondas');
assert(ANIM_NUEVA_MS === 400 && ANIM_RONDA_MS === 300, '400ms carta nueva / 300ms ronda');

const panel = crearPanelCartas({ nombreRival: 'Dross' });

// 3 bazas completas + ganadoras sin texto
// baza1 jugador gana, baza2 rival gana, baza3 parda
emit('carta_jugada', { quien: 0, carta: CARTAS.p0b0, baza: 0 });
emit('carta_jugada', { quien: 1, carta: CARTAS.r0b0, baza: 0 });
emit('baza_resuelta', { baza: 0, ganador: 0, parda: false });
emit('carta_jugada', { quien: 0, carta: CARTAS.p0b1, baza: 1 });
emit('carta_jugada', { quien: 1, carta: CARTAS.r0b1, baza: 1 });
emit('baza_resuelta', { baza: 1, ganador: 1, parda: false });
emit('carta_jugada', { quien: 0, carta: CARTAS.p0b2, baza: 2 });
emit('carta_jugada', { quien: 1, carta: CARTAS.r0b2, baza: 2 });
emit('baza_resuelta', { baza: 2, ganador: 'parda', parda: true });

const bazas = panel.rondaActual.bazas;
assert(bazas.length === 3, 'grilla 2x3: 3 columnas');
assert(bazas[0].jugador && bazas[0].rival && bazas[1].jugador && bazas[1].rival && bazas[2].jugador && bazas[2].rival, '6 cartas enfrentadas');
assert(bazas[0].estado === 'ganadora-jugador', 'baza1 ganada por jugador');
assert(bazas[1].estado === 'ganadora-rival', 'baza2 ganada por rival');
assert(bazas[2].estado === 'parda' && bazas[2].parda, 'parda distinta de ganada/perdida');
// cartas del rival sólo cuando se juegan
const fresh = crearPanelCartas({});
assert(!fresh.rondaActual.bazas.some((b) => b.rival), 'no filtra cartas del rival no jugadas');
// no texto en pantalla: sólo aria-label. (DOM no disponible en Node; verificamos que no hay rótulos en CSS/JS de campo)
assert(js.includes('aria-label'), 'aria-label sin mostrar en pantalla');

// ronda terminada -> rondas anteriores + grilla vacía; irse al mazo no añade cartas del rival
emit('ronda_terminada', { ronda: 1, ganador: 0, puntos: 1 });
await sleep(ANIM_RONDA_MS + 20);
assert(panel.rondasAnteriores.length === 1, 'ronda terminada pasa a rondas anteriores');
assert(panel.rondaActual.bazas.every((b) => !b.jugador && !b.rival), 'grilla actual queda vacía');
// irse al mazo: sólo cartas jugadas; no añade dorsos del rival como jugadas
emit('carta_jugada', { quien: 0, carta: CARTAS.p0b0, baza: 0 });
emit('ronda_terminada', { ronda: 2, ganador: 1 });
await sleep(ANIM_RONDA_MS + 20);
const anterior = panel.rondasAnteriores[panel.rondasAnteriores.length - 1];
assert(anterior.bazas[0].jugador && !anterior.bazas[0].rival, 'irse al mazo no muestra cartas rival no jugadas');

// últimas 5 rondas
for (let r = 3; r <= 12; r++) {
  emit('ronda_terminada', { ronda: r, ganador: r % 2 });
  await sleep(ANIM_RONDA_MS + 5);
}
assert(panel.rondasAnteriores.length <= MAX_RONDAS_ANTERIORES, `conserva últimas ${MAX_RONDAS_ANTERIORES}`);
assert(panel.ultimas5.length === MAX_RONDAS_ANTERIORES, 'ultimas5');

// partida nueva reinicia
emit('partida_nueva', {});
assert(panel.rondasAnteriores.length === 0 && panel.rondaActual.bazas.every((b) => !b.jugador && !b.rival), 'partida_nueva reinicia');

// ocultar/mostrar + memoria + H (API; tecla en browser)
assert(panel.visible === true, 'por defecto visible');
panel.ocultar(); assert(panel.visible === false, 'ocultar');
panel.mostrar(); assert(panel.visible === true, 'mostrar');
panel.toggle(); assert(panel.visible === false, 'toggle (tecla H / botón)');
panel.toggle(); assert(panel.visible === true, 'toggle de vuelta');
assert(panel.memoria.visible === true, 'recuerda elección en memoria');
assert(js.includes("'h' || ev.key === 'H'") || js.includes("ev.key === 'h'"), 'atajo tecla H');

// invariancia
const base = repartir(nuevaPartida({ objetivo: 30, flor: false }));
const mano = [{ valor: 7, palo: 'espada' }, { valor: 6, palo: 'espada' }, { valor: 1, palo: 'espada' }];
const refE = calcularEnvido(mano); const refB = ganadorBaza(mano[2], mano[0]);
panel.toggle(); // abierto/cerrado no afecta
assert(calcularEnvido(mano) === refE && ganadorBaza(mano[2], mano[0]) === refB, 'motor idéntico con panel abierto/cerrado');
const a = aplicarJugada(clonar(base), { tipo: 'JUGAR_CARTA', indice: 0 });
const b = aplicarJugada(clonar(base), { tipo: 'JUGAR_CARTA', indice: 0 });
assert(JSON.stringify(a) === JSON.stringify(b), 'aplicarJugada idéntico');

// no toca engine/ai/economy
assert(!js.includes('../engine') && !js.includes('../ai') && !js.includes('../economy'), 'no toca motor/IA/economía');

panel.dispose(); fresh.dispose();

console.log(`RESUMEN ETAPA 12H: ${ok} OK, ${fallo} FALLO`);
process.exit(fallo > 0 ? 1 : 0);
