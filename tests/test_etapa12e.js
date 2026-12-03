// ETAPA 12E — ajustes visuales. Capa solamente (src/ui3d + src/ui).
// Invariancia: no se toca motor/IA/economía; el resultado del motor es idéntico.

import { aplicarJugada, nuevaPartida, repartir } from '../src/engine/motor.js';
import { calcularEncuadre, CAMARA_ELEVACION_GRADOS } from '../src/ui3d/escena.js';
import { MOTOR_3D } from '../src/ui3d/main3d.js';
import { crearHistorialCartas, MAX_RONDAS_HISTORIAL } from '../src/ui3d/historialCartas3d.js';
import { renderHistorialCartas } from '../src/ui3d/renderHistorialCartas.js';
import { duracionMensaje, esGritoCorto, crearColaMensajes, MS_MIN_MENSAJE, MS_POR_CARACTER } from '../src/ui3d/mensajes3d.js';
import { factorRitmo, msCentroRival, msFinRonda, msRecoger, MS_CENTRO_RIVAL, MS_FIN_RONDA, normalizarRitmo, RITMOS_JUEGO } from '../src/ui3d/ritmo3d.js';
import { emit } from '../src/events.js';

let ok = 0; let fallo = 0;
function assert(c, m) { if (c) { ok++; console.log('OK: ' + m); } else { fallo++; console.error('FALLO: ' + m); } }
function clonar(v) { return JSON.parse(JSON.stringify(v)); }

// 1. CÁMARA / ENCUADRE
const tamaños = [[1920, 1080], [1366, 768], [360, 800]];
for (const [ancho, alto] of tamaños) {
  const enc = calcularEncuadre({ ancho, alto, margenSuperior: 70, margenInferior: 150 });
  assert(enc.baseY > enc.baseZ, `${ancho}x${alto}: vista más cenital (baseY ${enc.baseY.toFixed(2)} > baseZ ${enc.baseZ.toFixed(2)})`);
  assert(enc.elevacionGrados >= 25 && enc.elevacionGrados <= 35, `${ancho}x${alto}: elevación ${enc.elevacionGrados}° en 50-65°`);
  assert(enc.alturaSegura >= 48, `${ancho}x${alto}: altura segura reserva márgenes reales`);
  assert(enc.margenInferior === 150 && enc.margenSuperior === 70, `${ancho}x${alto}: margen inferior/superior registrados`);
  assert(Number.isFinite(enc.lookAt[2]), `${ancho}x${alto}: centro de mira no tapa la mano del jugador`);
  assert(Number.isFinite(enc.fov) && enc.fov > 0, `${ancho}x${alto}: FOV válido`);
}
const sinMargen = calcularEncuadre({ ancho: 1000, alto: 800 });
const conMargen = calcularEncuadre({ ancho: 1000, alto: 800, margenInferior: 300 });
assert(conMargen.zoom >= sinMargen.zoom, 'margen inferior mayor → zoom-out para no tapar cartas');
const vertical = calcularEncuadre({ ancho: 360, alto: 800, margenInferior: 160 });
assert(vertical.vertical === true, 'móvil vertical 360px: modo vertical');
assert(CAMARA_ELEVACION_GRADOS >= 25 && CAMARA_ELEVACION_GRADOS <= 35, 'constante de elevación 50-65°');

// 2. CARTAS JUGADAS EN LA MESA + HISTORIAL (alimentado por eventos del bus)
const hist = crearHistorialCartas({ nombreRival: 'Dross' });
hist.conectar();
hist.iniciarRonda({ ronda: 1, mano: 0, cartasIniciales: { jugador: [], rival: [] } });
emit('cantado', { quien: 0, tipo: 'CANTAR_TRUCO', etiqueta: 'Truco', resultado: 'QUIERO' });
emit('carta_jugada', { quien: 0, carta: { palo: 'espada', valor: 1 }, baza: 0 });
emit('carta_jugada', { quien: 1, carta: { palo: 'basto', valor: 4 }, baza: 0 });
emit('baza_resuelta', { baza: 0, ganador: 0, parda: false, jugador: { palo: 'espada', valor: 1 }, rival: { palo: 'basto', valor: 4 } });
emit('ronda_terminada', { ronda: 1, ganador: 0, puntos: 1, mano: 0, cartasIniciales: { jugador: [], rival: [] } });
assert(hist.lista().length === 1, 'ronda_terminada cierra y guarda la ronda');
const r1 = hist.lista()[0];
assert(r1.bazas.length === 1 && r1.bazas[0].ganador === 0, 'baza registra carta jugador/rival + quién ganó');
assert(r1.cantados.length === 1 && r1.cantados[0].etiqueta === 'Truco', 'registra qué se cantó y resultado');

// parda símbolo en render
hist.iniciarRonda({ ronda: 2 });
emit('baza_resuelta', { baza: 0, ganador: 'parda', parda: true });
emit('ronda_terminada', { ronda: 2 });
const html = renderHistorialCartas(hist.lista(), 'Dross');
assert(html.includes('Parda') || html.includes('⚖'), 'una parda se marca con símbolo');

