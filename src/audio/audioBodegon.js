import { estaSilenciado } from './audio.js';
import { on } from '../events.js';

let ctx = null;
function getCtx() {
  if (estaSilenciado() || typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function frecuenciaFiltroNivel(nivel) {
  return Math.max(400, 4000 - nivel * 400);
}

export function sonidoMonedas() {
  const c = getCtx();
  if (!c) return;
  [1200, 1600].forEach((freq, i) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    const t = c.currentTime + i * 0.06;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  });
}

export function sonidoCampanitaMozo() {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1760, c.currentTime);
  g.gain.setValueAtTime(0.08, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.25);
  osc.connect(g).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.26);
}

export function sonidoBrindis() {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(2100, c.currentTime);
  g.gain.setValueAtTime(0.05, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.2);
  osc.connect(g).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.21);
}

export function sonidoHipo() {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(280, c.currentTime);
  osc.frequency.exponentialRampToValueAtTime(520, c.currentTime + 0.08);
  g.gain.setValueAtTime(0.07, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.1);
  osc.connect(g).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.11);
}

export function sonidoServirCerveza() {
  sonidoBrindis();
}

export function sonidoRisa() {
  sonidoMonedas();
}

on('monedas_cambiadas', ({ delta }) => {
  if (delta > 0) sonidoMonedas();
});

on('bebida_pedida', () => {
  sonidoCampanitaMozo();
});
