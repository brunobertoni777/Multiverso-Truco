// ETAPA 12H — Panel aparte "Cartas jugadas".
// Sólo cartas: sin texto en pantalla, sin números sueltos, sin rótulos.
// Se entiende por posición + efectos visuales. Sólo capa visual; alimentada por
// eventos del bus. NO toca motor, IA ni economía.
//
// Eventos consumidos: carta_jugada, baza_resuelta, ronda_terminada, partida_nueva
// (+ ronda_nueva / motor:reparto como compatibilidad).
//
// Layout 2 filas x 3 columnas: fila superior = jugador, inferior = rival; cada
// columna = una baza (izq->der). Cartas de una baza enfrentadas. Casillero vacío
// con contorno punteado + dorso baja opacidad. Baza en curso pulsa suavemente.
//
// Estados sin texto: ganadora = color pleno + resplandor dorado; perdedora =
// grises + más chica; parda = color pleno + borde neutro; carta nueva = 400ms.
// Rondas anteriores arriba: miniaturas apiladas (últimas 5), borde dorado si
// ganó jugador / gris azulado si ganó rival; hover/touch expande panel flotante.
// Ampliar 3x sin tapar botones. `aria-label` sin mostrar texto. Teclado + H.
// Carta del rival sólo cuando se juega; nunca filtra cartas no jugadas.
// `prefers-reduced-motion`: sin animaciones, sólo cambios de color.

import { on } from '../events.js';
import { dibujarCarta, dibujarDorso } from '../cards/cartasSvg.js';

export const PANEL_CARTAS_CSS = 'panelCartas.css';
export const MAX_RONDAS_ANTERIORES = 5;
export const ANIM_NUEVA_MS = 400;
export const ANIM_RONDA_MS = 300;

// memoria en sesión (no toca storage externo, no toca motor).
const memoriaPanel = { visible: true, movilAbierto: false };

function reducedMotion() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function ensureCss() {
  if (typeof document === 'undefined') return;
  if (document.querySelector('link[data-panel-cartas-css]')) return;
  const base = (import.meta && import.meta.url) ? new URL('.', import.meta.url).href : './';
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL(PANEL_CARTAS_CSS, base).href;
  link.setAttribute('data-panel-cartas-css', '');
  document.head.appendChild(link);
}

function claveCarta(c) { return c ? `${c.palo}-${c.valor}` : 'dorso'; }

function nombrePalo(c) { return c ? c.palo : ''; }

function svgCarta(carta) {
  if (!carta) return dibujarDorso();
  return dibujarCarta(carta.palo, carta.valor);
}

// aria-label según quien, baza, carta, estado. Nunca se muestra en pantalla.
function ariaLabel({ quien, baza, carta, estado }) {
  const quienTxt = quien === 0 ? 'Tu carta' : 'Carta del rival';
  const bazaTxt = `baza ${baza}`;
  if (!carta) return `${quienTxt}, ${bazaTxt}: casillero vacío`;
  const cartaTxt = `${carta.valor} de ${carta.palo}`;
  const estadoTxt = estado === 'ganada' ? 'ganó la baza'
    : estado === 'perdida' ? 'perdió la baza'
      : estado === 'parda' ? 'parda'
        : estado === 'jugando' ? 'en juego' : 'jugada';
  return `${quienTxt}, ${bazaTxt}: ${cartaTxt}, ${estadoTxt}`;
}

function bazaVacia(n) {
  return { n, jugador: null, rival: null, estado: 'pendiente', resultado: null, parda: false };
}

function rondaVacia(ronda = 1) {
  return { ronda, bazas: [bazaVacia(1), bazaVacia(2), bazaVacia(3)], ganador: null };
}

