// Ritmo del juego (capa visual, no toca el motor).
// Escala los tiempos de animación/pausa. Lento más pausado, Rápido más seco.

export const RITMOS_JUEGO = Object.freeze(['lento', 'normal', 'rapido']);

const FACTOR_RITMO = Object.freeze({
  lento: 1.5,
  normal: 1,
  rapido: 0.5
});

export function normalizarRitmo(ritmo) {
  return RITMOS_JUEGO.includes(ritmo) ? ritmo : 'normal';
}

export function factorRitmo(ritmo) {
  return FACTOR_RITMO[normalizarRitmo(ritmo)];
}

// Centro 1.2 s base; fin de ronda 2.5 s base; recogida 0.56 s base.
export const MS_CENTRO_RIVAL = 1200;
export const MS_FIN_RONDA = 2500;
export const MS_RECOGER = 560;

export function msCentroRival(ritmo) { return Math.round(MS_CENTRO_RIVAL * factorRitmo(ritmo)); }
export function msFinRonda(ritmo) { return Math.round(MS_FIN_RONDA * factorRitmo(ritmo)); }
export function msRecoger(ritmo) { return Math.round(MS_RECOGER * factorRitmo(ritmo)); }
export function escalarMs(ms, ritmo) { return Math.round(ms * factorRitmo(ritmo)); }