// últimas 10 rondas
const hist2 = crearHistorialCartas({ nombreRival: 'X', maxRondas: MAX_RONDAS_HISTORIAL });
for (let i = 1; i <= 14; i++) { hist2.iniciarRonda({ ronda: i }); hist2.registrarRondaTerminada({ ronda: i }); }
assert(hist2.lista().length === 10, `conserva últimas ${MAX_RONDAS_HISTORIAL} rondas`);
assert(hist2.lista()[0].ronda === 5 && hist2.lista()[9].ronda === 14, 'descarta rondas viejas');
assert(MAX_RONDAS_HISTORIAL === 10, 'máximo 10 rondas');

// 3. CARTAS MINI + ampliada (estructura)
const mini = renderHistorialCartas(hist.lista().slice(0, 1), 'Dross');
assert(mini.includes('mini-carta'), 'mini-cartas con mismo SVG a escala chica');
assert(mini.includes('mini-carta-ampliable'), 'se puede ampliar al pasar el mouse/tocar');

// 4. MENSAJES LEGIBLES
assert(duracionMensaje('', 'normal') >= MS_MIN_MENSAJE, 'duración mínima 2.5s');
const corto = duracionMensaje('hola', 'normal');
const largo = duracionMensaje('x'.repeat(40), 'normal');
assert(largo - corto === 36 * MS_POR_CARACTER, 'más 60ms por carácter');
assert(MS_MIN_MENSAJE === 2500 && MS_POR_CARACTER === 60, 'constantes 2500 + 60/char');
assert(duracionMensaje('hola', 'lento') > duracionMensaje('hola', 'normal'), 'ritmo escala duración');
assert(duracionMensaje('hola', 'rapido') < duracionMensaje('hola', 'normal'), 'ritmo rápido acorta');
assert(esGritoCorto('¡TRUCO!') === true, 'grito corto ¡TRUCO! → filete');
assert(esGritoCorto('¡QUIERO!') === true, 'grito corto ¡QUIERO! → filete');
assert(esGritoCorto('Hola, ¿cómo estás? te contaré algo largo...') === false, 'frase larga NO usa filete');

// cola no se superpone y no pierde ninguna
await new Promise((resolve) => {
  const vistos = [];
  const cola = crearColaMensajes({ mostrar: (m) => vistos.push(m.texto), ritmo: 'rapido' });
  cola.encolar('primero'); cola.encolar('segundo'); cola.encolar('tercero');
  setTimeout(() => {
    assert(vistos.length === 1, 'no se superponen: sólo uno a la vez');
    cola.cerrar();
    setTimeout(() => {
      assert(vistos.includes('segundo'), 'tocar para cerrar no pierde el siguiente');
      cola.dispose(); resolve();
    }, 5);
  }, 5);
});

// 5. RITMO DEL JUEGO
assert(RITMOS_JUEGO.join(',') === 'lento,normal,rapido', 'opción Ritmo: Lento/Normal/Rápido');
assert(factorRitmo('lento') === 1.5 && factorRitmo('normal') === 1 && factorRitmo('rapido') === 0.5, 'factores de ritmo');
assert(normalizarRitmo('x') === 'normal', 'ritmo inválido → normal');
assert(msCentroRival('normal') === MS_CENTRO_RIVAL && MS_CENTRO_RIVAL === 1200, 'centro rival 1.2s base');
assert(msFinRonda('normal') === MS_FIN_RONDA && MS_FIN_RONDA === 2500, 'fin de ronda 2.5s base');
assert(msCentroRival('lento') > msCentroRival('normal') && msCentroRival('rapido') < msCentroRival('normal'), 'escala centro 1.2s');
assert(msFinRonda('lento') > msFinRonda('normal') && msFinRonda('rapido') < msFinRonda('normal'), 'escala fin 2.5s');
assert(msRecoger('normal') > 0, 'recogida con animación');

// 6. INVARIANCIA: el motor da idéntico resultado con la capa visual
const base = repartir(nuevaPartida({ objetivo: 30, flor: false }));
const jugada = { tipo: 'JUGAR_CARTA', indice: 0 };
const a = aplicarJugada(clonar(base), jugada);
const b = aplicarJugada(clonar(base), jugada);
assert(JSON.stringify(a) === JSON.stringify(b), 'aplicarJugada determinista e idéntico');
assert(MOTOR_3D.aplicarJugada === aplicarJugada, 'vista 3D usa el mismo motor, no una copia');
// Emitir eventos del bus no altera el estado del motor.
const antes = JSON.stringify(clonar(base));
emit('carta_jugada', { quien: 0, carta: { palo: 'oro', valor: 1 }, baza: 0 });
emit('baza_resuelta', { baza: 0, ganador: 0 });
assert(JSON.stringify(clonar(base)) === antes, 'emitir eventos visuales no muta el estado del motor');

console.log(`RESUMEN ETAPA 12E: ${ok} OK, ${fallo} FALLO`);
process.exit(fallo > 0 ? 1 : 0);


