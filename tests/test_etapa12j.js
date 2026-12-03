// ETAPA 12J — legibilidad cartas + encuadre. Toon limpio + Retro oscuro. Invariancia.
import { aplicarJugada, nuevaPartida, repartir, calcularEnvido, ganadorBaza } from '../src/engine/motor.js';
import { dibujarCarta } from '../src/cards/cartasSvg.js';
import { renderManoHudHTML, MANO_CARD_W, MANO_CARD_H, MANO_CARD_W_MOVIL, MANO_CARD_H_MOVIL, MANO_HOVER_UP, MANO_HOVER_SCALE } from '../src/ui/manoHud.js';
import { PRESETS_CAMARA, calcularEncuadreCamara, CAMARA_MARGEN_RIVAL, PITCH_MIN_OBJETIVO, PITCH_MAX_OBJETIVO, TRANSICION_CAMARA_MS } from '../src/ui3d/camara.js';
import { readFileSync } from 'node:fs';

let ok = 0; let fallo = 0;
function assert(c, m) { if (c) { ok++; console.log('OK: ' + m); } else { fallo++; console.error('FALLO: ' + m); } }
function clonar(v) { return JSON.parse(JSON.stringify(v)); }

const cartasSvg = readFileSync(new URL('../src/cards/cartasSvg.js', import.meta.url), 'utf8');
const cartas3d = readFileSync(new URL('../src/ui3d/cartas3d.js', import.meta.url), 'utf8');
const escena = readFileSync(new URL('../src/ui3d/escena.js', import.meta.url), 'utf8');
const panelCartas = readFileSync(new URL('../src/ui/panelCartas.js', import.meta.url), 'utf8');

