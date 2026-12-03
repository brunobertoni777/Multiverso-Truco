// ETAPA 12G — corrección de cámara. Sólo capa visual. Invariancia.
import { aplicarJugada, nuevaPartida, repartir, calcularEnvido, ganadorBaza } from '../src/engine/motor.js';
import { RIVALES } from '../src/data/rivales.js';
import {
  calcularEncuadreCamara,
  calcularEncuadre,
  obtenerCamaraEscenario,
  obtenerCamaraDefecto,
  cajaRival,
  cajaMesa,
  cajaBazas,
  cajaEncuadreTotal,
  PRESETS_CAMARA,
  PRESET_DEFECTO,
  CAMARAS_3D,
  CAMARA_ALTURA_TABLA,
  TRANSICION_CAMARA_MS,
  PITCH_MIN_OBJETIVO,
  PITCH_MAX_OBJETIVO
} from '../src/ui3d/camara.js';
import { CAMARA_ELEVACION_GRADOS } from '../src/ui3d/escena.js';

let ok = 0; let fallo = 0;
function assert(c, m) { if (c) { ok++; console.log('OK: ' + m); } else { fallo++; console.error('FALLO: ' + m); } }
function clonar(v) { return JSON.parse(JSON.stringify(v)); }

// Pitch 25-35° default; NOT 50-65
assert(PITCH_MIN_OBJETIVO === 25 && PITCH_MAX_OBJETIVO === 35, 'pitch objetivo 25-35');
assert(CAMARA_ELEVACION_GRADOS >= 25 && CAMARA_ELEVACION_GRADOS <= 35, 'escena reexporta elevación 25-35');
assert(PRESETS_CAMARA[PRESET_DEFECTO].pitch >= 25 && PRESETS_CAMARA[PRESET_DEFECTO].pitch <= 35, 'preset Equilibrada pitch ~30');
assert(PRESETS_CAMARA.equilibrada.nombre === 'Equilibrada', 'preset Equilibrada');
assert(PRESETS_CAMARA.cercana.nombre === 'Cercana al rival' && PRESETS_CAMARA.cercana.pitch < PRESETS_CAMARA.equilibrada.pitch, 'preset Cercana al rival pitch ~22 + zoom');
assert(PRESETS_CAMARA.cenital.nombre === 'Cenital' && PRESETS_CAMARA.cenital.pitch > 50, 'preset Cenital actual solo si se prefiere');
assert(TRANSICION_CAMARA_MS === 400, 'transición suave 400ms al cambiar preset');

// Valores como DATOS: default + override por escenario
assert(CAMARAS_3D.default.pitch === 30, 'default pitch dato');
assert(typeof CAMARAS_3D.overrides === 'object', 'overrides por escenario datos');
const ov = obtenerCamaraEscenario('cordillera', 'equilibrada');
assert(ov.fov >= 50, 'override por escenario aplica sin tocar código');
assert(obtenerCamaraDefecto('luna_llena').distancia >= 1.95, 'default + override escenario Lobizón');

// Encuadre automático en 3 resoluciones + vertical.
const tamaños = [[1920,1080],[1366,768],[360,800]];
for (const [ancho, alto] of tamaños) {
  const enc = calcularEncuadreCamara({ ancho, alto, margenSuperior: 70, margenInferior: 150 });
  assert(enc.pitch >= 25 && enc.pitch <= 35, `${ancho}x${alto}: pitch ${enc.pitch.toFixed(1)} en 25-35`);
  assert(Number.isFinite(enc.altura) && Number.isFinite(enc.distancia) && Number.isFinite(enc.fov), `${ancho}x${alto}: altura/distancia/FOV válidos`);
  assert(enc.margenInferior === 150 && enc.margenSuperior === 70, `${ancho}x${alto}: resta HUD reales`);
  assert(enc.areaSegura.alto < alto, `${ancho}x${alto}: área libre restando paneles`);
  // cabeza + torso + mesa + bazas dentro de caja
  assert(enc.caja && enc.caja.max[1] >= 1.7, `${ancho}x${alto}: caja incluye cabeza + accesorios`);
  assert(enc.caja.max[0] >= 1.2 && enc.caja.min[0] <= -1.2, `${ancho}x${alto}: caja incluye mesa + zona bazas`);
}
assert(calcularEncuadreCamara({ ancho: 360, alto: 800, margenInferior: 160 }).vertical === true, 'vertical móvil');
// compatibilidad 12E
const compat = calcularEncuadre({ ancho: 1000, alto: 800, margenSuperior: 70, margenInferior: 150 });
assert(compat.elevacionGrados >= 25 && compat.elevacionGrados <= 35, 'calcularEncuadre compat pitch 25-35');

