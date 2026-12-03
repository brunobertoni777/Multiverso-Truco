// Render del panel "Cartas jugadas" (mini-cartas SVG a escala chica).
// Reutilizable por el historial 3D y por el "Repaso de ronda".

import { dibujarCarta } from '../cards/cartasSvg.js';

export function renderMiniCarta(carta, { oculta = false, etiqueta = '' } = {}) {
  if (!carta) {
    return `<span class="mini-carta mini-carta-vacia" aria-label="sin carta" title="sin carta">–</span>`;
  }
  const label = etiqueta || `${carta.valor} de ${carta.palo}`;
  if (oculta) {
    return `<span class="mini-carta mini-carta-oculta" aria-label="carta oculta" title="carta oculta">?</span>`;
  }
  return `<span class="mini-carta" tabindex="0" role="img" aria-label="${label}" title="${label}">
    <span class="mini-carta-ampliable">${dibujarCarta(carta.palo, carta.valor)}</span>
  </span>`;
}

function nombreGanador(baza) {
  if (!baza) return '';
  if (baza.parda || baza.ganador === 'parda') return 'Parda';
  if (baza.ganador === 0) return 'Vos';
  if (baza.ganador === 1) return baza.quienGano && baza.quienGano !== 'Rival' ? baza.quienGano : (baza.rivalNombre || 'Rival');
  return baza.quienGano || '';
}

export function renderBaza(baza, nombreRival = 'Rival') {
  const ganador = baza.parda || baza.ganador === 'parda'
    ? '<span class="baza-parda" title="Parda">⚖ Parda</span>'
    : `<span class="baza-ganador">${escapar(baza.quienGano || (baza.ganador === 0 ? 'Vos' : nombreRival))}</span>`;
  return `
    <div class="baza-fila baza-${baza.parda ? 'parda' : (baza.ganador === 0 ? 'j0' : 'j1')}">
      <span class="baza-n">Baza ${baza.n}</span>
      <span class="baza-cartas">${renderMiniCarta(baza.jugador)}<span class="baza-vs">vs</span>${renderMiniCarta(baza.rival)}</span>
      ${ganador}
    </div>`;
}

export function renderRondaHistorial(ronda, nombreRival = 'Rival') {
  const nombre = ronda.rivalNombre || nombreRival;
  const cantados = (ronda.cantados || []).map((c) => {
    const res = c.resultado != null ? ` → ${escapar(String(c.resultado))}` : '';
    return `<li>${escapar(c.quienNombre || (c.quien === 0 ? 'Vos' : nombre))}: ${escapar(c.etiqueta || c.tipo)}${res}</li>`;
  }).join('');
  const bazas = (ronda.bazas || []).map((b) => renderBaza({ ...b, rivalNombre: nombre }, nombre)).join('');
  const inicialesJ = (ronda.cartasIniciales?.jugador || []).map((c) => renderMiniCarta(c)).join('');
  const inicialesR = (ronda.cartasIniciales?.rival || []).map((c) => renderMiniCarta(c)).join('');
  const ganadorRonda = ronda.ganador === 0 ? 'Vos' : (ronda.ganador === 1 ? nombre : (ronda.ganador === 'parda' ? 'Parda' : ''));

  return `
    <article class="hist-ronda">
      <header class="hist-ronda-header">
        <strong>Ronda ${ronda.ronda}</strong>
        ${ganadorRonda ? `<span class="hist-ronda-ganador">Ganó ${escapar(ganadorRonda)}${ronda.puntos ? ` (+${ronda.puntos})` : ''}</span>` : ''}
      </header>
      ${(inicialesJ || inicialesR) ? `<div class="hist-iniciales"><span>Vos: ${inicialesJ}</span><span>${escapar(nombre)}: ${inicialesR}</span></div>` : ''}
      <div class="hist-bazas">${bazas || '<em>Sin bazas registradas</em>'}</div>
      ${cantados ? `<ul class="hist-cantados">${cantados}</ul>` : ''}
    </article>`;
}

export function renderHistorialCartas(rondas, nombreRival = 'Rival') {
  if (!rondas || rondas.length === 0) return '<p class="hist-vacio">Todavía no hay rondas registradas.</p>';
  // últimas 10, más reciente arriba
  const ordenadas = [...rondas].slice(-10).reverse();
  return ordenadas.map((r) => renderRondaHistorial(r, nombreRival)).join('');
}

function escapar(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
