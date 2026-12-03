// ETAPA 12K — Cartel central de resultados.
// Capa exclusivamente visual: escucha el bus y no importa motor, IA ni economía.
// Los tantos se muestran sólo cuando la regla del truco permite revelarlos.

import { on } from '../events.js';
import { factorRitmo } from '../ui3d/ritmo3d.js';
import { sonidoFestejo, sonidoDerrota } from '../audio/audio.js';

export const CARTEL_DURACION_MS = 2500;
export const CARTEL_DURACION_CHICA_MS = 1200;
export const CARTEL_ANCHO_MAX = 420;
export const CARTEL_TITULO_MIN = 20;
export const CARTEL_TEXTO_MIN = 16;

const TITULOS_ENVIDO = Object.freeze({
  ENVIDO: 'ENVIDO',
  REAL_ENVIDO: 'REAL ENVIDO',
  FALTA_ENVIDO: 'FALTA ENVIDO'
});

const TITULOS_TRUCO = Object.freeze({
  TRUCO: 'TRUCO',
  RETRUCO: 'RETRUCO',
  VALE_CUATRO: 'VALE CUATRO'
});

function normalizarCanto(canto) {
  return String(canto || '').replace(/^CANTAR_/, '').toUpperCase();
}

function tituloDe(payload) {
  if (payload.titulo) return String(payload.titulo).toUpperCase();
  const tipo = payload.tipo;
  const canto = normalizarCanto(payload.canto);
  if (tipo === 'envido') return TITULOS_ENVIDO[canto] || 'ENVIDO';
  if (tipo === 'truco') return TITULOS_TRUCO[canto] || 'TRUCO';
  if (tipo === 'flor') return 'FLOR';
  if (tipo === 'baza') return 'BAZA';
  return 'MANO';
}

function textoMotivo(payload, nombreRival) {
  const motivo = payload.motivo;
  if (motivo === 'mazo') {
    return payload.quienSeFue === 0 ? 'Te fuiste al mazo' : 'Se fue al mazo';
  }
  if (motivo === 'truco') {
    const nivel = Number(payload.nivelTruco) || 1;
    return nivel >= 3 ? 'Ganó el Vale Cuatro' : nivel === 2 ? 'Ganó el Retruco' : 'Ganó el Truco';
  }
  if (motivo === 'mano') return 'Ganó la mano';
  return payload.motivoTexto || 'Ganó la mano';
}

function textoPuntos(puntos, ganoVos, nombreRival) {
  const n = Number(puntos) || 0;
  if (n <= 0) return '';
  const etiqueta = n === 1 ? 'PUNTO' : 'PUNTOS';
  return `+${n} ${etiqueta} para ${ganoVos ? 'vos' : nombreRival}`;
}

/**
 * Convierte un payload del bus en el contenido de un cartel.
 * Los tantos sólo se revelan en el envido querido: se muestra el tanto del
 * ganador y "son buenas" del otro. Nada si no quiero, flor, truco o mazo.
 */
export function crearItemResultado(payload = {}, { nombreRival = 'Rival' } = {}) {
  const tipo = payload.tipo || 'mano';
  const ganador = payload.ganador;
  const ganoVos = ganador === 0;
  const ganoRival = ganador === 1;
  const parda = ganador === 'parda';
  const noQuiero = Boolean(payload.noQuiero);
  const puntos = Number(payload.puntos) || 0;
  const titulo = tituloDe({ ...payload, tipo });
  const nombre = nombreRival || 'Rival';

  let lineaGanador;
  if (noQuiero) {
    const rechazo = payload.quienRechazo === 0 ? 'VOS' : nombre;
    lineaGanador = `NO QUISO ${rechazo}`;
  } else if (parda) {
    lineaGanador = 'PARDA';
  } else if (ganoVos) {
    lineaGanador = 'GANASTE';
  } else if (ganoRival) {
    lineaGanador = `GANÓ ${nombre}`;
  } else {
    lineaGanador = '';
  }

  let lineaTantos = '';
  if (tipo === 'envido' && !noQuiero && !parda && Array.isArray(payload.tantos) && (ganoVos || ganoRival)) {
    const [t0, t1] = payload.tantos;
    if (ganoVos) {
      lineaTantos = `Vos ${t0} – ${nombre}: son buenas`;
    } else {
      lineaTantos = `${nombre} ${t1} – Vos: son buenas`;
    }
  }

  const motivo = tipo === 'mano' || tipo === 'baza' ? textoMotivo(payload, nombre) : '';
  const puntosBase = textoPuntos(puntos, ganoVos, nombre);
  const lineaPuntos = tipo === 'mano'
    ? [motivo, puntosBase].filter(Boolean).join(' · ')
    : puntosBase;

  const icono = parda ? '⚖' : ganoVos ? '✔' : ganoRival ? '✖' : '';
  const color = parda ? 'neutro' : ganoVos ? 'vos' : ganoRival ? 'rival' : 'neutro';
  const textoAccesible = [titulo, lineaGanador, lineaTantos, lineaPuntos].filter(Boolean).join('. ');

  return {
    tipo,
    titulo,
    lineaGanador,
    lineaTantos,
    lineaPuntos,
    motivo,
    icono,
    color,
    puntos,
    ganador,
    noQuiero,
    pequeno: Boolean(payload.pequeno) || tipo === 'baza',
    duracionMs: payload.duracionMs || (tipo === 'baza' ? CARTEL_DURACION_CHICA_MS : CARTEL_DURACION_MS),
    sonido: payload.sonido !== false,
    textoAccesible,
    puntosJugador: payload.puntosJugador,
    puntosRival: payload.puntosRival,
    deltaJugador: Number(payload.deltaJugador) || 0,
    deltaRival: Number(payload.deltaRival) || 0,
    origen: payload.origen || payload.tipo || tipo
  };
}

