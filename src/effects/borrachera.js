import { on } from '../events.js';

export function obtenerNombreNivel(nivel) {
  if (nivel <= 0) return 'Sobrio';
  if (nivel <= 2) return 'Alegre';
  if (nivel <= 4) return 'Entonado';
  if (nivel <= 6) return 'Pasado';
  return 'Hecho pelota';
}

export function obtenerEfectosNivel(nivel, { reducedMotion = false, efectosTiempo = true } = {}) {
  const n = Math.max(0, Math.min(8, nivel));
  const nombre = obtenerNombreNivel(n);

  const efectos = {
    nivel: n,
    nombre,
    tinteCalido: n >= 1,
    vinetaSuave: n >= 1,
    bonusChamuyo: (n >= 1 && n <= 2) ? 0.10 : 0,
    balanceoCartasDeg: (!reducedMotion && n >= 3) ? (n >= 7 ? 2 : 1) : 0,
    oscilacionMesaDeg: (!reducedMotion && n >= 3) ? (n >= 7 ? 1.2 : n >= 5 ? 0.6 : 0.25) : 0,
    chamuyoArrastrado: n >= 3 ? (n >= 7 ? 'ilegible' : 'leve') : 'normal',
    dobleVision: !reducedMotion && n >= 5,
    dobleVisionPx: (!reducedMotion && n >= 5) ? (n >= 7 ? 5 : 3) : 0,
    blurPx: n >= 7 ? 2 : (n >= 5 ? 1 : 0),
    hipoSonoro: n >= 5,
    temporizadorSeg: 0,
    cafeGratisMozo: n >= 7
  };

  if (efectosTiempo) {
    if (n === 5) efectos.temporizadorSeg = 14;
    else if (n === 6) efectos.temporizadorSeg = 10;
    else if (n === 7) efectos.temporizadorSeg = 7;
    else if (n >= 8) efectos.temporizadorSeg = 5;
  }

  return efectos;
}

export function arrastrarTextoChamuyo(texto, nivel) {
  if (nivel < 3) return texto;
  if (nivel < 7) {
    return texto.replace(/d/g, '').replace(/s\b/g, '').replace(/o/g, 'oo');
  }
  return texto.replace(/[aeiouáéíóú]/gi, '~').slice(0, 18) + '…';
}

export function suscribirBorrachera(callback) {
  return on('nivel_cabeza_cambiado', ({ nivel }) => {
    const reducedMotion = typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    callback(obtenerEfectosNivel(nivel, { reducedMotion }));
  });
}
