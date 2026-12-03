// ETAPA 12J — Mano del jugador en HUD HTML 2D.
// 3 cartas centradas abajo, sobre panel de acciones y por encima de botones.
// Reserva espacio con layout (flex/grid), no posiciones calculadas del 3D.
// NO toca motor, IA ni economía. Sólo capa visual.
//
// Tamaño: 120x180 px escritorio, 84x126 celular. SVG vectorial `dibujarCarta`
// a resolución completa; Retro oscuro = pixel-art grande con `image-rendering:pixelated`
// (NearestFilter equivalente). Siempre completas.
//
// Interacción: clic/toque/Enter/flechas → jugar. Doble clic o mantener → azotar
// (efecto en la escena 3D). Hover/foco: sube 14px +8% sin cortarse.
//
// Las cartas del jugador NO se dibujan en 3D; en la mesa sólo aparece la carta
// cuando se la juega.

import { dibujarCarta } from '../cards/cartasSvg.js';

export const MANO_CARD_W = 120;
export const MANO_CARD_H = 180;
export const MANO_CARD_W_MOVIL = 84;
export const MANO_CARD_H_MOVIL = 126;
export const MANO_HOVER_UP = 14;
export const MANO_HOVER_SCALE = 1.08;
export const MS_DOBLE_CLIC = 340;
export const MS_MANTENER = 560;

function escapar(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

export function renderManoHudHTML(cartas, { jugables = null, indicesJugables = null, estilo = 'toon' } = {}) {
  const lista = Array.isArray(cartas) ? cartas : [];
  const set = new Set(indicesJugables || jugables || lista.map((_, i) => i));
  const cls = `mano-hud ${estilo === 'retro' || estilo === 'retro-oscuro' ? 'mano-retro' : 'mano-toon'}`;
  const items = lista.map((carta, indice) => {
    const puede = set.has(indice);
    const label = `Tu carta ${carta.valor} de ${carta.palo}, baza ${indice + 1}${puede ? ', jugable' : ''}`;
    return `
      <div class="mano-hud-slot">
        <button type="button" class="mano-carta ${puede ? 'jugable' : 'no-jugable'}" data-indice="${indice}"
          ${puede ? '' : 'aria-disabled="true"'} aria-label="${escapar(label)}" title="${escapar(label)}">
          <span class="mano-carta-img">${dibujarCarta(carta.palo, carta.valor)}</span>
        </button>
      </div>`;
  }).join('');
  // 3 slots siempre, para reservar espacio y no cortar.
  const relleno = lista.length >= 3 ? '' : '<div class="mano-hud-slot mano-hud-vacio" aria-hidden="true"></div>'.repeat(3 - lista.length);
  return `<div class="${cls}" id="mano-hud-grid" role="list">${items}${relleno}</div>`;
}

export function renderManoHud(contenedor, cartas, opts = {}) {
  if (!contenedor) return;
  contenedor.innerHTML = renderManoHudHTML(cartas, opts);
}

export function montarManoHud(contenedor, opciones = {}) {
  const {
    onJugar = null, onAzotar = null, estilo = 'toon', reducido = false
  } = opciones;
  let ultimoClick = { indice: -1, tiempo: 0 };
  let temporizadorLargo = null;
  let suprimirHasta = 0;
  let activo = true;

  function reducidoMovimiento() {
    return reducido || (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function jugar(indice, azotar = false) {
    if (!activo || !onJugar && !onAzotar) return;
    if (performanceNow() < suprimirHasta) return;
    if (azotar) { if (onAzotar) onAzotar(indice, { azotar: true }); else if (onJugar) onJugar(indice, { azotar: true }); }
    else if (onJugar) onJugar(indice, { azotar: false });
  }

  function performanceNow() { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }

  function bind() {
    if (!contenedor) return;
    contenedor.querySelectorAll('.mano-carta.jugable').forEach((btn) => {
      const indice = Number(btn.dataset.indice);
      // clic con detección de doble clic
      btn.addEventListener('click', (ev) => {
        if (performanceNow() < suprimirHasta) return;
        const ahora = performanceNow();
        if (ultimoClick.indice === indice && ahora - ultimoClick.tiempo < MS_DOBLE_CLIC) {
          ultimoClick = { indice: -1, tiempo: 0 };
          ev.preventDefault(); suprimirHasta = performanceNow() + 350; jugar(indice, true); return;
        }
        ultimoClick = { indice, tiempo: ahora };
        setTimeout(() => {
          if (ultimoClick.indice === indice && performanceNow() - ultimoClick.tiempo >= MS_DOBLE_CLIC - 10) jugar(indice, false);
        }, reducidoMovimiento() ? 50 : MS_DOBLE_CLIC);
      });
      // toque + mantener = azotar
      btn.addEventListener('pointerdown', () => {
        if (temporizadorLargo) clearTimeout(temporizadorLargo);
        temporizadorLargo = setTimeout(() => { suprimirHasta = performanceNow() + 450; jugar(indice, true); }, reducidoMovimiento() ? 350 : MS_MANTENER);
      });
      btn.addEventListener('pointerup', () => { if (temporizadorLargo) { clearTimeout(temporizadorLargo); temporizadorLargo = null; } });
      btn.addEventListener('pointercancel', () => { if (temporizadorLargo) { clearTimeout(temporizadorLargo); temporizadorLargo = null; } });
      // teclado: Enter + flechas
      btn.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); jugar(indice, ev.shiftKey); return; }
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
          ev.preventDefault();
          const btns = [...contenedor.querySelectorAll('.mano-carta.jugable')];
          const pos = btns.indexOf(btn); const total = btns.length;
          const dir = (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') ? 1 : -1;
          const next = btns[(pos + dir + total) % total]; if (next) next.focus();
        }
      });
    });
  }

  return {
    render(cartas, opts = {}) { renderManoHud(contenedor, cartas, { estilo, ...opts }); bind(); },
    dispose() { activo = false; if (temporizadorLargo) clearTimeout(temporizadorLargo); }
  };
}
