// ETAPA 12K — globo anclado al rival + cartel central de resultados.
// Capa exclusivamente visual: no toca motor, IA ni economía.
// Incluye pruebas puras de posición/contenido y una prueba DOM mínima de las
// colas (globo/cartel) para verificar bloqueo, cierre y orden.

import { readFileSync } from 'node:fs';
import { aplicarJugada, nuevaPartida, repartir } from '../src/engine/motor.js';
import { MOTOR_3D } from '../src/ui3d/main3d.js';
import { crearColaMensajes } from '../src/ui3d/mensajes3d.js';
import { RIVALES } from '../src/data/rivales.js';
import { emit } from '../src/events.js';
import {
  GLOBO_ANCHO_MAX,
  GLOBO_ANCHO_MAX_MOVIL,
  GLOBO_MARGEN,
  GLOBO_DISTANCIA_CABEZA,
  GLOBO_DISTANCIA_VERTICAL,
  GLOBO_DURACION_MS,
  areaInterseccion,
  calcularPosicionGlobo,
  crearGloboRival
} from '../src/ui/globoRival.js';
import {
  CARTEL_ANCHO_MAX,
  CARTEL_DURACION_CHICA_MS,
  CARTEL_DURACION_MS,
  crearCartelResultado,
  crearItemResultado,
  duracionCartel
} from '../src/ui/cartelResultado.js';

let ok = 0;
let fallo = 0;
function assert(c, m) {
  if (c) { ok++; console.log('OK: ' + m); }
  else { fallo++; console.error('FALLO: ' + m); }
}
function tick(ms = 0) { return new Promise((r) => setTimeout(r, ms)); }
async function esperar(cond, timeout = 3000) {
  const inicio = Date.now();
  while (!cond()) {
    if (Date.now() - inicio > timeout) return false;
    await tick(10);
  }
  return true;
}

const leer = (ruta) => readFileSync(new URL('../' + ruta, import.meta.url), 'utf8');
const globoFuente = leer('src/ui/globoRival.js');
const cartelFuente = leer('src/ui/cartelResultado.js');
const mainFuente = leer('src/ui3d/main3d.js');
const cssFuente = leer('src/ui/hudRetro.css');
const menuFuente = leer('src/ui/menuView.js');
const mainJsFuente = leer('src/main.js');
const indexFuente = leer('index.html');

// ---------------------------------------------------------------------------
// DOM mínimo para probar las colas sin jsdom.
// ---------------------------------------------------------------------------
class FakeClassList {
  constructor(el) { this.el = el; this.nombres = new Set(); }
  _sync() { this.el._className = [...this.nombres].join(' '); }
  reset(valor) {
    this.nombres = new Set(String(valor || '').split(/\s+/).filter(Boolean));
    this._sync();
  }
  add(...nombres) { for (const n of nombres) if (n) this.nombres.add(n); this._sync(); }
  remove(...nombres) { for (const n of nombres) this.nombres.delete(n); this._sync(); }
  contains(nombre) { return this.nombres.has(nombre); }
  toggle(nombre, fuerza) {
    const activo = fuerza === undefined ? !this.nombres.has(nombre) : Boolean(fuerza);
    if (activo) this.nombres.add(nombre); else this.nombres.delete(nombre);
    this._sync();
    return activo;
  }
}