export function crearPanelCartas(opciones = {}) {
  const {
    contenedor = null,            // elemento donde montar
    montadoEnLog = false,         // si reemplaza pestaña log; no dejar dos
    nombreRival = 'Rival',
    prefijo = 'panel-cartas'
  } = opciones;

  let raiz = null;
  let actual = rondaVacia(1);
  let rondasAnteriores = [];
  let visible = memoriaPanel.visible;
  let movilAbierto = memoriaPanel.movilAbierto;
  let reduced = reducedMotion();
  let montado = false;
  let nuevaFlash = null;          // clave de carta nueva para 400ms
  let nuevaTimer = null;
  let rondaAnimTimer = null;
  let escuchas = [];
  let rondaEnTransicion = null;
  let expandida = null;           // {origen, clave} panel flotante

  function root() { return raiz || (typeof document !== 'undefined' ? document.querySelector(`#${prefijo}`) : null); }

  function montar() {
    if (montado || !contenedor || typeof document === 'undefined') return;
    ensureCss();
    const aside = document.createElement('aside');
    aside.id = prefijo;
    aside.className = `panel-cartas ${montadoEnLog ? 'panel-cartas-log' : ''} ${visible ? '' : 'panel-cartas-oculta'} ${movilAbierto ? 'panel-cartas-movil-abierto' : ''}`;
    aside.setAttribute('aria-label', 'Cartas jugadas');
    aside.innerHTML = `
      <div class="panel-cartas-rondas" id="${prefijo}-rondas"></div>
      <div class="panel-cartas-marco">
        <div class="panel-cartas-grid" id="${prefijo}-grid"></div>
      </div>
      <div class="panel-cartas-flotante hidden" id="${prefijo}-flotante"></div>
    `;
    // lengüeta celular + botones ocultar/mostrar (sin texto en la grilla; aria sí)
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'panel-cartas-tab';
    tab.id = `${prefijo}-tab`;
    tab.setAttribute('aria-label', 'Cartas jugadas');
    tab.title = 'Cartas jugadas';
    tab.textContent = '▤';
    raiz = aside;
    contenedor.appendChild(aside);
    contenedor.appendChild(tab);
    montado = true;

    tab.addEventListener('click', () => { movilAbierto = !movilAbierto; memoriaPanel.movilAbierto = movilAbierto; render(); });
    // cerrar tocando afuera (hoja inferior móvil)
    document.addEventListener('pointerdown', onPointerDownOutside, true);
    render();
  }

  function onPointerDownOutside(ev) {
    if (!movilAbierto) return;
    const el = root(); if (!el) return;
    if (el.contains(ev.target)) return;
    const tab = typeof document !== 'undefined' ? document.querySelector(`#${prefijo}-tab`) : null;
    if (tab && tab.contains(ev.target)) return;
    movilAbierto = false; memoriaPanel.movilAbierto = false; render();
  }

  function desmontar() {
    for (const q of escuchas) { try { q(); } catch (_) {} }
    escuchas = [];
    if (typeof document !== 'undefined') document.removeEventListener('pointerdown', onPointerDownOutside, true);
    if (nuevaTimer) clearTimeout(nuevaTimer);
    if (rondaAnimTimer) clearTimeout(rondaAnimTimer);
    nuevaTimer = null; rondaAnimTimer = null;
    if (raiz && raiz.parentNode) raiz.parentNode.removeChild(raiz);
    const tab = typeof document !== 'undefined' ? document.querySelector(`#${prefijo}-tab`) : null;
    if (tab && tab.parentNode) tab.parentNode.removeChild(tab);
    raiz = null; montado = false;
  }

  // --- estado alimentado por eventos del bus (no por motor interno) ---
  function setCarta(quien, carta, baza) {
    const idx = clampBaza(baza);
    const b = actual.bazas[idx];
    if (quien === 0) b.jugador = carta || null;
    else b.rival = carta || null;        // rival sólo cuando se juega
    if (b.estado === 'pendiente') b.estado = 'jugando';
    // flash 400ms para carta que acaba de jugarse
    const clave = `${quien}:${claveCarta(carta)}:${idx}`;
    nuevaFlash = clave;
    if (nuevaTimer) clearTimeout(nuevaTimer);
    nuevaTimer = setTimeout(() => { nuevaFlash = null; render(); }, reduced ? 0 : ANIM_NUEVA_MS);
    render();
  }

  function setBazaResuelta(payload = {}) {
    const idx = clampBaza(payload.baza ?? payload.indice ?? payload.n ?? 0);
    const b = actual.bazas[idx];
    const parda = payload.parda === true || payload.ganador === 'parda';
    const ganador = parda ? 'parda' : (payload.ganador ?? payload.quienGano ?? null);
    b.resultado = ganador;
    b.parda = parda;
    if (parda) b.estado = 'parda';
    else if (ganador === 0) b.estado = 'ganadora-jugador';
    else if (ganador === 1) b.estado = 'ganadora-rival';
    else b.estado = 'resuelta';
    // rellena cartas si vienen
    if (payload.jugador || payload.cartaJugador) b.jugador = payload.jugador || payload.cartaJugador;
    if (payload.rival || payload.cartaRival) b.rival = payload.rival || payload.cartaRival;
    render();
  }

  function rondaTerminada(payload = {}) {
    actual.ganador = payload.ganador ?? payload.quienGano ?? null;
    // animación corta 300ms; la grilla actual pasa a rondas anteriores y queda vacía.
    rondaEnTransicion = { ...actual, bazas: actual.bazas.map((b) => ({ ...b })) };
    render();
    if (rondaAnimTimer) clearTimeout(rondaAnimTimer);
    const ms = reduced ? 0 : ANIM_RONDA_MS;
    rondaAnimTimer = setTimeout(() => {
      rondasAnteriores.push({ ...rondaEnTransicion, ganador: actual.ganador });
      while (rondasAnteriores.length > MAX_RONDAS_ANTERIORES) rondasAnteriores.shift();
      actual = rondaVacia((payload.ronda || actual.ronda || 1) + 1);
      rondaEnTransicion = null;
      render();
    }, ms);
  }

  function partidaNueva(payload = {}) {
    actual = rondaVacia(payload.ronda || 1);
    rondasAnteriores = [];
    nuevaFlash = null;
    rondaEnTransicion = null;
    if (nuevaTimer) clearTimeout(nuevaTimer);
    if (rondaAnimTimer) clearTimeout(rondaAnimTimer);
    render();
  }

  function rondaNueva(payload = {}) {
    actual = rondaVacia(payload.ronda || actual.ronda || 1);
    render();
  }

  function clampBaza(n) { return Math.max(0, Math.min(2, Number(n) || 0)); }

  // --- render ---
  function render() {
    const el = root(); if (!el || !montado) return;
    el.classList.toggle('panel-cartas-oculta', !visible);
    el.classList.toggle('panel-cartas-movil-abierto', movilAbierto);
    el.classList.toggle('panel-cartas-reducido', reduced);
    el.classList.toggle('panel-cartas-transicion', Boolean(rondaEnTransicion) && !reduced);
    // rondas anteriores arriba
    renderRondas(el);
    renderGrid(el);
    renderFlotante(el);
    // lengüeta destella si carta nueva con panel cerrado
    const tab = typeof document !== 'undefined' ? document.querySelector(`#${prefijo}-tab`) : null;
    if (tab) tab.classList.toggle('panel-cartas-tab-flash', !visible || !movilAbierto ? Boolean(nuevaFlash) : false);
  }

  function renderRondas(el) {
    const cont = el.querySelector(`#${prefijo}-rondas`); if (!cont) return;
    cont.innerHTML = rondasAnteriores.slice(-MAX_RONDAS_ANTERIORES).map((r) => miniRonda(r)).join('');
    cont.querySelectorAll('[data-ronda]').forEach((mini) => {
      const ronda = rondasAnteriores.find((r) => String(r.ronda) === mini.dataset.ronda);
      const abrir = () => { expandida = ronda; render(); };
      const cerrar = () => { expandida = null; render(); };
      mini.addEventListener('mouseenter', abrir);
      mini.addEventListener('focus', abrir);
      mini.addEventListener('mouseleave', cerrar);
      mini.addEventListener('blur', cerrar);
      mini.addEventListener('click', () => { expandida = ronda; render(); });
      mini.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } if (e.key === 'Escape') cerrar(); });
    });
  }

  function miniRonda(r) {
    const ganado = r.ganador === 0 ? 'mini-ganada' : (r.ganador === 1 ? 'mini-perdida' : 'mini-neutra');
    const minis = r.bazas.filter((b) => b.jugador || b.rival).map((b) => `<span class="mini-carta-slot"><span class="mini-carta-img">${svgCarta(b.jugador)}</span></span>`).join('');
    return `<button type="button" class="panel-cartas-ronda-mini ${ganado}" data-ronda="${r.ronda}" aria-label="Ronda anterior, ganó ${r.ganador === 0 ? 'tu' : 'rival'}">${minis}</button>`;
  }

  function renderGrid(el) {
    const cont = el.querySelector(`#${prefijo}-grid`); if (!cont) return;
    let html = '';
    // 2 filas x 3 columnas: fila superior jugador, inferior rival; columna=baza.
    for (const quien of [0, 1]) {
      for (let baza = 1; baza <= 3; baza++) {
        const b = actual.bazas[baza - 1] || bazaVacia(baza);
        const carta = quien === 0 ? b.jugador : b.rival;
        html += cartaHTML({ quien, baza, carta, estado: estadoCarta(b, quien), key: `${quien}:${claveCarta(carta)}:${baza - 1}` });
      }
    }
    cont.innerHTML = html;
    bindCardEvents(cont);
  }

  // estado por carta según resultado de baza
  function estadoCarta(b, quien) {
    if (b.parda) return 'parda';
    if (b.estado === 'ganadora-jugador') return quien === 0 ? 'ganada' : 'perdida';
    if (b.estado === 'ganadora-rival') return quien === 1 ? 'ganada' : 'perdida';
    if (b.estado === 'jugando') return 'jugando';
    if (!b.resultado) return 'pendiente';
    return 'pendiente';
  }

  function cartaHTML({ quien, baza, carta, estado, key }) {
    const vacia = !carta;
    const clases = [
      'panel-carta',
      `panel-carta-${quien === 0 ? 'jugador' : 'rival'}`,
      `estado-${estado}`,
      `baza-${baza}`,
      vacia ? 'panel-carta-vacia' : '',
      key === nuevaFlash ? 'panel-carta-nueva' : '',
      estado === 'ganada' ? 'ganadora' : estado === 'perdida' ? 'perdedora' : '',
      estado === 'parda' ? 'parda' : ''
    ].filter(Boolean).join(' ');
    const label = ariaLabel({ quien, baza, carta, estado });
    return `
      <div class="panel-carta-slot">
        <div class="${clases}" tabindex="0" role="img" aria-label="${escapar(label)}" data-key="${escapar(key)}">
          <span class="panel-carta-img">${vacia ? dibujarDorso() : svgCarta(carta)}</span>
          ${vacia ? '<span class="panel-carta-empty-dorso" aria-hidden="true"></span>' : ''}
        </div>
      </div>`;
  }

  function bindCardEvents(cont) {
    cont.querySelectorAll('.panel-carta').forEach((c) => {
      const show = () => { c.classList.add('panel-carta-ampliada'); };
      const hide = () => { c.classList.remove('panel-carta-ampliada'); };
      c.addEventListener('mouseenter', show);
      c.addEventListener('mouseleave', hide);
      c.addEventListener('focus', show);
      c.addEventListener('blur', hide);
      // mantener el dedo (pointerdown) amplía; soltar quita
      c.addEventListener('pointerdown', () => c.classList.add('panel-carta-ampliada'));
      c.addEventListener('pointerup', hide);
      c.addEventListener('pointercancel', hide);
      c.addEventListener('pointerleave', hide);
    });
  }

  function renderFlotante(el) {
    const cont = el.querySelector(`#${prefijo}-flotante`); if (!cont) return;
    if (!expandida) { cont.classList.add('hidden'); cont.innerHTML = ''; return; }
    cont.classList.remove('hidden');
    cont.innerHTML = gridHTML(expandida, 'flotante');
    bindCardEvents(cont);
  }

  function gridHTML(ronda, suf) {
    let html = '';
    for (const quien of [0, 1]) {
      for (let baza = 1; baza <= 3; baza++) {
        const b = ronda.bazas[baza - 1] || bazaVacia(baza);
        const carta = quien === 0 ? b.jugador : b.rival;
        html += cartaHTML({ quien, baza, carta, estado: estadoCarta(b, quien), key: `f${quien}:${claveCarta(carta)}:${baza - 1}` });
      }
    }
    return `<div class="panel-cartas-grid panel-cartas-grid-${suf}">${html}</div>`;
  }

  // --- ocultar/mostrar + tecla H + memoria ---
  function toggle() { visible = !visible; memoriaPanel.visible = visible; render(); return visible; }
  function mostrar() { visible = true; memoriaPanel.visible = true; render(); return true; }
  function ocultar() { visible = false; memoriaPanel.visible = false; render(); return false; }
  function setVisible(v) { visible = Boolean(v); memoriaPanel.visible = visible; render(); return visible; }

  function onKeyDown(ev) {
    if (ev.target && /INPUT|SELECT|TEXTAREA|BUTTON/.test(ev.target.tagName)) return;
    if (ev.key === 'h' || ev.key === 'H') { ev.preventDefault(); toggle(); }
  }

  function conectar() {
    escuchas.push(on('carta_jugada', (p = {}) => {
      const quien = p.quien ?? p.jugador ?? 0;
      const carta = p.carta || null;
      const baza = p.baza ?? p.indice ?? null;
      setCarta(quien, carta, baza ?? actual.bazas.filter((b) => quien === 0 ? b.jugador : b.rival).length);
    }));
    escuchas.push(on('baza_resuelta', (p = {}) => setBazaResuelta(p)));
    escuchas.push(on('ronda_terminada', (p = {}) => rondaTerminada(p)));
    escuchas.push(on('partida_nueva', (p = {}) => partidaNueva(p)));
    // compatibilidad
    escuchas.push(on('ronda_nueva', (p = {}) => rondaNueva(p)));
    escuchas.push(on('motor:reparto', () => {})); // no filtra; no añade cartas
    if (typeof window !== 'undefined') window.addEventListener('keydown', onKeyDown);
    return () => { try { /* se limpia en dispose */ } catch (_) {} };
  }

  function dispose() {
    for (const q of escuchas) { try { q(); } catch (_) {} }
    escuchas = [];
    if (typeof window !== 'undefined') window.removeEventListener('keydown', onKeyDown);
    desmontar();
  }

  // montar + conectar
  montar();
  conectar();
  render();

  return {
    conectar,
    dispose,
    render,
    toggle,
    mostrar,
    ocultar,
    setVisible,
    abrirMovil() { movilAbierto = true; memoriaPanel.movilAbierto = true; render(); },
    cerrarMovil() { movilAbierto = false; memoriaPanel.movilAbierto = false; render(); },
    setCarta, setBazaResuelta, rondaTerminada, partidaNueva,
    get visible() { return visible; },
    get rondaActual() { return actual; },
    get rondasAnteriores() { return rondasAnteriores.map((r) => ({ ...r })); },
    get ultimas5() { return rondasAnteriores.slice(-MAX_RONDAS_ANTERIORES); },
    lista() { return [...rondasAnteriores]; },
    obtenerRondas() { return rondasAnteriores.slice(-MAX_RONDAS_ANTERIORES); },
    get reducido() { return reduced; },
    setReducido(v) { reduced = Boolean(v); render(); },
    get memoria() { return { ...memoriaPanel }; }
  };
}

function escapar(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