export function duracionCartel(item, ritmo = 'normal') {
  const base = (item && item.duracionMs) || CARTEL_DURACION_MS;
  return Math.round(base * factorRitmo(ritmo));
}

function medir(el) {
  if (!el) return { ancho: CARTEL_ANCHO_MAX, alto: 180 };
  return { ancho: el.offsetWidth || CARTEL_ANCHO_MAX, alto: el.offsetHeight || 180 };
}

export function crearCartelResultado({
  root,
  nombreRival = 'Rival',
  ritmo = 'normal',
  estilo = 'toon',
  reducido = false,
  avisarBaza = false,
  obtenerDestinoPuntos = null,
  onMostrar = null,
  onCerrar = null,
  onTodosCerrados = null
} = {}) {
  if (!root || typeof document === 'undefined') {
    return {
      conectar() {},
      desconectar() {},
      encolar() {},
      cerrar() {},
      limpiar() {},
      actualizar() {},
      setRitmo() {},
      setEstilo() {},
      setNombreRival() {},
      setAvisarBaza() {},
      estaVisible() { return false; },
      estaBloqueando() { return false; },
      dispose() {}
    };
  }

  const doc = root.ownerDocument || document;
  const el = doc.createElement('div');
  el.id = 'cartel-resultado';
  el.className = 'cartel-resultado';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-atomic', 'true');
  el.setAttribute('aria-hidden', 'true');

  const marco = doc.createElement('div');
  marco.className = 'cartel-resultado__marco';
  const tituloEl = doc.createElement('div');
  tituloEl.className = 'cartel-resultado__titulo';
  const ganadorEl = doc.createElement('div');
  ganadorEl.className = 'cartel-resultado__ganador';
  const iconoEl = doc.createElement('span');
  iconoEl.className = 'cartel-resultado__icono';
  const ganadorTextoEl = doc.createElement('span');
  ganadorTextoEl.className = 'cartel-resultado__ganador-texto';
  ganadorEl.appendChild(iconoEl);
  ganadorEl.appendChild(ganadorTextoEl);
  const tantosEl = doc.createElement('div');
  tantosEl.className = 'cartel-resultado__tantos';
  const puntosEl = doc.createElement('div');
  puntosEl.className = 'cartel-resultado__puntos';
  marco.appendChild(tituloEl);
  marco.appendChild(ganadorEl);
  marco.appendChild(tantosEl);
  marco.appendChild(puntosEl);
  el.appendChild(marco);
  root.appendChild(el);

  let cola = [];
  let actual = null;
  let transicionando = false;
  let timer = null;
  let cierreTimer = null;
  let keyHandler = null;
  let activo = true;
  let huboCarteles = false;
  let avisarBazaActual = Boolean(avisarBaza);
  let ritmoActual = ritmo;
  let estiloActual = estilo === 'retro' ? 'retro' : 'toon';
  let nombreActual = nombreRival || 'Rival';
  let suscripciones = [];

  function aplicarEstilo() {
    el.classList.toggle('cartel-resultado--retro', estiloActual === 'retro');
    el.classList.toggle('cartel-resultado--reducido', Boolean(reducido));
  }

  function posicionar() {
    if (!el.classList.contains('cartel-resultado--visible')) return;
    const rectRoot = root.getBoundingClientRect();
    const anchoRoot = rectRoot.width || root.clientWidth || 1;
    const altoRoot = rectRoot.height || root.clientHeight || 1;
    const rectHeader = root.querySelector('.mesa3d-header')?.getBoundingClientRect();
    const rectPie = root.querySelector('.mesa3d-pie')?.getBoundingClientRect();
    const { ancho, alto } = medir(marco);
    const margen = 12;
    const headerBottom = rectHeader && rectHeader.height ? rectHeader.bottom - rectRoot.top : margen;
    const pieTop = rectPie && rectPie.height ? rectPie.top - rectRoot.top : altoRoot - margen;
    const libreArriba = Math.max(margen, headerBottom + 8);
    const libreAbajo = Math.max(libreArriba + 1, pieTop - 8);
    let top = (libreArriba + libreAbajo - alto) / 2;
    top = Math.min(Math.max(libreArriba, top), Math.max(libreArriba, libreAbajo - alto));
    const left = Math.max(margen, (anchoRoot - ancho) / 2);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  function render(item) {
    tituloEl.textContent = item.titulo;
    iconoEl.textContent = item.icono;
    ganadorTextoEl.textContent = item.lineaGanador;
    tantosEl.textContent = item.lineaTantos;
    tantosEl.hidden = !item.lineaTantos;
    puntosEl.textContent = item.lineaPuntos;
    puntosEl.hidden = !item.lineaPuntos;
    el.className = 'cartel-resultado';
    el.dataset.tipo = item.tipo;
    el.classList.toggle('cartel-resultado--chico', Boolean(item.pequeno));
    el.classList.toggle('cartel-resultado--vos', item.color === 'vos');
    el.classList.toggle('cartel-resultado--rival', item.color === 'rival');
    el.classList.toggle('cartel-resultado--neutro', item.color === 'neutro');
    aplicarEstilo();
    el.setAttribute('aria-label', item.textoAccesible);
    el.setAttribute('aria-hidden', 'false');
  }

  function volarPuntos(item) {
    if (reducido || !item.puntos || typeof obtenerDestinoPuntos !== 'function') return;
    const destino = obtenerDestinoPuntos(item);
    if (!destino || typeof destino.getBoundingClientRect !== 'function') return;
    const origenRect = puntosEl.getBoundingClientRect();
    const destinoRect = destino.getBoundingClientRect();
    const rootRect = root.getBoundingClientRect();
    if (!origenRect.width || !destinoRect.width) return;
    const span = doc.createElement('span');
    span.className = 'cartel-punto-vuela';
    span.textContent = `+${item.puntos}`;
    span.style.left = `${origenRect.left - rootRect.left + origenRect.width / 2}px`;
    span.style.top = `${origenRect.top - rootRect.top + origenRect.height / 2}px`;
    root.appendChild(span);
    const dx = destinoRect.left + destinoRect.width / 2 - (origenRect.left + origenRect.width / 2);
    const dy = destinoRect.top + destinoRect.height / 2 - (origenRect.top + origenRect.height / 2);
    if (typeof span.animate === 'function') {
      const animacion = span.animate([
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.55)`, opacity: 0 }
      ], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
      animacion.onfinish = () => span.remove();
      setTimeout(() => span.remove(), 700);
    } else {
      setTimeout(() => span.remove(), 500);
    }
  }

  function sonar(item) {
    if (item.sonido === false || item.ganador !== 0 && item.ganador !== 1) return;
    if (item.ganador === 0) sonidoFestejo();
    else sonidoDerrota();
  }

  function quitarTeclado() {
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
  }

  function agregarTeclado() {
    quitarTeclado();
    keyHandler = (ev) => {
      if (!actual) return;
      if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
        ev.preventDefault();
        cerrar();
      }
    };
    window.addEventListener('keydown', keyHandler);
  }

  function mostrarSiguiente() {
    if (!activo || actual || transicionando) return;
    const item = cola.shift();
    if (!item) {
      if (huboCarteles) {
        huboCarteles = false;
        if (typeof onTodosCerrados === 'function') onTodosCerrados();
      }
      return;
    }
    actual = item;
    huboCarteles = true;
    render(item);
    el.classList.remove('cartel-resultado--saliendo');
    void el.offsetWidth;
    el.classList.add('cartel-resultado--visible');
    posicionar();
    if (typeof onMostrar === 'function') onMostrar(item);
    sonar(item);
    agregarTeclado();
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => cerrar(), duracionCartel(item, ritmoActual));
  }

  function cerrar() {
    if (!actual || transicionando) return;
    if (timer) { clearTimeout(timer); timer = null; }
    quitarTeclado();
    const item = actual;
    actual = null;
    transicionando = true;
    volarPuntos(item);
    el.classList.add('cartel-resultado--saliendo');
    el.classList.remove('cartel-resultado--visible');
    el.setAttribute('aria-hidden', 'true');
    const espera = reducido ? 0 : 200;
    if (cierreTimer) clearTimeout(cierreTimer);
    cierreTimer = setTimeout(() => {
      cierreTimer = null;
      transicionando = false;
      el.classList.remove('cartel-resultado--saliendo');
      if (typeof onCerrar === 'function') onCerrar(item);
      if (cola.length) {
        mostrarSiguiente();
      } else {
        huboCarteles = false;
        if (typeof onTodosCerrados === 'function') onTodosCerrados();
      }
    }, espera);
  }

  function encolar(item) {
    if (!activo || !item || !item.titulo) return;
    cola.push(item);
    if (!actual && !transicionando) mostrarSiguiente();
  }

  function limpiar() {
    cola = [];
    actual = null;
    transicionando = false;
    huboCarteles = false;
    if (timer) { clearTimeout(timer); timer = null; }
    if (cierreTimer) { clearTimeout(cierreTimer); cierreTimer = null; }
    quitarTeclado();
    el.classList.remove('cartel-resultado--visible', 'cartel-resultado--saliendo');
    el.setAttribute('aria-hidden', 'true');
    if (typeof root.querySelectorAll === 'function') {
      root.querySelectorAll('.cartel-punto-vuela').forEach((span) => span.remove());
    }
  }

  function setRitmo(nuevo) {
    ritmoActual = nuevo || 'normal';
  }

  function setEstilo(nuevo) {
    estiloActual = nuevo === 'retro' ? 'retro' : 'toon';
    aplicarEstilo();
  }

  function setNombreRival(nuevo) {
    nombreActual = nuevo || 'Rival';
  }

  function setAvisarBaza(valor) {
    avisarBazaActual = Boolean(valor);
  }

  function conectar() {
    desconectar();
    suscripciones = [
      on('envido_resuelto', (p = {}) => encolar(crearItemResultado({ ...p, tipo: 'envido' }, { nombreRival: nombreActual }))),
      on('flor_resuelta', (p = {}) => encolar(crearItemResultado({ ...p, tipo: 'flor' }, { nombreRival: nombreActual }))),
      on('truco_resuelto', (p = {}) => encolar(crearItemResultado({ ...p, tipo: 'truco' }, { nombreRival: nombreActual }))),
      on('ronda_terminada', (p = {}) => {
        if (p.cartel === false) return;
        encolar(crearItemResultado({ ...p, tipo: p.tipoResultado || 'mano' }, { nombreRival: nombreActual }));
      }),
      // Fallback: si un módulo visual emite puntos sin evento específico.
      on('puntos_sumados', (p = {}) => {
        if (!p.crearCartel) return;
        encolar(crearItemResultado({ ...p, tipo: p.tipoResultado || p.tipo || 'mano' }, { nombreRival: nombreActual }));
      }),
      on('baza_resuelta', (p = {}) => {
        if (!avisarBazaActual) return;
        const item = crearItemResultado({
          ...p,
          tipo: 'baza',
          titulo: 'BAZA',
          puntos: 0,
          pequeno: true,
          sonido: false
        }, { nombreRival: nombreActual });
        item.pequeno = true;
        item.duracionMs = CARTEL_DURACION_CHICA_MS;
        encolar(item);
      })
    ];
  }

  function desconectar() {
    for (const off of suscripciones) {
      try { off(); } catch (_) {}
    }
    suscripciones = [];
  }

  function dispose() {
    activo = false;
    if (timer) clearTimeout(timer);
    timer = null;
    if (cierreTimer) clearTimeout(cierreTimer);
    cierreTimer = null;
    quitarTeclado();
    desconectar();
    cola = [];
    actual = null;
    if (el.parentNode) el.parentNode.removeChild(el);
  }

  el.addEventListener('click', cerrar);
  aplicarEstilo();

  return {
    el,
    conectar,
    desconectar,
    encolar,
    cerrar,
    limpiar,
    actualizar: posicionar,
    setRitmo,
    setEstilo,
    setNombreRival,
    setAvisarBaza,
    estaVisible() { return Boolean(actual) || cola.length > 0 || transicionando; },
    estaBloqueando() { return Boolean(actual) || cola.length > 0 || transicionando; },
    dispose
  };
}