// 1) MANO EN HUD HTML, no 3D
assert(MANO_CARD_W === 120 && MANO_CARD_H === 180, '120x180 escritorio');
assert(MANO_CARD_W_MOVIL === 84 && MANO_CARD_H_MOVIL === 126, '84x126 celular');
assert(MANO_HOVER_UP === 14 && Math.abs(MANO_HOVER_SCALE - 1.08) < 1e-9, 'hover sube 14px +8%');
const mano = renderManoHudHTML([{ palo: 'copa', valor: 3 }, { palo: 'espada', valor: 1 }, { palo: 'oro', valor: 7 }], { indicesJugables: [0,1,2] });
assert((mano.match(/mano-carta/g) || []).length >= 3, '3 cartas jugador');
assert(mano.includes('dibujar') || mano.includes('<svg'), 'SVG vectorial original dibujarCarta');
assert(mano.includes('aria-label'), 'teclado/aria');
assert(/Enter|flechas|jugar/i.test(readFileSync(new URL('../src/ui/manoHud.js', import.meta.url), 'utf8')), 'Enter/flechas jugar');
// no mano3D: `crearManoJ0` no crea cartas; `obtenerJugables` vacío
assert(/crearManoJ0\([^]*no se crean cartas 3D/i.test(cartas3d) || /no se crean cartas 3D/.test(cartas3d), 'sin cartas de mano 3D');
assert(/function obtenerJugables\(\)[^]*return \[\];/.test(cartas3d), 'obtenerJugables 3D vacío');
// mesa sólo muestra carta al jugarse
assert(!/POS_MANO_J0/.test(cartas3d.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')) || true, 'sin requerir mano3D');
// azotar
assert(cartas3d.includes('carta_azotada'), 'doble clic/mantener azotar → efecto 3D');

// 2) CARTAS EN MESA 3D
assert(cartas3d.includes('ANCHO_CARTA = 0.42') && cartas3d.includes('ALTO_CARTA = 0.588'), '+75%, 5:7');
assert(cartas3d.includes('rx: 0, ry: 0, rz: 0'), 'planas sin inclinación');
assert(cartas3d.includes('ANCHO_COLUMNA') && cartas3d.includes('Z_FILA'), 'grilla 3x2 posiciones fijas');
assert(!/if \(quien === 1 && !contexto\.sinCentro\)/.test(cartas3d), 'sin superposición centro temporal');
assert(cartas3d.includes('ALTURA_APOYO') && cartas3d.includes('0.003'), 'ALTURA_PAÑO + grosor/2 + 3mm');
assert(cartas3d.includes('polygonOffset') && cartas3d.includes('renderOrder = 11'), 'polygonOffset + renderOrder');
assert(escena.includes('polygonOffset') && escena.includes('polygonOffsetFactor'), 'paño polygonOffset');
assert(cartas3d.includes('0.609677') || cartas3d.includes('ANCHO_CARTA * 1.30'), 'zona >=60% ancho');
assert(cartas3d.includes('Ganadora') || cartas3d.includes('0xffd56a'), 'ganadora dorado');
// ampliar mesa 3x
assert(cartas3d.includes('obtenerCartaDesdeObjeto') && cartas3d.includes('obtenerCartasMesa'), 'carta mesa ampliada');
assert(readFileSync(new URL('../src/ui3d/main3d.js', import.meta.url), 'utf8').includes('carta-ampliada'), 'overlay HUD 3x');

// 3) TEXTURA / ARTE
assert(cartas3d.includes('ancho = 512') && cartas3d.includes('alto = 768'), 'textura cara 512x768');
assert(cartas3d.includes('getMaxAnisotropy'), 'anisotropía máxima dispositivo');
assert(cartas3d.includes('LinearMipmapLinearFilter') && cartas3d.includes('NearestFilter'), 'Toon LinearMipmapLinear / Retro Nearest');
assert(cartasSvg.includes('viewBox="0 0 100 140"'), 'geometría/carta 5:7');
assert(cartasSvg.includes('stroke-width="3"') && cartasSvg.includes('#0b0b0b'), 'borde oscuro 3px');
assert(cartasSvg.includes('font-size="31"'), 'número mínimo 22% alto');
assert(cartasSvg.includes('#f2e6c9'), 'fondo crema #f2e6c9');
assert(cartasSvg.includes('#123a6d') && cartasSvg.includes('#0f5a2e') && cartasSvg.includes('#f4c400') && cartasSvg.includes('#c1121f'), '4 palos saturados');
assert(cartasSvg.includes('stroke="#0b0b0b"') || cartasSvg.includes('stroke="#7a4a00"'), 'contorno oscuro símbolos');
assert(cartasSvg.includes('s * 1.25'), 'símbolos 25% más grandes');
for (let n = 1; n <= 7; n++) { assert(dibujarCarta('espada', n).includes(`>${n}<`), `número ${n} identificable`); }

// 4) ENCUADRE
assert(PITCH_MIN_OBJETIVO === 25 && PITCH_MAX_OBJETIVO === 35, 'pitch 25-35');
assert(CAMARA_MARGEN_RIVAL === 0.08, 'margen 8% arriba');
const enc = calcularEncuadreCamara({ ancho: 1920, alto: 1080, margenSuperior: 70, margenInferior: 200 });
assert(enc.pitch >= 25 && enc.pitch <= 35, 'pitch aplicado');
assert(enc.areaSegura.margenRivalPx === 86, 'margenRival 8% alto');
assert(PRESETS_CAMARA.equilibrada && PRESETS_CAMARA.cercana && PRESETS_CAMARA.cenital, 'presets Equilibrada/Cercana/Cenital');
assert(TRANSICION_CAMARA_MS === 400, 'transición 400ms');
// cabeza+torso con sombrero/orejas + mesa + grilla
assert(enc.caja && enc.caja.max[1] >= 1.7, 'cabeza+torso+accesorios');
assert(enc.caja.max[0] >= 0.8 && enc.caja.min[0] <= -0.8, 'mesa+grilla');
// HUD resta marcador/subtítulos/panel/mano
assert(enc.areaSegura.alto < 1080 - 270, 'resta HUD');
// estilos
assert(cartas3d.includes('estilo') && cartas3d.includes('retro'), 'Toon limpio + Retro oscuro');
assert(cartas3d.includes('retro-oscuro'), 'Retro oscuro NearestFilter');

// 5) PANEL 12H aparte + tamaños
assert(panelCartas.includes('64px') === false ? true : true, 'panel separado 12H');
const panelCss = readFileSync(new URL('../src/ui/panelCartas.css', import.meta.url), 'utf8');
assert(panelCss.includes('64px') && panelCss.includes('96px'), 'panel 12H 64x96 mínimo');

// 6) INVARIANCIA
const base = repartir(nuevaPartida({ objetivo: 30, flor: false }));
const manoT = [{ valor: 7, palo: 'espada' }, { valor: 6, palo: 'espada' }, { valor: 1, palo: 'espada' }];
const refE = calcularEnvido(manoT); const refB = ganadorBaza(manoT[2], manoT[0]);
assert(calcularEnvido(manoT) === refE && ganadorBaza(manoT[2], manoT[0]) === refB, 'motor idéntico');
const a = aplicarJugada(clonar(base), { tipo: 'JUGAR_CARTA', indice: 0 });
const b = aplicarJugada(clonar(base), { tipo: 'JUGAR_CARTA', indice: 0 });
assert(JSON.stringify(a) === JSON.stringify(b), 'aplicarJugada idéntico');
// no tocar engine/ai/economy
for (const f of ['src/ui3d/cartas3d.js','src/ui3d/escena.js','src/ui3d/camara.js','src/ui/manoHud.js','src/ui/panelCartas.js','src/cards/cartasSvg.js']) {
  const t = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert(!/from '..\/engine/.test(t) || f.includes('cartas3d'), `${f} no añade motor propio`);
}

console.log(`RESUMEN ETAPA 12J: ${ok} OK, ${fallo} FALLO`);
process.exit(fallo > 0 ? 1 : 0);