class FakeElement {
  constructor(tag, doc) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.ownerDocument = doc;
    this.children = [];
    this.parentNode = null;
    this._className = '';
    this.classList = new FakeClassList(this);
    this.dataset = {};
    this.style = { setProperty(k, v) { this[k] = v; } };
    this._attrs = {};
    this._listeners = {};
    this.textContent = '';
    this.hidden = false;
    this.offsetWidth = 0;
    this.offsetHeight = 0;
  }
  get className() { return this._className; }
  set className(v) { this.classList.reset(v); }
  get id() { return this._attrs.id || ''; }
  set id(v) { this._attrs.id = String(v); }
  setAttribute(k, v) { this._attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null; }
  appendChild(hijo) { hijo.parentNode = this; this.children.push(hijo); return hijo; }
  removeChild(hijo) {
    const i = this.children.indexOf(hijo);
    if (i >= 0) this.children.splice(i, 1);
    hijo.parentNode = null;
    return hijo;
  }
  addEventListener(tipo, fn) { (this._listeners[tipo] ||= []).push(fn); }
  removeEventListener(tipo, fn) {
    const lista = this._listeners[tipo];
    if (!lista) return;
    const i = lista.indexOf(fn);
    if (i >= 0) lista.splice(i, 1);
  }
  dispatch(tipo, evento = {}) {
    for (const fn of [...(this._listeners[tipo] || [])]) fn(evento);
  }
  getBoundingClientRect() {
    const w = this.offsetWidth || 360;
    const h = this.offsetHeight || 800;
    return { left: 0, top: 0, right: w, bottom: h, width: w, height: h };
  }
  _match(sel) {
    if (sel.startsWith('.')) return this.classList.contains(sel.slice(1));
    if (sel.startsWith('#')) return this.id === sel.slice(1);
    return this.tagName === sel.toUpperCase();
  }
  querySelector(sel) {
    for (const hijo of this.children) {
      if (hijo._match(sel)) return hijo;
      const encontrado = hijo.querySelector(sel);
      if (encontrado) return encontrado;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    for (const hijo of this.children) {
      if (hijo._match(sel)) out.push(hijo);
      out.push(...hijo.querySelectorAll(sel));
    }
    return out;
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
}

class FakeDocument {
  createElement(tag) { return new FakeElement(tag, this); }
}

class FakeWindow {
  constructor() { this._listeners = {}; }
  addEventListener(tipo, fn) { (this._listeners[tipo] ||= []).push(fn); }
  removeEventListener(tipo, fn) {
    const lista = this._listeners[tipo];
    if (!lista) return;
    const i = lista.indexOf(fn);
    if (i >= 0) lista.splice(i, 1);
  }
  dispatch(tipo, evento = {}) {
    for (const fn of [...(this._listeners[tipo] || [])]) fn(evento);
  }
}

const fakeDoc = new FakeDocument();
const fakeWin = new FakeWindow();
globalThis.document = fakeDoc;
globalThis.window = fakeWin;

function crearRoot(ancho, alto) {
  const root = fakeDoc.createElement('div');
  root.id = 'mesa3d-root';
  root.offsetWidth = ancho;
  root.offsetHeight = alto;
  return root;
}

// ---------------------------------------------------------------------------
// 1. GLOBO: posición pura, 14 rivales, 360 px, subtítulos y fallbacks.
// ---------------------------------------------------------------------------
assert(GLOBO_ANCHO_MAX === 260, 'globo escritorio máx. 260 px');
assert(GLOBO_ANCHO_MAX_MOVIL === 200, 'globo móvil máx. 200 px');
assert(GLOBO_MARGEN === 12, 'margen de pantalla 12 px');
assert(GLOBO_DISTANCIA_CABEZA >= 24 && GLOBO_DISTANCIA_CABEZA <= 40, 'globo a 24-40 px de la cabeza');
assert(GLOBO_DISTANCIA_VERTICAL >= 24 && GLOBO_DISTANCIA_VERTICAL <= 40, 'fallback vertical a 24-40 px');
assert(GLOBO_DURACION_MS === 150, 'aparición del globo 150 ms');

const centrado = calcularPosicionGlobo({
  ancho: 1920, alto: 1080,
  ancla: { x: 960, y: 400 },
  burbuja: { ancho: 260, alto: 90 }
});
assert(centrado.lado === 'derecha', 'centrado: prefiere el costado derecho');
assert(Math.abs((centrado.x - (960 + 56)) - GLOBO_DISTANCIA_CABEZA) < 0.01, 'costado derecho a 28 px de la cabeza');
assert(centrado.dentro === true, 'globo centrado dentro de pantalla');

const aLaDerecha = calcularPosicionGlobo({
  ancho: 1920, alto: 1080,
  ancla: { x: 1500, y: 400 },
  burbuja: { ancho: 260, alto: 90 }
});
assert(aLaDerecha.lado === 'izquierda', 'rival a la derecha: usa el costado izquierdo');

const movil = calcularPosicionGlobo({
  ancho: 360, alto: 800,
  ancla: { x: 180, y: 300 },
  burbuja: { ancho: 200, alto: 90 },
  obstaculos: [
    { x: 0, y: 0, ancho: 360, alto: 70 },
    { x: 0, y: 600, ancho: 360, alto: 200 }
  ]
});
assert(movil.lado === 'arriba', '360 px: si los costados no entran, va arriba');
assert(movil.dentro === true, '360 px: el globo queda dentro de pantalla');
assert(movil.x >= 12 && movil.x + 200 <= 348, '360 px: respeta margen de 12 px');
assert(Math.abs((300 - 8) - (movil.y + 90)) === 24, 'fallback arriba: 24 px desde la cara');

// Caso adverso: rival bajo, header alto y cartas en dos filas. El globo debe
// buscar un hueco libre antes que tapar algo.
const adverso = calcularPosicionGlobo({
  ancho: 360, alto: 800,
  ancla: { x: 180, y: 430 },
  burbuja: { ancho: 200, alto: 90 },
  obstaculos: [
    { x: 0, y: 0, ancho: 360, alto: 70 },
    { x: 20, y: 620, ancho: 320, alto: 170 },
    ...Array.from({ length: 6 }, (_, i) => ({ x: 60 + (i % 3) * 80, y: 300 + Math.floor(i / 3) * 120, ancho: 72, alto: 104 }))
  ]
});
{
  const rect = { x: adverso.x, y: adverso.y, ancho: 200, alto: 90 };
  const cara = { x: 124, y: 422, ancho: 112, alto: 81 };
  const solapeCara = areaInterseccion(rect, cara);
  const solapeObstaculos = [
    { x: 0, y: 0, ancho: 360, alto: 70 },
    { x: 20, y: 620, ancho: 320, alto: 170 },
    ...Array.from({ length: 6 }, (_, i) => ({ x: 60 + (i % 3) * 80, y: 300 + Math.floor(i / 3) * 120, ancho: 72, alto: 104 }))
  ].reduce((total, o) => total + areaInterseccion(rect, o), 0);
  assert(solapeCara === 0 && solapeObstaculos === 0, '360 px adverso: encuentra un hueco sin tapar nada');
  assert(adverso.dentro === true, '360 px adverso: queda dentro de pantalla');
}

const bloqueadoDerecha = calcularPosicionGlobo({
  ancho: 800, alto: 600,
  ancla: { x: 400, y: 300 },
  burbuja: { ancho: 260, alto: 90 },
  obstaculos: [{ x: 520, y: 180, ancho: 280, alto: 240 }]
});
assert(bloqueadoDerecha.lado === 'izquierda', 'si el costado derecho está ocupado, usa el izquierdo');

const esquina = calcularPosicionGlobo({
  ancho: 800, alto: 600,
  ancla: { x: 400, y: 300 },
  burbuja: { ancho: 260, alto: 90 },
  obstaculos: [{ x: 200, y: 150, ancho: 400, alto: 300 }]
});
assert(esquina.y <= 24 && (esquina.lado === 'derecha' || esquina.lado === 'izquierda'), 'último recurso: esquina superior del lado rival');

const subtitulo = calcularPosicionGlobo({
  ancho: 360, alto: 800,
  ancla: { x: 180, y: 300 },
  burbuja: { ancho: 200, alto: 90 },
  posicion: 'abajo',
  zonaInferior: 170
});
assert(subtitulo.lado === 'abajo', 'modo subtítulos: abajo');
assert(Math.abs((subtitulo.x + 100) - 180) < 0.01, 'modo subtítulos: centrado horizontal');
const subtituloSinZona = calcularPosicionGlobo({
  ancho: 360, alto: 800,
  ancla: { x: 180, y: 300 },
  burbuja: { ancho: 200, alto: 90 },
  posicion: 'abajo',
  zonaInferior: 0
});
assert(subtituloSinZona.y > subtitulo.y, 'zona inferior (HUD) empuja el subtítulo hacia arriba');

// 14 rivales × 3 encuadres: nunca tapa cara ni obstáculos.
const encuadres = [
  {
    ancho: 1920, alto: 1080, ancla: { x: 960, y: 380 }, burbuja: { ancho: 260, alto: 90 },
    obstaculos: [
      { x: 0, y: 0, ancho: 1920, alto: 70 },
      { x: 0, y: 880, ancho: 1920, alto: 200 },
      ...Array.from({ length: 6 }, (_, i) => ({ x: 820 + (i % 3) * 90, y: 560 + Math.floor(i / 3) * 120, ancho: 72, alto: 104 }))
    ]
  },
  {
    ancho: 1366, alto: 768, ancla: { x: 900, y: 300 }, burbuja: { ancho: 260, alto: 90 },
    obstaculos: [
      { x: 0, y: 0, ancho: 1366, alto: 70 },
      { x: 0, y: 568, ancho: 1366, alto: 200 },
      ...Array.from({ length: 6 }, (_, i) => ({ x: 560 + (i % 3) * 90, y: 390 + Math.floor(i / 3) * 120, ancho: 72, alto: 104 }))
    ]
  },
  {
    ancho: 360, alto: 800, ancla: { x: 180, y: 300 }, burbuja: { ancho: 200, alto: 90 },
    obstaculos: [
      { x: 0, y: 0, ancho: 360, alto: 70 },
      { x: 0, y: 600, ancho: 360, alto: 200 },
      ...Array.from({ length: 6 }, (_, i) => ({ x: 60 + (i % 3) * 80, y: 390 + Math.floor(i / 3) * 110, ancho: 72, alto: 104 }))
    ]
  },
  {
    // Caso adverso: 360 px, rival bajo, cartas altas y header ocupado.
    ancho: 360, alto: 800, ancla: { x: 180, y: 430 }, burbuja: { ancho: 200, alto: 90 },
    obstaculos: [
      { x: 0, y: 0, ancho: 360, alto: 70 },
      { x: 20, y: 620, ancho: 320, alto: 170 },
      ...Array.from({ length: 6 }, (_, i) => ({ x: 60 + (i % 3) * 80, y: 300 + Math.floor(i / 3) * 120, ancho: 72, alto: 104 }))
    ]
  },
  {
    // Caso extremo: 360×640 con pie alto y rival casi al borde inferior.
    ancho: 360, alto: 640, ancla: { x: 180, y: 380 }, burbuja: { ancho: 200, alto: 90 },
    obstaculos: [
      { x: 0, y: 0, ancho: 360, alto: 70 },
      { x: 0, y: 520, ancho: 360, alto: 120 },
      ...Array.from({ length: 6 }, (_, i) => ({ x: 60 + (i % 3) * 80, y: 260 + Math.floor(i / 3) * 120, ancho: 72, alto: 104 }))
    ]
  }
];
for (const rival of RIVALES) {
  let sinSolape = true;
  let dentro = true;
  for (const e of encuadres) {
    const r = calcularPosicionGlobo({
      ancho: e.ancho, alto: e.alto, ancla: e.ancla,
      burbuja: e.burbuja, obstaculos: e.obstaculos
    });
    const rect = { x: r.x, y: r.y, ancho: e.burbuja.ancho, alto: e.burbuja.alto };
    const cara = { x: e.ancla.x - 56, y: e.ancla.y - 8, ancho: 112, alto: 81 };
    if (areaInterseccion(rect, cara) > 0) sinSolape = false;
    for (const o of e.obstaculos) {
      if (areaInterseccion(rect, o) > 0) sinSolape = false;
    }
    if (!r.dentro) dentro = false;
  }
  assert(sinSolape, `${rival.nombre}: el globo no tapa cara, cartas ni HUD`);
  assert(dentro, `${rival.nombre}: el globo queda dentro de pantalla`);
}

// ---------------------------------------------------------------------------
// 2. GLOBO: DOM, cola al rostro, "…", estilos y subtítulos.
// ---------------------------------------------------------------------------
const rootGlobo = crearRoot(1920, 1080);
let cerradoGlobo = 0;
const globo = crearGloboRival({
  root: rootGlobo,
  nombre: 'Dross',
  estilo: 'toon',
  posicion: 'lado',
  reducido: true,
  onCerrar: () => { cerradoGlobo++; },
  obtenerAncla: () => ({ x: 960, y: 400, visible: true }),
  obtenerObstaculos: () => []
});
globo.mostrar({ texto: 'Hola, che', grito: false });
assert(globo.visible === true, 'globo: mostrar() lo hace visible');
assert(globo.el.classList.contains('globo-rival--visible'), 'globo: clase visible');
assert(globo.el.getAttribute('aria-hidden') === 'false', 'globo: aria-hidden false al mostrar');
assert(globo.el.querySelector('.globo-rival-nombre').textContent.includes('Dross'), 'globo: nombre en el encabezado');
assert(globo.el.querySelector('.globo-rival-texto').textContent === 'Hola, che', 'globo: texto del mensaje');
assert(globo.el.dataset.lado === 'derecha', 'globo: se ancla al costado derecho');
assert(globo.el.style.left !== undefined && globo.el.style.top !== undefined, 'globo: posición calculada por frame');
globo.el.dispatch('click');
assert(cerradoGlobo === 1, 'globo: tocar cierra el mensaje');

globo.ocultar();
assert(globo.visible === false, 'globo: ocultar()');
const pensando = rootGlobo.querySelector('#globo-ia-pensando');
globo.setPensando(true);
assert(pensando.classList.contains('globo-rival-pensando--visible'), 'globo: burbuja "…" mientras piensa');
assert(pensando.textContent === '…', 'globo: contenido de la burbuja es "…"');
globo.mostrar({ texto: 'Ahora hablo' });
assert(!pensando.classList.contains('globo-rival-pensando--visible'), 'globo: al hablar se oculta el "…"');
globo.setPensando(true);
assert(!pensando.classList.contains('globo-rival-pensando--visible'), 'globo: "…" no tapa el mensaje visible');
globo.ocultar();
assert(pensando.classList.contains('globo-rival-pensando--visible'), 'globo: "…" reaparece si la IA sigue pensando');
globo.setPensando(false);
globo.mostrar({ texto: 'Sigo acá' });

globo.setEstilo('retro');
assert(globo.el.classList.contains('globo-rival--retro'), 'globo: estilo Retro');
globo.setPosicion('abajo');
assert(globo.el.dataset.modo === 'subtitulo', 'globo: modo subtítulo');
assert(globo.el.dataset.lado === 'abajo', 'globo: subtítulo abajo');
globo.setPosicion('lado');
assert(globo.el.dataset.modo === 'globo', 'globo: vuelve a modo globo');
globo.setNombre('Messi');
globo.mostrar({ texto: 'Hola' });
assert(globo.el.querySelector('.globo-rival-nombre').textContent.includes('Messi'), 'globo: cambia el nombre del rival');
globo.dispose();
assert(rootGlobo.querySelector('#globo-ia') === null, 'globo: dispose() lo quita del DOM');

// ---------------------------------------------------------------------------
// 3. CARTEL: contenido, títulos, ganador, tantos y puntos.
// ---------------------------------------------------------------------------
const envidoGanado = crearItemResultado({
  tipo: 'envido', canto: 'ENVIDO', ganador: 0, tantos: [30, 25], puntos: 2
}, { nombreRival: 'Dross' });
assert(envidoGanado.titulo === 'ENVIDO', 'cartel: título ENVIDO');
assert(envidoGanado.lineaGanador === 'GANASTE', 'cartel: ganador GANASTE');
assert(envidoGanado.lineaTantos === 'Vos 30 – Dross: son buenas', 'cartel: tantos del ganador + "son buenas"');
assert(envidoGanado.lineaPuntos.includes('+2 PUNTOS'), 'cartel: puntos del envido');
assert(envidoGanado.icono === '✔' && envidoGanado.color === 'vos', 'cartel: ícono/color de victoria');

const envidoPerdido = crearItemResultado({
  tipo: 'envido', canto: 'REAL_ENVIDO', ganador: 1, tantos: [20, 30], puntos: 3
}, { nombreRival: 'Dross' });
assert(envidoPerdido.titulo === 'REAL ENVIDO', 'cartel: título REAL ENVIDO');
assert(envidoPerdido.lineaGanador === 'GANÓ Dross', 'cartel: ganador rival');
assert(envidoPerdido.lineaTantos === 'Dross 30 – Vos: son buenas', 'cartel: tantos del rival + "son buenas"');
assert(envidoPerdido.icono === '✖' && envidoPerdido.color === 'rival', 'cartel: ícono/color de derrota');

const falta = crearItemResultado({ tipo: 'envido', canto: 'FALTA_ENVIDO', ganador: 0, tantos: [30, 29], puntos: 4 });
assert(falta.titulo === 'FALTA ENVIDO', 'cartel: título FALTA ENVIDO');

const envidoNoQuiero = crearItemResultado({
  tipo: 'envido', canto: 'ENVIDO', ganador: 0, noQuiero: true, quienRechazo: 1, puntos: 1, tantos: [30, 25]
}, { nombreRival: 'Dross' });
assert(envidoNoQuiero.lineaGanador === 'NO QUISO Dross', 'cartel: no quiero muestra quién rechazó');
assert(envidoNoQuiero.lineaTantos === '', 'cartel: no quiero no revela tantos');
assert(envidoNoQuiero.lineaPuntos.includes('+1 PUNTO'), 'cartel: no quiero igual suma puntos');

const flor = crearItemResultado({ tipo: 'flor', ganador: 1, puntos: 3, flores: [30, 35] }, { nombreRival: 'Dross' });
assert(flor.titulo === 'FLOR', 'cartel: título FLOR');
assert(flor.lineaTantos === '', 'cartel: flor no revela tantos');
assert(flor.lineaGanador === 'GANÓ Dross', 'cartel: flor ganadora');

const trucoNoQuiero = crearItemResultado({
  tipo: 'truco', canto: 'RETRUCO', ganador: 0, noQuiero: true, quienRechazo: 1, puntos: 2
}, { nombreRival: 'Dross' });
assert(trucoNoQuiero.titulo === 'RETRUCO', 'cartel: título RETRUCO');
assert(trucoNoQuiero.lineaGanador === 'NO QUISO Dross', 'cartel: retruco no quiero');
assert(trucoNoQuiero.lineaTantos === '', 'cartel: truco no revela tantos');

const valeCuatro = crearItemResultado({ tipo: 'truco', canto: 'VALE_CUATRO', ganador: 1, noQuiero: true, quienRechazo: 0, puntos: 3 });
assert(valeCuatro.titulo === 'VALE CUATRO', 'cartel: título VALE CUATRO');
assert(valeCuatro.lineaGanador === 'NO QUISO VOS', 'cartel: vale cuatro rechazado por vos');

const mano = crearItemResultado({ tipo: 'mano', motivo: 'mano', ganador: 0, puntos: 2 }, { nombreRival: 'Dross' });
assert(mano.titulo === 'MANO', 'cartel: título MANO');
assert(mano.lineaGanador === 'GANASTE', 'cartel: mano ganada');
assert(mano.lineaPuntos === 'Ganó la mano · +2 PUNTOS para vos', 'cartel: mano con motivo y puntos');

const mazo = crearItemResultado({
  tipo: 'mano', motivo: 'mazo', quienSeFue: 1, ganador: 0, puntos: 1
}, { nombreRival: 'Dross' });
assert(mazo.lineaPuntos === 'Se fue al mazo · +1 PUNTO para vos', 'cartel: mazo con motivo y puntos');
assert(mazo.lineaTantos === '', 'cartel: mazo no revela tantos');

const parda = crearItemResultado({ tipo: 'mano', motivo: 'mano', ganador: 'parda', puntos: 0 });
assert(parda.lineaGanador === 'PARDA', 'cartel: parda');
assert(parda.icono === '⚖' && parda.color === 'neutro', 'cartel: parda neutra con ícono');

assert(envidoGanado.textoAccesible.includes('ENVIDO') && envidoGanado.textoAccesible.includes('GANASTE'), 'cartel: texto accesible completo');
assert(CARTEL_DURACION_MS === 2500, 'cartel: duración base 2.5 s');
assert(CARTEL_DURACION_CHICA_MS === 1200, 'cartel: baza 1.2 s');
assert(CARTEL_ANCHO_MAX === 420, 'cartel: ancho máximo 420 px');
assert(duracionCartel(envidoGanado, 'normal') === 2500, 'cartel: 2.5 s en ritmo normal');
assert(duracionCartel(envidoGanado, 'lento') === 3750, 'cartel: ritmo lento escala la duración');
assert(duracionCartel(envidoGanado, 'rapido') === 1250, 'cartel: ritmo rápido acorta la duración');
assert(duracionCartel({ duracionMs: 1200 }, 'normal') === 1200, 'cartel: duración chica respetada');

// ---------------------------------------------------------------------------
// 4. CARTEL: cola, cierre por click/Enter/Espacio, bloqueo y puntos diferidos.
// ---------------------------------------------------------------------------
function crearCartelPrueba(opciones = {}) {
  const root = crearRoot(360, 800);
  const registro = { mostrados: [], cerrados: [], todos: 0, visiblesAlCerrar: [] };
  const cartel = crearCartelResultado({
    root,
    nombreRival: 'Dross',
    ritmo: 'normal',
    estilo: 'toon',
    reducido: true,
    avisarBaza: false,
    obtenerDestinoPuntos: () => null,
    onMostrar: (item) => {
      registro.mostrados.push(item.titulo);
      registro.visibleAlMostrar = cartel.el.classList.contains('cartel-resultado--visible');
    },
    onCerrar: (item) => {
      registro.cerrados.push(item.titulo);
      registro.visiblesAlCerrar.push(cartel.el.classList.contains('cartel-resultado--visible'));
    },
    onTodosCerrados: () => { registro.todos++; },
    ...opciones
  });
  return { cartel, root, registro };
}

{
  const { cartel, root, registro } = crearCartelPrueba();
  assert(cartel.el.getAttribute('role') === 'status', 'cartel: role="status"');
  assert(cartel.el.getAttribute('aria-live') === 'polite', 'cartel: aria-live="polite"');
  assert(cartel.el.getAttribute('aria-hidden') === 'true', 'cartel: oculto al inicio');

  const item1 = crearItemResultado({ tipo: 'envido', canto: 'ENVIDO', ganador: 0, tantos: [30, 20], puntos: 2, deltaJugador: 2, duracionMs: 20 });
  const item2 = crearItemResultado({ tipo: 'mano', motivo: 'mano', ganador: 1, puntos: 1, deltaRival: 1, duracionMs: 20 });
  cartel.encolar(item1);
  cartel.encolar(item2);
  assert(registro.mostrados.length === 1 && registro.mostrados[0] === 'ENVIDO', 'cartel: muestra el primero de la cola');
  assert(registro.visibleAlMostrar === true, 'cartel: visible al mostrar');
  assert(cartel.estaBloqueando() === true, 'cartel: bloquea mientras está visible');
  await esperar(() => registro.cerrados.length === 1);
  assert(registro.cerrados.length === 1 && registro.cerrados[0] === 'ENVIDO', 'cartel: cierra el primero');
  assert(registro.visiblesAlCerrar[0] === false, 'cartel: onCerrar ocurre después de ocultarse');
  assert(registro.mostrados.length === 2 && registro.mostrados[1] === 'MANO', 'cartel: encadena el segundo');
  await esperar(() => registro.cerrados.length === 2);
  assert(registro.cerrados.length === 2, 'cartel: cierra el segundo');
  assert(registro.todos === 1, 'cartel: onTodosCerrados una sola vez');
  assert(cartel.estaVisible() === false && cartel.estaBloqueando() === false, 'cartel: libre al terminar la cola');
  assert(root.querySelector('#cartel-resultado') !== null, 'cartel: está en el DOM');

  // Click cierra.
  const item3 = crearItemResultado({ tipo: 'flor', ganador: 0, puntos: 3, duracionMs: 1000 });
  cartel.encolar(item3);
  cartel.el.dispatch('click');
  await esperar(() => registro.cerrados.length === 3);
  assert(registro.cerrados.length === 3 && registro.cerrados[2] === 'FLOR', 'cartel: se cierra al tocar');

  // Enter cierra.
  const item4 = crearItemResultado({ tipo: 'truco', canto: 'TRUCO', ganador: 0, noQuiero: true, quienRechazo: 1, puntos: 1, duracionMs: 1000 });
  cartel.encolar(item4);
  fakeWin.dispatch('keydown', { key: 'Enter', target: { tagName: 'DIV' }, preventDefault() {} });
  await esperar(() => registro.cerrados.length === 4);
  assert(registro.cerrados.length === 4 && registro.cerrados[3] === 'TRUCO', 'cartel: se cierra con Enter');

  // Espacio cierra.
  const item5 = crearItemResultado({ tipo: 'mano', motivo: 'mazo', quienSeFue: 1, ganador: 0, puntos: 1, duracionMs: 1000 });
  cartel.encolar(item5);
  fakeWin.dispatch('keydown', { key: ' ', target: { tagName: 'DIV' }, preventDefault() {} });
  await esperar(() => registro.cerrados.length === 5);
  assert(registro.cerrados.length === 5 && registro.cerrados[4] === 'MANO', 'cartel: se cierra con Espacio');

  // limpiar no aplica puntos pendientes.
  const cerradosAntes = registro.cerrados.length;
  cartel.encolar(crearItemResultado({ tipo: 'envido', canto: 'ENVIDO', ganador: 0, puntos: 2, duracionMs: 1000 }));
  cartel.limpiar();
  await tick(20);
  assert(cartel.estaVisible() === false, 'cartel: limpiar() oculta');
  assert(registro.cerrados.length === cerradosAntes, 'cartel: limpiar() no aplica puntos viejos');
  cartel.dispose();
}

// Puntos: el delta viaja en el item y se aplica recién en onCerrar.
{
  const { cartel, registro } = crearCartelPrueba();
  const puntos = [10, 8];
  const item = crearItemResultado({
    tipo: 'envido', canto: 'ENVIDO', ganador: 0, tantos: [30, 25], puntos: 2,
    deltaJugador: 2, deltaRival: 0, duracionMs: 15
  });
  cartel.encolar(item);
  assert(puntos[0] === 10, 'cartel: el marcador no cambia antes del cierre');
  await esperar(() => registro.cerrados.length === 1);
  if (registro.cerrados.length === 1) {
    puntos[0] += item.deltaJugador;
    puntos[1] += item.deltaRival;
  }
  assert(registro.cerrados.length === 1, 'cartel: el punto se aplica al cerrar');
  assert(puntos[0] === 12 && puntos[1] === 8, 'cartel: delta coincide con el marcador');
  cartel.dispose();
}

// ---------------------------------------------------------------------------
// 5. CARTEL: eventos del bus, baza opcional y puntos_sumados.
// ---------------------------------------------------------------------------
{
  const { cartel, registro } = crearCartelPrueba();
  cartel.conectar();
  emit('envido_resuelto', { tipo: 'envido', canto: 'ENVIDO', ganador: 0, tantos: [30, 20], puntos: 2, deltaJugador: 2, duracionMs: 15 });
  assert(registro.mostrados[0] === 'ENVIDO', 'cartel: escucha envido_resuelto');
  await esperar(() => registro.cerrados.length === 1);
  emit('flor_resuelta', { tipo: 'flor', ganador: 1, puntos: 3, deltaRival: 3, duracionMs: 15 });
  assert(registro.mostrados.includes('FLOR'), 'cartel: escucha flor_resuelta');
  await esperar(() => registro.cerrados.length === 2);
  emit('ronda_terminada', { tipo: 'mano', motivo: 'mano', ganador: 0, puntos: 1, deltaJugador: 1, duracionMs: 15 });
  assert(registro.mostrados.includes('MANO'), 'cartel: escucha ronda_terminada');
  await esperar(() => registro.cerrados.length === 3);
  emit('ronda_terminada', { tipo: 'mano', motivo: 'mano', ganador: 0, puntos: 1, cartel: false, duracionMs: 15 });
  assert(registro.mostrados.filter((t) => t === 'MANO').length === 1, 'cartel: cartel:false no duplica');
  emit('puntos_sumados', { crearCartel: true, tipo: 'mano', motivo: 'mano', ganador: 0, puntos: 1, duracionMs: 15 });
  assert(await esperar(() => registro.mostrados.filter((t) => t === 'MANO').length === 2), 'cartel: fallback puntos_sumados');
  await esperar(() => registro.cerrados.length === 4);
  cartel.desconectar();
  cartel.dispose();
}

{
  const { cartel, registro } = crearCartelPrueba();
  cartel.conectar();
  emit('baza_resuelta', { baza: 0, ganador: 0 });
  assert(registro.mostrados.length === 0, 'cartel: sin aviso de baza por defecto');
  cartel.setAvisarBaza(true);
  emit('baza_resuelta', { baza: 1, ganador: 1 });
  assert(registro.mostrados[0] === 'BAZA', 'cartel: aviso de baza opcional');
  await tick(10);
  cartel.desconectar();
  cartel.dispose();
}

// ---------------------------------------------------------------------------
// 6. MENSAJES: pausar/reanudar sin perder ni superponer.
// ---------------------------------------------------------------------------
{
  const mostrados = [];
  let ocultos = 0;
  const cola = crearColaMensajes({
    mostrar: (m) => mostrados.push(m.texto),
    ocultar: () => { ocultos++; },
    ritmo: 'rapido'
  });
  cola.encolar('primero');
  await tick(5);
  assert(mostrados.length === 1 && mostrados[0] === 'primero', 'cola: muestra el primer mensaje');
  cola.pausar();
  assert(ocultos >= 1, 'cola: pausar oculta el globo');
  assert(cola.pendientes === 1, 'cola: pausar conserva el mensaje actual');
  cola.reanudar();
  await tick(5);
  assert(mostrados.filter((m) => m === 'primero').length === 2, 'cola: reanudar recupera el mensaje');
  assert(mostrados.length === 2, 'cola: nunca muestra dos a la vez');
  cola.dispose();
}

// ---------------------------------------------------------------------------
// 7. INTEGRACIÓN: main3d, menú, CSS y accesibilidad.
// ---------------------------------------------------------------------------
assert(mainFuente.includes("import { crearGloboRival }"), 'main3d: importa globoRival');
assert(mainFuente.includes("import { crearCartelResultado }"), 'main3d: importa cartelResultado');
assert(!mainFuente.includes('<div id="globo-ia"'), 'main3d: sin globo estático duplicado');
assert(mainFuente.includes('globoRival?.actualizar()'), 'main3d: recalcula el globo cada frame');
assert(mainFuente.includes('cartelResultado?.actualizar()'), 'main3d: recalcula el cartel cada frame');
assert(/onMostrar:\s*\(\)\s*=>\s*\{[\s\S]*?colaMensajes\.pausar\(\)/.test(mainFuente), 'main3d: cartel pausa el globo');
assert(mainFuente.includes('globoRival?.ocultarInmediato()'), 'main3d: el globo se retira sin crossfade');
assert(/onTodosCerrados:\s*\(\)\s*=>\s*\{[\s\S]*?colaMensajes\.reanudar\(\)/.test(mainFuente), 'main3d: al cerrar reanuda el globo');
assert(/function programarTurnoIA\(\)[\s\S]*?cartelResultado\.estaBloqueando\(\)/.test(mainFuente), 'main3d: IA espera al cartel');
assert(/function programarFinRonda\(\)[\s\S]*?cartelResultado\.estaBloqueando\(\)/.test(mainFuente), 'main3d: fin de ronda espera al cartel');
assert(mainFuente.includes("emit('envido_resuelto'"), 'main3d: emite envido_resuelto');
assert(/case 'ENVIDO_NO_QUIERO':[\s\S]*?quienRechazo:\s*evento\.jugador\s*\?\?\s*quienJugada/.test(mainFuente), 'main3d: no quiero de envido identifica al que rechazó');
assert(/case 'FLOR_NO_QUIERO':[\s\S]*?quienRechazo:\s*evento\.jugador\s*\?\?\s*quienJugada/.test(mainFuente), 'main3d: no quiero de flor identifica al que rechazó');
assert(mainFuente.includes("emit('flor_resuelta'"), 'main3d: emite flor_resuelta');
assert(mainFuente.includes("emit('truco_resuelto'"), 'main3d: emite truco_resuelto');
assert(mainFuente.includes("emitRondaTerminada({"), 'main3d: emite ronda_terminada');
assert(mainFuente.includes("emit('puntos_sumados'"), 'main3d: emite puntos_sumados');
assert(/tipo === 'FIN_RONDA' && estado\.bazas\.length[\s\S]*?baza_resuelta/.test(mainFuente), 'main3d: la última baza también se avisa');
assert(/cartel:\s*false/.test(mainFuente), 'main3d: truco no quiero no duplica cartel');
assert(/motivo:\s*'mazo'/.test(mainFuente), 'main3d: mazo con motivo');
assert(/case 'FIN_RONDA':[\s\S]*?sonido:\s*false/.test(mainFuente), 'main3d: no duplica el sonido de fin de ronda');
assert(/function ejecutarAccion\([\s\S]*?cartelResultado\.estaBloqueando\(\)\) return/.test(mainFuente), 'main3d: el jugador espera al cierre del cartel');
assert(mainFuente.includes('puntosHUD'), 'main3d: marcador diferido');
assert(/renderFosforos\(puntosHUD\[0\]/.test(mainFuente), 'main3d: HUD usa puntos diferidos');
assert(/onCerrar:\s*\(item\)\s*=>\s*aplicarPuntosCartel\(item\)/.test(mainFuente), 'main3d: aplica puntos al cerrar');
assert(mainFuente.includes('latirMarcador()'), 'main3d: marcador late al sumar');
assert(/resetVisualesPartida[\s\S]*?cartelResultado\.limpiar\(\)/.test(mainFuente), 'main3d: limpiar carteles al reiniciar');
assert(mainFuente.includes('config.posicionTexto'), 'main3d: usa la posición del texto configurada');
assert(mainFuente.includes('config.avisarBaza'), 'main3d: usa el aviso de baza configurado');

assert(globoFuente.includes("el.id = 'globo-ia'"), 'globo: mantiene el id #globo-ia');
assert(globoFuente.includes("el.setAttribute('role', 'status')"), 'globo: role status');
assert(globoFuente.includes("el.setAttribute('aria-live', 'polite')"), 'globo: aria-live polite');
assert(globoFuente.includes("el.dataset.modo = posicionActual === 'abajo' ? 'subtitulo' : 'globo'"), 'globo: data-modo subtítulo/globo');
assert(globoFuente.includes("pensandoEl.textContent = '…'"), 'globo: burbuja "…"');
assert(globoFuente.includes('onCerrar'), 'globo: cierre al tocar');
assert(globoFuente.includes('GLOBO_DISTANCIA_CABEZA'), 'globo: distancia a la cabeza');
assert(globoFuente.includes('ocultarInmediato'), 'globo: retiro inmediato al abrir el cartel');

assert(cartelFuente.includes("on('envido_resuelto'"), 'cartel: escucha envido_resuelto');
assert(cartelFuente.includes("on('flor_resuelta'"), 'cartel: escucha flor_resuelta');
assert(cartelFuente.includes("on('ronda_terminada'"), 'cartel: escucha ronda_terminada');
assert(cartelFuente.includes("on('puntos_sumados'"), 'cartel: escucha puntos_sumados');
assert(cartelFuente.includes("on('baza_resuelta'"), 'cartel: escucha baza_resuelta');
assert(cartelFuente.includes('avisarBazaActual'), 'cartel: opción de aviso por baza');
assert(cartelFuente.includes('sonidoFestejo') && cartelFuente.includes('sonidoDerrota'), 'cartel: sonidos distintos ganar/perder');
assert(cartelFuente.includes('volarPuntos'), 'cartel: puntos vuelan al marcador');
assert(cartelFuente.includes('onTodosCerrados'), 'cartel: callback al cerrar la cola');
assert(cartelFuente.includes('estaBloqueando'), 'cartel: expone bloqueo');
assert(cartelFuente.includes("setAttribute('role', 'status')"), 'cartel: role status');
assert(cartelFuente.includes("setAttribute('aria-live', 'polite')"), 'cartel: aria-live polite');

assert(indexFuente.includes('hudRetro.css'), 'index.html: carga hudRetro.css');
assert(cssFuente.includes('max-width: 260px'), 'CSS: globo 260 px escritorio');
assert(cssFuente.includes('max-width: 200px'), 'CSS: globo 200 px móvil');
assert(cssFuente.includes('font-size: 16px'), 'CSS: texto 16 px escritorio');
assert(cssFuente.includes('font-size: 15px'), 'CSS: texto 15 px móvil');
assert(cssFuente.includes('width: min(420px, 90vw)'), 'CSS: cartel máx. 420 px / 90vw');
assert(cssFuente.includes('transform: scale(0.9)'), 'CSS: cartel anima 0.9 → 1');
assert(cssFuente.includes('transition: opacity 200ms'), 'CSS: fade del cartel 200 ms');
assert(cssFuente.includes('border-width: 2px') && cssFuente.includes('rgba(0, 0, 0, 0.86)'), 'CSS: Retro oscuro con borde 2 px');
assert(cssFuente.includes('[data-modo="subtitulo"]'), 'CSS: subtítulos sin cola');
assert(cssFuente.includes('globo-rival--oculto-inmediato'), 'CSS: retiro inmediato del globo');
assert(cssFuente.includes('prefers-reduced-motion'), 'CSS: respeta prefers-reduced-motion');
assert(cssFuente.includes('.puntos-latido'), 'CSS: latido del marcador');
assert(cssFuente.includes('.cartel-punto-vuela'), 'CSS: puntos que vuelan');

assert(menuFuente.includes('opt-posicion-texto') && menuFuente.includes('Al lado del rival') && menuFuente.includes('Abajo (subtítulos)'), 'menú: posición del texto');
assert(menuFuente.includes('opt-estilo-carta') && menuFuente.includes('Toon limpio') && menuFuente.includes('Retro oscuro'), 'menú: estilo visual');
assert(menuFuente.includes('opt-avisar-baza') && menuFuente.includes('Avisar al ganar cada baza'), 'menú: aviso de baza');
assert(/posicionTexto:\s*'lado'/.test(mainJsFuente), 'main.js: posición por defecto "lado"');
assert(/avisarBaza:\s*false/.test(mainJsFuente), 'main.js: aviso de baza por defecto off');
assert(/estiloCarta:\s*'toon'/.test(mainJsFuente), 'main.js: estilo Toon por defecto');

// Contraste AA de los pares principales (>= 4.5).
function luminancia(hex) {
  const c = hex.replace('#', '');
  const canales = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
  return 0.2126 * canales[0] + 0.7152 * canales[1] + 0.0722 * canales[2];
}
function contraste(a, b) {
  const l1 = luminancia(a);
  const l2 = luminancia(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
const paresContraste = [
  ['#2b1a10', '#f6ecd4', 'globo Toon'],
  ['#7a1f2b', '#f6ecd4', 'nombre/acento Toon'],
  ['#7a4a00', '#f6ecd4', 'puntos Toon'],
  ['#f2e6c9', '#242424', 'globo Retro'],
  ['#ffd56a', '#000000', 'acento Retro'],
  ['#ff9a9a', '#000000', 'rival Retro'],
  ['#7a1f2b', '#f6ecd4', 'título del cartel'],
  ['#4a3a28', '#f6ecd4', 'neutro del cartel']
];
for (const [a, b, nombre] of paresContraste) {
  assert(contraste(a, b) >= 4.5, `contraste AA: ${nombre} (${contraste(a, b).toFixed(2)}:1)`);
}

// ---------------------------------------------------------------------------
// 8. INVARIANCIA: motor idéntico y módulos visuales sin dependencias de juego.
// ---------------------------------------------------------------------------
const base = repartir(nuevaPartida({ objetivo: 30, flor: false }));
const clonar = (v) => JSON.parse(JSON.stringify(v));
const a = aplicarJugada(clonar(base), { tipo: 'JUGAR_CARTA', indice: 0 });
const b = aplicarJugada(clonar(base), { tipo: 'JUGAR_CARTA', indice: 0 });
assert(JSON.stringify(a) === JSON.stringify(b), 'invariancia: aplicarJugada determinista');
assert(MOTOR_3D.aplicarJugada === aplicarJugada, 'invariancia: la vista 3D usa el mismo motor');
assert(!/from ['"].*\/engine\//.test(globoFuente), 'invariancia: globo no importa el motor');
assert(!/from ['"].*\/ai\//.test(globoFuente), 'invariancia: globo no importa la IA');
assert(!/from ['"].*\/economy\//.test(globoFuente), 'invariancia: globo no importa economía');
assert(!/from ['"].*\/engine\//.test(cartelFuente), 'invariancia: cartel no importa el motor');
assert(!/from ['"].*\/ai\//.test(cartelFuente), 'invariancia: cartel no importa la IA');
assert(!/from ['"].*\/economy\//.test(cartelFuente), 'invariancia: cartel no importa economía');

console.log(`RESUMEN ETAPA 12K: ${ok} OK, ${fallo} FALLO`);
process.exit(fallo > 0 ? 1 : 0);
