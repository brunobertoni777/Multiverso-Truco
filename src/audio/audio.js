import { on } from '../events.js';

let ctx = null;
let silenciado = false;
let ambienteActual = null;
let ambienteTimer = null;

function asegurarCtx() {
  if (silenciado) return null;
  if (!ctx && typeof window !== 'undefined') {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function desbloquearAudio() {
  asegurarCtx();
}

export function setSilencio(estado) {
  silenciado = Boolean(estado);
  if (silenciado) detenerAmbiente();
}

export function estaSilenciado() {
  return silenciado;
}

export function sonidoTick() {
  const c = asegurarCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(620, c.currentTime);
  gain.gain.setValueAtTime(0.06, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.045);
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.05);
}

export function sonidoCarta() {
  const c = asegurarCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(140, c.currentTime);
  osc.frequency.exponentialRampToValueAtTime(55, c.currentTime + 0.08);
  gain.gain.setValueAtTime(0.14, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.09);
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.095);
}

export function sonidoFestejo() {
  const c = asegurarCtx();
  if (!c) return;
  const notas = [440, 554.37, 659.25, 880];
  notas.forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    const t = c.currentTime + i * 0.07;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.19);
  });
}

export function sonidoDerrota() {
  const c = asegurarCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(320, c.currentTime);
  osc.frequency.exponentialRampToValueAtTime(120, c.currentTime + 0.35);
  gain.gain.setValueAtTime(0.09, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.36);
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.37);
}

export function sonidoSilbido() {
  const c = asegurarCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1350, c.currentTime);
  osc.frequency.linearRampToValueAtTime(1650, c.currentTime + 0.18);
  osc.frequency.linearRampToValueAtTime(1200, c.currentTime + 0.32);
  gain.gain.setValueAtTime(0.05, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.34);
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.35);
}

export function sonidoAullido() {
  const c = asegurarCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, c.currentTime);
  osc.frequency.linearRampToValueAtTime(420, c.currentTime + 0.35);
  osc.frequency.linearRampToValueAtTime(190, c.currentTime + 0.85);
  gain.gain.setValueAtTime(0.04, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.88);
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.9);
}

export function detenerAmbiente() {
  if (ambienteTimer) {
    clearInterval(ambienteTimer);
    ambienteTimer = null;
  }
  if (ambienteActual) {
    try { ambienteActual.stop(); } catch (_) {}
    ambienteActual = null;
  }
}

export function iniciarAmbiente(ambienteId) {
  detenerAmbiente();
  if (silenciado) return;
  const c = asegurarCtx();
  if (!c) return;

  // Oscilador base muy suave según ambiente
  const osc = c.createOscillator();
  const gain = c.createGain();
  const freqMap = {
    viento_andino: 95,
    fogon_norte: 110,
    estadio_noche: 130,
    potrero_tarde: 125,
    gamer_rgb: 180,
    stream_hum: 160,
    monte_grillos: 85,
    luna_aullido: 80,
    bodegon_murmullo: 105
  };
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freqMap[ambienteId] || 100, c.currentTime);
  gain.gain.setValueAtTime(0.012, c.currentTime);
  osc.connect(gain).connect(c.destination);
  osc.start();
  ambienteActual = osc;
}

// Suscripción al bus de eventos del motor
on('motor:jugada', ({ evento }) => {
  if (!evento) return;
  if (evento.tipo === 'CARTA_JUGADA') sonidoCarta();
  else if (evento.tipo === 'FIN_RONDA') {
    if (evento.ganador === 0) sonidoFestejo();
    else sonidoDerrota();
  }
});