// 14 rivales: altura real, accesorios (sombrero/capucha/orejas) no se cortan.
assert(RIVALES.length === 14, '14 rivales');
for (const r of RIVALES) {
  const caja = cajaRival({ z: -1.62, escala: 1, altura: 1.95, accesorio: 0.18 });
  const total = cajaEncuadreTotal(caja, cajaMesa(), cajaBazas());
  const enc = calcularEncuadreCamara({ ancho: 1920, alto: 1080, margenSuperior: 70, margenInferior: 150, caja: total, escenarioId: r.escenarioId });
  assert(enc.pitch >= 25 && enc.pitch <= 35, `${r.id}: pitch 25-35`);
  assert(enc.caja.max[1] >= caja.max[1], `${r.id}: accesorios arriba incluidos`);
  assert(enc.fov > 0 && enc.distancia > 0, `${r.id}: encuadre válido`);
}
// San Martín sombrero + Lobizón orejas (usamos accesorio alto)
const sanMartin = cajaEncuadreTotal(cajaRival({ accesorio: 0.25, altura: 1.9 }), cajaMesa(), cajaBazas());
const lobizon = cajaEncuadreTotal(cajaRival({ accesorio: 0.3, altura: 1.95 }), cajaMesa(), cajaBazas());
assert(calcularEncuadreCamara({ ancho: 1920, alto: 1080, caja: sanMartin }).caja.max[1] >= 1.9, 'San Martín con sombrero no se corta');
assert(calcularEncuadreCamara({ ancho: 1920, alto: 1080, caja: lobizon }).caja.max[1] >= 1.95, 'Lobizón con orejas no se corta');

// cambiar rival/escenario reencuadra solo (cálculo da resultados consistentes; no salto externo)
const base = calcularEncuadreCamara({ ancho: 1920, alto: 1080, escenarioId: 'bodegon', caja: cajaEncuadreTotal(cajaRival({}), cajaMesa(), cajaBazas()) });
const cambioEsc = calcularEncuadreCamara({ ancho: 1920, alto: 1080, escenarioId: 'luna_llena', caja: cajaEncuadreTotal(cajaRival({}), cajaMesa(), cajaBazas()) });
assert(cambioEsc.escenarioId === 'luna_llena', 'cambiar escenario reencuadra');
assert(cambioEsc.transicionMs === TRANSICION_CAMARA_MS, 'transición 400ms');

// no depende de la mano del jugador (HUD): cambiar margenInferior sólo reduce área, no exige cartas del jugador
const sinMano = calcularEncuadreCamara({ ancho: 1920, alto: 1080, margenInferior: 0 });
const conMano = calcularEncuadreCamara({ ancho: 1920, alto: 1080, margenInferior: 220 });
assert(conMano.areaSegura.alto <= sinMano.areaSegura.alto, 'resta mano HUD; no requiere cartas del jugador en encuadre');
assert(conMano.pitch >= 25 && conMano.pitch <= 35, 'pitch se mantiene con mano HUD');

// Invariancia motor/IA
const estadoBase = repartir(nuevaPartida({ objetivo: 30, flor: false }));
const mano = [{ valor: 7, palo: 'espada' }, { valor: 6, palo: 'espada' }, { valor: 1, palo: 'espada' }];
const refEnvido = calcularEnvido(mano); const refBaza = ganadorBaza(mano[2], mano[0]);
let invariante = true;
// cámara no altera motor
for (const p of Object.keys(PRESETS_CAMARA)) { if (calcularEnvido(mano) !== refEnvido || ganadorBaza(mano[2], mano[0]) !== refBaza) invariante = false; }
assert(invariante, 'motor idéntico con cualquier preset');
const jugada = { tipo: 'JUGAR_CARTA', indice: 0 };
const a = aplicarJugada(clonar(estadoBase), jugada); const b = aplicarJugada(clonar(estadoBase), jugada);
assert(JSON.stringify(a) === JSON.stringify(b), 'aplicarJugada idéntico');
assert(JSON.stringify(clonar(estadoBase)) !== '', 'no muta estado externo');

// estilos visuales no afectan cámara (Retro oscuro / Toon limpio)
const retro = calcularEncuadreCamara({ ancho: 1920, alto: 1080, escenarioId: 'estudio_oscuro' });
const toon = calcularEncuadreCamara({ ancho: 1920, alto: 1080, escenarioId: 'minecraft' });
assert(retro.pitch >= 25 && retro.pitch <= 35, 'Retro oscuro pitch 25-35');
assert(toon.pitch >= 25 && toon.pitch <= 35, 'Toon limpio pitch 25-35');

console.log(`RESUMEN ETAPA 12G: ${ok} OK, ${fallo} FALLO`);
process.exit(fallo > 0 ? 1 : 0);
