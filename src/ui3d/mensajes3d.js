// Cola de mensajes de diálogo legibles (capa visual).
// - duración proporcional: mínimo 2.5 s + 60 ms por carácter (escalada por ritmo).
// - nunca se superponen; se muestran uno después de otro sin perder ninguno.
// - se pueden cerrar tocándolos; tipografía decorativa sólo para gritos cortos.

import { factorRitmo } from './ritmo3d.js';

export const MS_MIN_MENSAJE = 2500;
export const MS_POR_CARACTER = 60;

// Frases que pueden usar tipografía decorativa (filete): gritos cortos/títulos.
const GRITOS = [
  '¡truco!', 'truco', '¡retruco!', 'retruco', '¡vale cuatro!', 'vale cuatro',
  '¡quiero!', 'quiero', '¡no quiero!', 'no quiero',
  '¡envido!', 'envido', '¡real envido!', 'real envido', '¡falta envido!', 'falta envido',
  '¡flor!', 'flor', '¡contraflor!', 'contraflor', 'contraflor al resto',
  '¡son buenas!', 'son buenas', '¡no son buenas!', 'no son buenas',
  '¡vos cantaste!', '¡parda!', 'parda', '¡irse al mazo!', 'irse al mazo'
];

export function duracionMensaje(texto, ritmo = 'normal') {
  const largo = String(texto || '').trim().length;
  const base = MS_MIN_MENSAJE + largo * MS_POR_CARACTER;
  return Math.round(base * factorRitmo(ritmo));
}

export function esGritoCorto(texto) {
  const t = String(texto || '').trim().toLowerCase();
  if (!t || t.length > 18) return false;
  if (GRITOS.includes(t)) return true;
  // Grito de una palabra/frase corta en mayúsculas con signos de admiración.
  if (/^[¡!].{0,14}[!¡]?$/.test(t)) return true;
  return false;
}

export function crearColaMensajes({ mostrar, ocultar, ritmo = 'normal', onMensaje = null } = {}) {
  const cola = [];
  let actual = null;
  let timer = null;
  let activo = true;
  let pausado = false;
  let ritmoActual = ritmo;

  function procesarSiguiente() {
    if (!activo || pausado) return;
    if (actual) return;
    const siguiente = cola.shift();
    if (!siguiente) return;
    actual = siguiente;
    if (typeof mostrar === 'function') mostrar(siguiente);
    // Al pausar/reanudar se conserva el mensaje; no se vuelve a loguear.
    if (!siguiente.logueado) {
      siguiente.logueado = true;
      if (typeof onMensaje === 'function') onMensaje(siguiente);
    }
    const ms = duracionMensaje(siguiente.texto, ritmoActual);
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => finalizarActual(), ms);
  }

  function finalizarActual() {
    if (timer) { clearTimeout(timer); timer = null; }
    actual = null;
    if (typeof ocultar === 'function') ocultar();
    // Permite cerrar/avanzar sin perder nada; procesa el siguiente en cola.
    setTimeout(procesarSiguiente, 0);
  }

  function encolar(texto, opciones = {}) {
    if (!activo || !texto) return;
    const item = { texto: String(texto), grito: opciones.grito ?? esGritoCorto(texto), ...opciones };
    if (opciones.alFrente) cola.unshift(item);
    else cola.push(item);
    procesarSiguiente();
  }

  function cerrar() {
    // Tocar el globo cierra el mensaje actual y pasa al siguiente sin perder ninguno.
    finalizarActual();
  }

  function pausar() {
    // Un cartel central tapa el globo: se conserva el mensaje actual al frente.
    pausado = true;
    if (timer) { clearTimeout(timer); timer = null; }
    if (actual) {
      cola.unshift(actual);
      actual = null;
      if (typeof ocultar === 'function') ocultar();
    }
  }

  function reanudar() {
    pausado = false;
    procesarSiguiente();
  }

  function setRitmo(nuevo) { ritmoActual = nuevo; }

  function limpiar() {
    cola.length = 0;
    pausado = false;
    finalizarActual();
  }

  function dispose() {
    activo = false;
    pausado = false;
    if (timer) { clearTimeout(timer); timer = null; }
    cola.length = 0;
    actual = null;
  }

  return {
    encolar,
    cerrar,
    pausar,
    reanudar,
    setRitmo,
    limpiar,
    dispose,
    get activoActual() { return actual; },
    get pendientes() { return cola.length; }
  };
}
