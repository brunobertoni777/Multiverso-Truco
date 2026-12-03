// Vista de partida 3D. Reutiliza exactamente el motor, la IA, el bus de eventos,
// jugadasLegales y los módulos existentes de audio/economía/diálogos.
// La capa HTML actual queda superpuesta al canvas de Three.js.

import { nuevaPartida, repartir, jugadasLegales, aplicarJugada, FASES } from '../engine/motor.js';
import { obtenerRival } from '../data/rivales.js';
import { decidirJugada, crearEstadoIA, actualizarEstadoIA, obtenerDelay } from '../ai/ia.js';
import { CHAMUYOS, crearMemoriaRival, crearEstadoChamuyo, usarChamuyo } from '../ai/viveza.js';
import { obtenerDialogo, evaluarTell } from '../dialogs/dialogos.js';
import { desbloquearAudio, setSilencio, iniciarAmbiente, detenerAmbiente, sonidoTick } from '../audio/audio.js';
import { on, emit } from '../events.js';
import { crearEconomia } from '../economy/monedas.js';
import { crearEscena, normalizarCalidad } from './escena.js';
import { crearVistaCartas } from './cartas3d.js';
import { crearControles3d } from './controles3d.js';
import { crearPersonaje3d } from './personajes.js';
import { crearEfectos3d } from './efectos3d.js';
import { elegirEscenarioConVariante } from '../data/escenariosBodegon.js';
import { obtenerEscenario } from '../data/escenarios.js';
import { dibujarCarta } from '../cards/cartasSvg.js';
import { crearHistorialCartas } from './historialCartas3d.js';
import { crearPanelCartas } from '../ui/panelCartas.js';
import { montarManoHud } from '../ui/manoHud.js';
import { crearColaMensajes, esGritoCorto } from './mensajes3d.js';
import { crearGloboRival } from '../ui/globoRival.js';
import { crearCartelResultado } from '../ui/cartelResultado.js';
import { renderRepasoRondaDesdeHistorial } from '../ui/repasoModal.js';
import {
  RITMOS_JUEGO,
  normalizarRitmo,
  msFinRonda,
  msRecoger
} from './ritmo3d.js';
import {
  PRESETS_CAMARA,
  PRESET_DEFECTO,
  cajaEncuadreTotal,
  cajaRival,
  cajaMesa,
  cajaBazas,
  TRANSICION_CAMARA_MS
} from './camara.js';

// Reexportado para los tests: la vista 3D usa las mismas funciones del motor,
// no una copia de las reglas.
export const MOTOR_3D = { nuevaPartida, repartir, jugadasLegales, aplicarJugada, FASES };

const ETIQUETAS_JUGADA = {
  CANTAR_ENVIDO: 'Envido',
  CANTAR_REAL_ENVIDO: 'Real Envido',
  CANTAR_FALTA_ENVIDO: 'Falta Envido',
  CANTAR_FLOR: 'Flor',
  CANTAR_CONTRAFLOR: 'Contraflor',
  CANTAR_CONTRAFLOR_RESTO: 'Contraflor al Resto',
  CANTAR_TRUCO: 'Truco',
  CANTAR_RETRUCO: 'Retruco',
  CANTAR_VALE_CUATRO: 'Vale Cuatro',
  QUIERO: 'Quiero',
  NO_QUIERO: 'No quiero',
  IRSE_AL_MAZO: 'Irse al mazo'
};

const EV_MAP = {
  CANTAR_ENVIDO: 'envido',
  CANTAR_REAL_ENVIDO: 'envido',
  CANTAR_FALTA_ENVIDO: 'envido',
  CANTAR_TRUCO: 'truco',
  CANTAR_RETRUCO: 'truco',
  CANTAR_VALE_CUATRO: 'truco',
  QUIERO: 'quiero',
  NO_QUIERO: 'no_quiero'
};

function renderGrupoFosforos(n) {
  const palos = [];
  if (n >= 1) palos.push('<line x1="4" y1="4" x2="4" y2="20" stroke="#f2e6c9" stroke-width="2.2"/><circle cx="4" cy="4" r="1.8" fill="#7a1f2b"/>');
  if (n >= 2) palos.push('<line x1="4" y1="20" x2="20" y2="20" stroke="#f2e6c9" stroke-width="2.2"/><circle cx="20" cy="20" r="1.8" fill="#7a1f2b"/>');
  if (n >= 3) palos.push('<line x1="20" y1="20" x2="20" y2="4" stroke="#f2e6c9" stroke-width="2.2"/><circle cx="20" cy="4" r="1.8" fill="#7a1f2b"/>');
  if (n >= 4) palos.push('<line x1="20" y1="4" x2="4" y2="4" stroke="#f2e6c9" stroke-width="2.2"/><circle cx="4" cy="4" r="1.8" fill="#7a1f2b"/>');
  if (n >= 5) palos.push('<line x1="3" y1="19" x2="21" y2="5" stroke="#c9a24b" stroke-width="2.2"/>');
  return `<svg width="24" height="24" viewBox="0 0 24 24" class="inline-block" aria-hidden="true">${palos.join('')}</svg>`;
}

function renderFosforos(puntos, objetivo) {
  const grupos = [];
  let rest = puntos;
  while (rest > 0) {
    const g = Math.min(5, rest);
    grupos.push(renderGrupoFosforos(g));
    rest -= g;
  }
  const etiqueta = objetivo === 30
    ? (puntos >= 15 ? `Buenas (${puntos - 15})` : `Malas (${puntos})`)
    : `${puntos}/${objetivo}`;
  return `<div class="flex flex-wrap items-center gap-1">${grupos.join('')}<span class="text-xs ml-1 text-[#c9a24b]">${etiqueta}</span></div>`;
}

function clonarCarta(c) {
  return c ? { palo: c.palo, valor: c.valor } : null;
}

function hayWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch (_) {
    return false;
  }
}

function prefiereMovimientoReducido() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function renderMesa3D(container, config, onCambiarRival, opciones = {}) {
  if (!hayWebGL()) {
    setTimeout(() => {
      if (opciones.onFallback) {
        opciones.onFallback('Tu dispositivo no soporta WebGL. Volvemos a la vista 2D.');
      }
    }, 30);
    return () => {};
  }

  const reducido = prefiereMovimientoReducido();
  const rival = obtenerRival(config.rivalId);
  const calidadInicial = normalizarCalidad(config.calidad3d);
  const eco = config.eco || crearEconomia(Number(config.saldo) || 0);

  // La variante bodegón hereda la probabilidad configurable de la etapa 11C.
  // La elección se guarda por rival para que alternar 2D/3D no vuelva a tirar
  // los dados ni cambie el detalle a mitad de partida.
  const probabilidadVariante = Number.isFinite(config.probVarianteBodegon)
    ? config.probVarianteBodegon
    : 0.25;
  const eleccionPrevia = config.escenario3dEleccion;
  let escenarioId;
  let detalleBodegon;
  if (eleccionPrevia && eleccionPrevia.rivalId === rival.id) {
    escenarioId = config.escenario3dId || eleccionPrevia.escenarioId;
    detalleBodegon = eleccionPrevia.detalleRival;
  } else {
    const eleccionEscenario = elegirEscenarioConVariante(
      rival.escenarioId,
      rival.id,
      probabilidadVariante
    );
    escenarioId = config.escenario3dId || eleccionEscenario.escenarioId;
    // El runtime 3D indexa los detalles por id de rival; la descripción de
    // VARIANTES_BODEGON es texto para la vista 2D.
    detalleBodegon = eleccionEscenario.esVarianteBodegon ? rival.id : null;
    config.escenario3dEleccion = {
      rivalId: rival.id,
      escenarioId,
      detalleRival: detalleBodegon
    };
  }

  let estado = repartir(nuevaPartida({ objetivo: config.objetivo, flor: config.flor }));
  let estadoIA = crearEstadoIA();
  let memoria = crearMemoriaRival();
  let chamuyo = crearEstadoChamuyo();
  let historialRonda = [];  // charla/log de ronda
  let logChat = [];         // cada frase del rival: "Dross: …"
  // historial de cartas jugadas alimentado por el bus; últimas 10 rondas.
  const historial = crearHistorialCartas({ nombreRival: rival.nombre });
  historial.conectar();
  let silencio = !config.sonido;
  let iaTimer = null;
  let globoTimer = null;
  let logAbierto = false;
  let ritmo = normalizarRitmo(config.ritmo);
  let textoGrande = Boolean(config.textoGrande);
  let logPestana = 'charla';
  let finRondaTimer = null;
  let recogiendoMesa = false;
  // ETAPA 12K: el marcador visible se actualiza recién al cerrar el cartel.
  let puntosHUD = [estado.puntos[0], estado.puntos[1]];
  let puntosLatidoTimer = null;
  let reaccionFinPendiente = false;
  let continuarSolicitado = false;
  let activo = true;
  let fallado = false;
  // ETAPA 12G: preset de cámara en memoria + debug.
  let camaraPresetActual = (config.camaraPreset && PRESETS_CAMARA[config.camaraPreset]) ? config.camaraPreset : PRESET_DEFECTO;
  let debugCamara = false;

  let escena = null;
  let vista = null;
  let personaje = null;
  let controles = null;
  let efectos = null;
  let panelCartas = null;
  let manoHud = null;
  let globoRival = null;
  let cartelResultado = null;
  let quitarAclarado = null;
  let raf = null;
  let observadorResize = null;
  let ultimoFrame = 0;
  let framesVentana = 0;
  let inicioVentana = 0;
  let inicioEscena = 0;
  let bajoFpsDesde = 0;

  container.innerHTML = `
    <div id="mesa3d-root" class="mesa3d-root ${textoGrande ? 'texto-grande' : ''}">
      <canvas id="lienzo3d" class="mesa3d-canvas" aria-hidden="true"></canvas>
      <div class="mesa3d-velo" aria-hidden="true"></div>
      <div id="transicion3d" class="mesa3d-transicion" aria-hidden="true"></div>

      <div class="mesa3d-ui">
        <header class="mesa3d-header">
          <div class="mesa3d-ficha-rival">
            <span id="avatar-ia" class="text-2xl inline-block">${rival.avatar}</span>
            <div class="min-w-0">
              <div class="font-titulo text-sm sm:text-base truncate">${rival.nombre}</div>
              <div id="ind-estado-ia" class="text-[11px] text-[#c9a24b]"></div>
              <div id="saldo-monedas" class="text-[11px] text-[#c9a24b]">🪙 ${eco.saldo}</div>
            </div>
          </div>

          <div class="tablita-fosforos flex flex-wrap items-center gap-3 sm:gap-4 text-xs">
            <div><span class="font-bold">Nosotros:</span> <span id="pts-j0"></span></div>
            <div><span class="font-bold">Ellos:</span> <span id="pts-j1"></span></div>
          </div>

          <div class="mesa3d-acciones">
            <button id="btn-silencio" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Alternar silencio">${silencio ? '🔇' : '🔊'}</button>
            <button id="btn-log-toggle" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Mostrar u ocultar historial">Log</button>
            <button id="btn-cartas-toggle" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Cartas jugadas">Cartas</button>
            <button id="btn-texto-grande" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Texto grande" aria-pressed="${textoGrande}">Aa+</button>
            <label class="mesa3d-ritmo"><span class="sr-only">Ritmo del juego</span>
              <select id="opt-ritmo" class="btn-madera text-[11px] py-1 px-1.5" aria-label="Ritmo del juego">
                <option value="lento" ${ritmo === 'lento' ? 'selected' : ''}>Lento</option>
                <option value="normal" ${ritmo === 'normal' ? 'selected' : ''}>Normal</option>
                <option value="rapido" ${ritmo === 'rapido' ? 'selected' : ''}>Rápido</option>
              </select>
            </label>
            <label class="mesa3d-ritmo"><span class="sr-only">Cámara</span>
              <select id="opt-camara-preset" class="btn-madera text-[11px] py-1 px-1.5" aria-label="Preset de cámara">
                ${Object.values(PRESETS_CAMARA).map((p) => `<option value="${p.id}" ${camaraPresetActual === p.id ? 'selected' : ''}>${p.nombre}</option>`).join('')}
              </select>
            </label>
            <select id="opt-calidad-3d" class="btn-madera text-[11px] py-1 px-1.5" aria-label="Calidad de la vista 3D">
              <option value="alta" ${calidadInicial === 'alta' ? 'selected' : ''}>Alta</option>
              <option value="media" ${calidadInicial === 'media' ? 'selected' : ''}>Media</option>
              <option value="baja" ${calidadInicial === 'baja' ? 'selected' : ''}>Baja</option>
            </select>
            <button id="btn-vista2d" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Cambiar a vista 2D">Vista 2D</button>
            <button id="btn-reiniciar" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Reiniciar partida">Reiniciar</button>
            <button id="btn-cambiar-rival" type="button" class="btn-madera text-xs px-2.5 py-1.5" aria-label="Cambiar rival">Rival</button>
          </div>
        </header>

        <main class="mesa3d-main">
          <div class="mesa3d-centro" aria-hidden="true"></div>
          <div class="mesa3d-pie">
            <div id="ind-baza" class="text-[11px] sm:text-xs uppercase tracking-wider text-[#f2e6c9]/80 text-center"></div>
            <div id="ind-turno" class="mesa3d-estado" role="status" aria-live="polite"></div>
            <p class="mesa3d-ayuda text-[10px] sm:text-[11px] text-[#f2e6c9]/60 text-center">
              Tocá una carta · doble clic o mantené para azotar · ← → y Enter
            </p>
            <!-- ETAPA 12J: mano del jugador en HUD HTML, sobre acciones, no en 3D -->
            <div id="mano-hud" class="mano-hud-wrap" aria-label="Tu mano"></div>
            <div id="botones-contextuales" class="flex flex-wrap justify-center gap-2"></div>
            <div id="panel-chamuyo" class="flex flex-wrap justify-center gap-1.5"></div>
          </div>
        </main>

        <aside id="panel-log" class="veta-madera border-2 border-[#c9a24b] rounded-xl p-3 w-64 text-xs hidden lg:block mesa3d-log">
          <h3 class="font-titulo text-sm text-[#c9a24b] mb-2">Historial de ronda</h3>
          <div id="log-apuestas" class="mb-2 text-[#f2e6c9]/90"></div>
          <ul id="log-lista" class="space-y-1 max-h-48 overflow-y-auto"></ul>
          <h4 class="font-titulo text-xs text-[#c9a24b] mt-3 mb-1">Charla</h4>
          <ul id="log-chat" class="space-y-1 max-h-40 overflow-y-auto log-chat"></ul>
        </aside>

        <div id="resumen-accesible" class="sr-only" aria-live="polite"></div>
      </div>

      <div id="carga3d" class="mesa3d-carga">Preparando la mesa…</div>
      <!-- ETAPA 12J: ampliar carta de la mesa en HUD 3x, no tapa botones -->
      <div id="carta-ampliada" class="carta-ampliada hidden" aria-live="polite" aria-hidden="true"></div>

      <div id="camara-debug" class="camara-debug hidden" role="region" aria-label="Depuración de cámara">
        <div class="camara-debug-titulo">Cámara (C / ?debug=1)</div>
        <label>pitch <input id="cam-pitch" type="range" min="0" max="89" step="0.5" /><span id="cam-pitch-v"></span></label>
        <label>altura <input id="cam-altura" type="range" min="0.6" max="4" step="0.01" /><span id="cam-altura-v"></span></label>
        <label>distancia <input id="cam-distancia" type="range" min="0.5" max="4" step="0.01" /><span id="cam-distancia-v"></span></label>
        <label>FOV <input id="cam-fov" type="range" min="20" max="100" step="0.5" /><span id="cam-fov-v"></span></label>
        <div id="cam-valores" class="cam-valores"></div>
        <button id="btn-camara-copiar" type="button" class="btn-madera text-xs">Copiar valores</button>
      </div>
    </div>
  `;

  const root = container.querySelector('#mesa3d-root');
  // ETAPA 12H: panel aparte "Cartas jugadas". Reemplaza pestaña "Cartas" 12E.
  panelCartas = crearPanelCartas({ contenedor: root, nombreRival: rival.nombre, prefijo: 'panel-cartas' });
  const canvas = container.querySelector('#lienzo3d');
  const avatarEl = container.querySelector('#avatar-ia');
  const cargaEl = container.querySelector('#carga3d');
  const botonesEl = container.querySelector('#botones-contextuales');
  const manoHudEl = container.querySelector('#mano-hud');
  const estiloCarta = config.estiloCarta || config.estilo3d || opciones.estilo || (String(config.modo || '').includes('retro') ? 'retro' : 'toon');
  manoHud = montarManoHud(manoHudEl, {
    estilo: estiloCarta,
    reducido,
    onJugar: (indice, opts = {}) => {
      const legales = jugadasLegales(estado, 0);
      if (!legales.some((j) => j.tipo === 'JUGAR_CARTA' && j.indice === indice)) return;
      ejecutarAccion({ tipo: 'JUGAR_CARTA', indice }, 0, opts);
    },
    onAzotar: (indice) => {
      const legales = jugadasLegales(estado, 0);
      if (!legales.some((j) => j.tipo === 'JUGAR_CARTA' && j.indice === indice)) return;
      ejecutarAccion({ tipo: 'JUGAR_CARTA', indice }, 0, { azotar: true });
    }
  });
  const chamuyoEl = container.querySelector('#panel-chamuyo');
  const saldoEl = container.querySelector('#saldo-monedas');

  // ETAPA 12K: globo anclado a la cabeza del rival. Se recalcula cada cuadro
  // con la proyección de la escena, sin tocar el motor ni la IA.
  globoRival = crearGloboRival({
    root,
    nombre: rival.nombre,
    estilo: estiloCarta,
    posicion: config.posicionTexto === 'abajo' ? 'abajo' : 'lado',
    reducido,
    onCerrar: () => colaMensajes.cerrar(),
    obtenerAncla: () => {
      if (!escena) return null;
      const ancho = root.clientWidth || 1;
      const alto = root.clientHeight || 1;
      try {
        if (personaje && typeof personaje.proyectarCabeza === 'function') {
          return personaje.proyectarCabeza(escena.camara, ancho, alto);
        }
        return escena.proyectarAPantalla(escena.obtenerPosicionRival(), ancho, alto);
      } catch (_) {
        return null;
      }
    },
    obtenerObstaculos: recolectarObstaculos,
    obtenerZonaInferior: () => {
      const rectRoot = root.getBoundingClientRect();
      const pie = root.querySelector('.mesa3d-pie');
      if (!pie) return 0;
      const rect = pie.getBoundingClientRect();
      return Math.max(0, rectRoot.bottom - rect.top);
    }
  });

  function actualizarSaldo() {
    if (saldoEl) saldoEl.textContent = `🪙 ${eco.saldo}`;
  }

  const quitarSuscripcionMonedas = on('monedas_cambiadas', ({ saldo }) => {
    if (typeof saldo === 'number') eco.saldo = saldo;
    actualizarSaldo();
  });

  function registrarLog(texto) {
    historialRonda.push(texto);
  }

  function renderLog() {
    const logLista = container.querySelector('#log-lista');
    if (logLista) logLista.innerHTML = historialRonda.map((l) => `<li>• ${l}</li>`).join('');
    const logChatEl = container.querySelector('#log-chat');
    if (logChatEl) logChatEl.innerHTML = logChat.map((l) => `<li>${l}</li>`).join('');
    // ETAPA 12H: panel de cartas separado (no pestaña "Cartas" duplicada).
  }

  function registrarChat(texto) {
    logChat.push(texto);
    renderLog();
  }

  // --- Mensajes legibles (globo de diálogo) ---
  const colaMensajes = crearColaMensajes({
    ritmo,
    mostrar(mensaje) {
      globoRival.mostrar({
        texto: mensaje.texto,
        grito: Boolean(mensaje.grito) || esGritoCorto(mensaje.texto)
      });
    },
    ocultar() {
      globoRival.ocultar();
    },
    onMensaje(mensaje) {
      registrarChat(`${rival.nombre}: ${mensaje.texto}`);
    }
  });

  function mostrarGlobo(evento, tell = false) {
    const texto = obtenerDialogo(rival.id, evento);
    if (texto) colaMensajes.encolar(texto, { evento, tell, grito: esGritoCorto(texto) });
    if (avatarEl) {
      const claseTell = evaluarTell(rival.id, tell);
      avatarEl.className = `text-2xl inline-block ${claseTell}`;
    }
    if (personaje) personaje.alEvento(evento, { mintiendo: tell });
    // Viveza: destello dorado cuando le cachás una mentira al rival (sólo visual).
    if (tell) emit('cachar_mentira', { rivalId: rival.id, evento, escenario: escenarioId });
  }

  // ETAPA 12K: cartel central de resultados. La cola de carteles es independiente
  // de la cola de mensajes: primero se cierra el resultado y recién después se
  // reanuda la charla del rival (nunca globo y cartel a la vez).
  cartelResultado = crearCartelResultado({
    root,
    nombreRival: rival.nombre,
    ritmo,
    estilo: estiloCarta,
    reducido,
    avisarBaza: Boolean(config.avisarBaza),
    obtenerDestinoPuntos: (item) => container.querySelector(
      item && item.ganador === 0 ? '#pts-j0' : '#pts-j1'
    ),
    onMostrar: () => {
      globoRival?.setPensando(false);
      globoRival?.ocultarInmediato();
      mostrarCartaAmpliada(null);
      colaMensajes.pausar();
    },
    onCerrar: (item) => aplicarPuntosCartel(item),
    onTodosCerrados: () => {
      if (reaccionFinPendiente) {
        reaccionFinPendiente = false;
        reaccionarFin();
      }
      colaMensajes.reanudar();
      if (continuarSolicitado && estado.fase === FASES.FIN_RONDA) {
        continuarSolicitado = false;
        continuarFinRonda();
      } else if (estado.fase === FASES.FIN_RONDA && !recogiendoMesa) {
        programarFinRonda();
      } else {
        programarTurnoIA();
      }
    }
  });
  cartelResultado.conectar();

  function recolectarObstaculos() {
    if (!root) return [];
    const rectRoot = root.getBoundingClientRect();
    const rects = [];
    const agregar = (el) => {
      if (!el || el.classList.contains('hidden')) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      rects.push({
        x: r.left - rectRoot.left,
        y: r.top - rectRoot.top,
        ancho: r.width,
        alto: r.height
      });
    };
    [
      '.mesa3d-header',
      '.tablita-fosforos',
      '.mesa3d-pie',
      '.mesa3d-log',
      '#panel-cartas',
      '#mano-hud',
      '#botones-contextuales',
      '#panel-chamuyo',
      '#carta-ampliada'
    ].forEach((sel) => agregar(root.querySelector(sel)));

    // Las cartas de la mesa también son obstáculo: se proyectan cada cuadro.
    if (vista && escena && escena.THREE) {
      const THREE = escena.THREE;
      const ancho = root.clientWidth || 1;
      const alto = root.clientHeight || 1;
      const v = new THREE.Vector3();
      for (const grupo of vista.obtenerCartasMesa()) {
        try {
          grupo.getWorldPosition(v);
          const p = escena.proyectarAPantalla(v, ancho, alto);
          if (p && p.visible !== false) {
            rects.push({ x: p.x - 36, y: p.y - 52, ancho: 72, alto: 104 });
          }
        } catch (_) {}
      }
    }
    return rects;
  }

  function latirMarcador() {
    const tabla = container.querySelector('.tablita-fosforos');
    if (!tabla) return;
    tabla.classList.remove('puntos-latido');
    void tabla.offsetWidth;
    tabla.classList.add('puntos-latido');
    if (puntosLatidoTimer) clearTimeout(puntosLatidoTimer);
    puntosLatidoTimer = setTimeout(() => {
      tabla.classList.remove('puntos-latido');
      puntosLatidoTimer = null;
    }, 460);
  }

  function aplicarPuntosCartel(item) {
    if (!item) return;
    let deltaJugador = Number(item.deltaJugador) || 0;
    let deltaRival = Number(item.deltaRival) || 0;
    if (!deltaJugador && !deltaRival
      && Number.isFinite(item.puntosJugador) && Number.isFinite(item.puntosRival)) {
      deltaJugador = item.puntosJugador - puntosHUD[0];
      deltaRival = item.puntosRival - puntosHUD[1];
    }
    if (!deltaJugador && !deltaRival) return;
    const objetivo = estado.config.objetivo;
    puntosHUD = [
      Math.max(0, Math.min(objetivo, puntosHUD[0] + deltaJugador)),
      Math.max(0, Math.min(objetivo, puntosHUD[1] + deltaRival))
    ];
    actualizarHUD();
    renderBotones();
    latirMarcador();
    emit('puntos_sumados', {
      puntosJugador: puntosHUD[0],
      puntosRival: puntosHUD[1],
      deltaJugador,
      deltaRival,
      origen: item.origen || item.tipo,
      diferido: true
    });
  }

  function resetVisualesPartida() {
    if (iaTimer) { clearTimeout(iaTimer); iaTimer = null; }
    if (finRondaTimer) { clearTimeout(finRondaTimer); finRondaTimer = null; }
    if (puntosLatidoTimer) { clearTimeout(puntosLatidoTimer); puntosLatidoTimer = null; }
    recogiendoMesa = false;
    reaccionFinPendiente = false;
    continuarSolicitado = false;
    puntosHUD = [estado.puntos[0], estado.puntos[1]];
    if (cartelResultado) cartelResultado.limpiar();
    colaMensajes.limpiar();
    globoRival?.setPensando(false);
  }

  function actualizarHUD() {
    const indEstado = container.querySelector('#ind-estado-ia');
    if (indEstado) indEstado.textContent = estadoIA.tilteado > 0 ? '🔥 Tilteado' : rival.estilo;
    if (personaje) personaje.setTilteado(estadoIA.tilteado > 0);

    const pts0 = container.querySelector('#pts-j0');
    const pts1 = container.querySelector('#pts-j1');
    if (pts0) pts0.innerHTML = renderFosforos(puntosHUD[0], estado.config.objetivo);
    if (pts1) pts1.innerHTML = renderFosforos(puntosHUD[1], estado.config.objetivo);

    // La Luz Mala usa este estado para acercarse cuando el jugador va ganando.
    if (escena) {
      escena.setEstadoJugador({
        puntosJugador: puntosHUD[0],
        puntosRival: puntosHUD[1],
        objetivo: estado.config.objetivo,
        ganando: puntosHUD[0] > puntosHUD[1]
      });
      if (efectos) efectos.setEstadoJugador({
        puntosJugador: puntosHUD[0],
        puntosRival: puntosHUD[1],
        objetivo: estado.config.objetivo,
        ganando: puntosHUD[0] > puntosHUD[1]
      });
      emit('puntos_cambiados', {
        puntosJugador: puntosHUD[0],
        puntosRival: puntosHUD[1],
        objetivo: estado.config.objetivo,
        ganando: puntosHUD[0] > puntosHUD[1]
      });
    }

    const manoTexto = estado.mano === 0 ? 'Sos mano' : `${rival.nombre} es mano`;
    const indBaza = container.querySelector('#ind-baza');
    if (indBaza) {
      indBaza.textContent = `Ronda ${estado.ronda} · Baza ${Math.min(3, estado.bazas.length + 1)}/3 · ${manoTexto}`;
    }

    const indTurno = container.querySelector('#ind-turno');
    if (indTurno) {
      if (estado.fase === FASES.FIN_RONDA) {
        indTurno.textContent = 'Ronda terminada';
      } else if (estado.fase === FASES.FIN_PARTIDA) {
        indTurno.textContent = 'Partida terminada';
      } else if (estado.fase === FASES.APUESTA_PENDIENTE && estado.apuestaPendiente) {
        indTurno.textContent = estado.apuestaPendiente.a === 0 ? 'Te toca responder' : `${rival.nombre} está pensando…`;
      } else {
        indTurno.textContent = estado.turno === 0 ? 'Tu turno' : `${rival.nombre} juega…`;
      }
    }

    const resumen = container.querySelector('#resumen-accesible');
    if (resumen) {
      const mano = estado.manos[0].map((c) => `${c.valor} de ${c.palo}`).join(', ');
      resumen.textContent = `Tu mano: ${mano || 'sin cartas'}. Puntos ${puntosHUD[0]} a ${puntosHUD[1]}.`;
    }

    const logApuestas = container.querySelector('#log-apuestas');
    if (logApuestas) logApuestas.textContent = `Truco nivel ${estado.truco.nivel} · Envido: ${estado.envido.estado}`;
    renderLog();
  }

  function renderBotones() {
    if (!botonesEl) return;

    if (estado.fase === FASES.FIN_RONDA) {
      const g = estado.ultimoEvento?.ganador;
      botonesEl.innerHTML = `
        <div class="mesa3d-estado-fin globo-filete text-sm font-bold">Fin de ronda · Ganó ${g === 0 ? 'Nosotros' : rival.nombre} (+${estado.ultimoEvento?.puntos || 1})</div>
        <button id="btn-sig-ronda" type="button" class="btn-madera text-sm" aria-label="Continuar a la siguiente ronda">Continuar</button>
      `;
      botonesEl.querySelector('#btn-sig-ronda').addEventListener('click', () => continuarFinRonda());
      // Esperar msFinRonda (escalado por ritmo) O un clic para continuar; recién
      // entonces se recogen las cartas con animación. Si hay un cartel abierto,
      // la ronda espera a que se cierre (primero resultado, después mesa).
      programarFinRonda();
      return;
    }

    if (estado.fase === FASES.FIN_PARTIDA) {
      const g = estado.ganadorPartida;
      botonesEl.innerHTML = `
        <div class="globo-filete text-base font-bold">${g === 0 ? '¡Ganaste la partida!' : `Ganó ${rival.nombre}`} (${puntosHUD[0]} - ${puntosHUD[1]})</div>
        <button id="btn-revancha" type="button" class="btn-madera text-sm" aria-label="Jugar revancha">Revancha</button>
      `;
      botonesEl.querySelector('#btn-revancha').addEventListener('click', () => {
        if (iaTimer) clearTimeout(iaTimer);
        estado = repartir(nuevaPartida({ objetivo: config.objetivo, flor: config.flor }));
        emit('partida_nueva', { objetivo: config.objetivo, flor: config.flor });
        estadoIA = crearEstadoIA();
        memoria = crearMemoriaRival();
        chamuyo = crearEstadoChamuyo();
        historialRonda = [];
        resetVisualesPartida();
        personaje?.alEvento('reparto');
        render();
        programarTurnoIA();
      });
      return;
    }

    const legales = jugadasLegales(estado, 0);
    const cantos = legales.filter((j) => j.tipo !== 'JUGAR_CARTA');
    botonesEl.innerHTML = cantos.map((j) => `
      <button type="button" data-jugada="${j.tipo}" class="btn-madera text-xs sm:text-sm" aria-label="${ETIQUETAS_JUGADA[j.tipo] || j.tipo}">
        ${ETIQUETAS_JUGADA[j.tipo] || j.tipo}
      </button>
    `).join('');

    botonesEl.querySelectorAll('[data-jugada]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ejecutarAccion({ tipo: btn.dataset.jugada }, 0);
      });
    });
  }

  function renderChamuyo() {
    if (!chamuyoEl) return;
    chamuyoEl.innerHTML = CHAMUYOS.map((c) => {
      const usado = chamuyo.usadosEnRonda.has(c.id);
      return `<button type="button" data-chamuyo="${c.id}" ${usado ? 'disabled' : ''} class="btn-madera text-[11px] px-2 py-1 opacity-90" aria-label="Chamuyo: ${c.texto}">${c.texto}</button>`;
    }).join('');

    chamuyoEl.querySelectorAll('[data-chamuyo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = usarChamuyo(chamuyo, btn.dataset.chamuyo, rival.params.percepcion);
        if (res.ok) {
          chamuyo = res.estado;
          registrarLog(`Vos (chamuyo): "${res.texto}"`);
          render();
        }
      });
    });
  }

  function programarFinRonda() {
    if (!activo || recogiendoMesa || finRondaTimer) return;
    if (cartelResultado && cartelResultado.estaBloqueando()) return;
    finRondaTimer = setTimeout(() => {
      finRondaTimer = null;
      continuarFinRonda();
    }, reducido ? 0 : msFinRonda(ritmo));
  }

  function continuarFinRonda() {
    if (recogiendoMesa) return;
    // Si el resultado todavía está en pantalla, primero se cierra el cartel.
    if (cartelResultado && cartelResultado.estaBloqueando()) {
      continuarSolicitado = true;
      cartelResultado.cerrar();
      return;
    }
    continuarSolicitado = false;
    recogiendoMesa = true;
    if (finRondaTimer) { clearTimeout(finRondaTimer); finRondaTimer = null; }
    const ms = reducido ? 0 : msRecoger(ritmo);
    if (vista) vista.recolectarMesa({ ms });
    setTimeout(() => {
      estado = repartir(estado);
      estadoIA = actualizarEstadoIA(estadoIA, estado.ultimoEvento, 1);
      chamuyo = crearEstadoChamuyo();
      historialRonda = [];
      puntosHUD = [estado.puntos[0], estado.puntos[1]];
      reaccionFinPendiente = false;
      continuarSolicitado = false;
      recogiendoMesa = false;
      personaje?.alEvento('reparto');
      render();
      programarTurnoIA();
    }, ms);
  }

  function emitRondaTerminada(extra = {}) {
    const evento = estado.ultimoEvento || {};
    emit('ronda_terminada', {
      ronda: estado.ronda,
      mano: estado.mano,
      ganador: evento.ganador ?? null,
      quienGano: evento.ganador ?? null,
      puntos: evento.puntos ?? 0,
      cartasIniciales: {
        jugador: (estado.cartasIniciales?.[0] || []).map(clonarCarta),
        rival: (estado.cartasIniciales?.[1] || []).map(clonarCarta)
      },
      ...extra
    });
  }

  function emitirResultadoVisual(evento, previo, quienJugada = null) {
    if (!evento) return;
    const deltaJugador = estado.puntos[0] - previo.puntos[0];
    const deltaRival = estado.puntos[1] - previo.puntos[1];
    const base = {
      ronda: estado.ronda,
      mano: estado.mano,
      puntosJugador: estado.puntos[0],
      puntosRival: estado.puntos[1],
      deltaJugador,
      deltaRival
    };
    const cantoEnvido = () => {
      const historial = estado.envido?.historial || [];
      return historial[historial.length - 1] || 'ENVIDO';
    };
    const cantoTruco = () => {
      const nivel = Number(estado.truco?.nivel) || 1;
      return nivel >= 3 ? 'VALE_CUATRO' : nivel === 2 ? 'RETRUCO' : 'TRUCO';
    };

    switch (evento.tipo) {
      case 'ENVIDO_QUIERO':
        emit('envido_resuelto', {
          ...base,
          tipo: 'envido',
          canto: cantoEnvido(),
          ganador: evento.ganador,
          puntos: evento.puntos,
          tantos: evento.tantos,
          noQuiero: false
        });
        break;
      case 'ENVIDO_NO_QUIERO':
        emit('envido_resuelto', {
          ...base,
          tipo: 'envido',
          canto: cantoEnvido(),
          ganador: evento.ganador,
          puntos: evento.puntos,
          noQuiero: true,
          // El motor no guarda el jugador en este evento; lo aporta la jugada.
          quienRechazo: evento.jugador ?? quienJugada
        });
        break;
      case 'FLOR_QUIERO':
        emit('flor_resuelta', {
          ...base,
          tipo: 'flor',
          ganador: evento.ganador,
          puntos: evento.puntos,
          flores: evento.flores,
          noQuiero: false
        });
        break;
      case 'FLOR_NO_QUIERO':
        emit('flor_resuelta', {
          ...base,
          tipo: 'flor',
          ganador: evento.ganador,
          puntos: evento.puntos,
          noQuiero: true,
          // Igual que el envido: el evento del motor no incluye al jugador.
          quienRechazo: evento.jugador ?? quienJugada
        });
        break;
      case 'TRUCO_NO_QUIERO':
        // El historial necesita ronda_terminada; el cartel usa truco_resuelto.
        emitRondaTerminada({
          ...base,
          cartel: false,
          motivo: 'truco',
          nivelTruco: estado.truco?.nivel || 1
        });
        emit('truco_resuelto', {
          ...base,
          tipo: 'truco',
          canto: cantoTruco(),
          ganador: evento.ganador,
          puntos: evento.puntos,
          noQuiero: true,
          quienRechazo: evento.jugador ?? quienJugada
        });
        break;
      case 'MAZO':
        emitRondaTerminada({
          ...base,
          cartel: true,
          motivo: 'mazo',
          quienSeFue: evento.jugador ?? quienJugada
        });
        break;
      case 'FIN_RONDA':
        emitRondaTerminada({
          ...base,
          cartel: true,
          motivo: 'mano',
          // audio.js ya reproduce festejo/derrota con el evento del motor.
          sonido: false
        });
        break;
      default:
        break;
    }
  }

  function reaccionarFin() {
    if (!personaje) return;
    if (estado.fase === FASES.FIN_PARTIDA) {
      personaje.alEvento(estado.ganadorPartida === 1 ? 'ganar_partida' : 'perder_partida');
    } else if (estado.fase === FASES.FIN_RONDA) {
      personaje.alEvento(estado.ultimoEvento?.ganador === 1 ? 'ganar_ronda' : 'perder_ronda');
    }
  }

  function mostrarCartaAmpliada(carta, origen = 'mouse') {
    const el = container.querySelector('#carta-ampliada');
    if (!el) return;
    if (!carta) { el.classList.add('hidden'); el.setAttribute('aria-hidden', 'true'); el.innerHTML = ''; return; }
    el.classList.remove('hidden'); el.setAttribute('aria-hidden', 'false');
    el.innerHTML = `<div class="carta-ampliada-img">${dibujarCarta(carta.palo, carta.valor)}</div>`; // 3x vectorial
    // no tapa botones de acción
  }

  function ejecutarAccion(jugada, quien = 0, opcionesAnim = {}) {
    // Mientras el resultado está en pantalla, la mesa espera: ni la IA ni el
    // jugador pueden adelantar la jugada. El cartel se cierra primero.
    if (cartelResultado && cartelResultado.estaBloqueando()) return;
    const previo = estado;
    let cartaJugada = null;
    if (jugada.tipo === 'JUGAR_CARTA') {
      cartaJugada = previo.manos[quien] ? previo.manos[quien][jugada.indice] : null;
    }

    const nombre = quien === 0 ? 'Vos' : rival.nombre;
    if (jugada.tipo === 'JUGAR_CARTA') {
      registrarLog(`${nombre}: ${cartaJugada.valor} de ${cartaJugada.palo}`);
    } else {
      registrarLog(`${nombre}: ${ETIQUETAS_JUGADA[jugada.tipo] || jugada.tipo}`);
    }

    estado = aplicarJugada(estado, jugada);
    estadoIA = actualizarEstadoIA(estadoIA, estado.ultimoEvento, 1);

    // --- Eventos del bus para la capa visual (el motor no se entera) ---
    if (jugada.tipo === 'JUGAR_CARTA' && cartaJugada) {
      const baza = (estado.mesa[quien] ? estado.mesa[quien].length : 1) - 1;
      emit('carta_jugada', { quien, jugador: quien, carta: clonarCarta(cartaJugada), baza, ronda: estado.ronda });
    } else if (jugada.tipo !== 'JUGAR_CARTA') {
      const etiqueta = ETIQUETAS_JUGADA[jugada.tipo] || jugada.tipo;
      const resultado = estado.ultimoEvento?.tipo === 'ENVIDO_QUIERO'
        ? `${estado.ultimoEvento.tantos?.[0]} vs ${estado.ultimoEvento.tantos?.[1]}`
        : (estado.ultimoEvento?.tipo || null);
      emit('cantado', { quien, jugador: quien, tipo: jugada.tipo, etiqueta, resultado, ronda: estado.ronda });
    }

    // La última baza también se avisa: si la opción está activa, se encola el
    // cartel chico antes del cartel de mano. Sin la opción, el aviso sólo
    // alimenta el historial visual.
    const bazaResuelta = estado.ultimoEvento?.tipo === 'BAZA_RESUELTA'
      ? { baza: estado.ultimoEvento.baza ?? 0, ganador: estado.ultimoEvento.ganador }
      : estado.ultimoEvento?.tipo === 'FIN_RONDA' && estado.bazas.length
        ? { baza: estado.bazas.length - 1, ganador: estado.bazas[estado.bazas.length - 1] }
        : null;
    if (bazaResuelta) {
      const { baza, ganador } = bazaResuelta;
      const jugadorCarta = estado.mesa[0]?.[baza] || null;
      const rivalCarta = estado.mesa[1]?.[baza] || null;
      emit('baza_resuelta', {
        baza,
        indice: baza,
        ganador,
        parda: ganador === 'parda',
        jugador: clonarCarta(jugadorCarta),
        rival: clonarCarta(rivalCarta),
        cartaJugador: clonarCarta(jugadorCarta),
        cartaRival: clonarCarta(rivalCarta),
        ronda: estado.ronda
      });
    }

    if (estado.ultimoEvento?.tipo === 'ENVIDO_QUIERO') {
      const [t0, t1] = estado.ultimoEvento.tantos;
      registrarLog(`Envido resuelto [${t0} vs ${t1}]`);
      emit('cantado', {
        quien: estado.ultimoEvento?.ganador ?? null,
        tipo: 'ENVIDO_QUIERO',
        etiqueta: 'Envido',
        resultado: `${t0} vs ${t1}`,
        ronda: estado.ronda
      });
    }

    // ETAPA 12K: un único evento de resultado por jugada. El cartel central lo
    // consume y el marcador visible recién se actualiza cuando el cartel cierra.
    emitirResultadoVisual(estado.ultimoEvento, previo, quien);

    if (quien === 1) {
      if (jugada.tipo === 'JUGAR_CARTA') personaje?.alEvento('carta');
      if (EV_MAP[jugada.tipo]) {
        mostrarGlobo(EV_MAP[jugada.tipo], Math.random() < 0.4);
      }
    }

    // La reacción del rival se ve después del cartel, no detrás de él.
    if (cartelResultado && cartelResultado.estaBloqueando()) {
      reaccionFinPendiente = true;
    } else {
      reaccionarFin();
    }

    render(previo, {
      cartaJugada,
      quienJugada: quien,
      azotar: Boolean(opcionesAnim.azotar)
    });
    programarTurnoIA();
  }

  function programarTurnoIA() {
    if (iaTimer) clearTimeout(iaTimer);
    iaTimer = null;
    if (!activo) return;
    // El cartel de resultado bloquea la IA hasta que se cierra.
    if (cartelResultado && cartelResultado.estaBloqueando()) {
      globoRival?.setPensando(false);
      return;
    }
    if (estado.fase === FASES.FIN_RONDA || estado.fase === FASES.FIN_PARTIDA) {
      globoRival?.setPensando(false);
      return;
    }

    const turnoIA = (estado.fase === FASES.TURNO && estado.turno === 1) ||
      (estado.fase === FASES.APUESTA_PENDIENTE && estado.apuestaPendiente?.a === 1);

    if (!turnoIA) {
      globoRival?.setPensando(false);
      return;
    }

    globoRival?.setPensando(true);
    iaTimer = setTimeout(() => {
      iaTimer = null;
      globoRival?.setPensando(false);
      if (!activo) return;
      if (cartelResultado && cartelResultado.estaBloqueando()) return;
      const jugada = decidirJugada(estado, 1, rival, {
        ...estadoIA,
        memoria,
        sesgoChamuyo: chamuyo.sesgoActual
      });
      if (jugada) ejecutarAccion(jugada, 1);
    }, obtenerDelay(rival));
  }

  function render(previo, contexto = {}) {
    actualizarHUD();
    renderBotones();
    renderChamuyo();

    const legales = jugadasLegales(estado, 0);
    const indicesJugables = legales
      .filter((j) => j.tipo === 'JUGAR_CARTA')
      .map((j) => j.indice);

    // ETAPA 12J: mano en HUD HTML. No hay cartas de mano 3D; controles 3D sólo mesa.
    if (manoHud) {
      manoHud.render(estado.manos[0], { indicesJugables, jugables: indicesJugables });
    }
    if (controles) controles.setJugables([]); // no 3D picking de mano; la mesa no es jugable
    if (vista) {
      vista.sincronizar(estado, { ...contexto, anterior: previo });
      vista.establecerJugables(indicesJugables);
      if (controles) controles.setJugables(vista.obtenerJugables());
    }
  }

  // --- Botones fijos del HUD ---
  container.querySelector('#btn-silencio').addEventListener('click', () => {
    desbloquearAudio();
    silencio = !silencio;
    setSilencio(silencio);
    container.querySelector('#btn-silencio').textContent = silencio ? '🔇' : '🔊';
  });

  container.querySelector('#btn-log-toggle').addEventListener('click', () => {
    logAbierto = !logAbierto;
    const panelLog = container.querySelector('#panel-log');
    panelLog.classList.toggle('hidden', !logAbierto);
    panelLog.classList.toggle('lg:block', logAbierto);
    if (logAbierto) renderLog();
  });

  function setLogPestana(pestana) {
    logPestana = pestana;
    renderLog();
  }

  // ETAPA 12H: "Cartas jugadas" es panel aparte; no pestaña duplicada no log.
  container.querySelector('#btn-cartas-toggle')?.addEventListener('click', () => {
    if (panelCartas) panelCartas.toggle();
    else if (window.dispatchEvent) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'H' }));
  });

  container.querySelector('#btn-texto-grande').addEventListener('click', () => {
    textoGrande = !textoGrande;
    const rootEl = container.querySelector('#mesa3d-root');
    if (rootEl) rootEl.classList.toggle('texto-grande', textoGrande);
    const btn = container.querySelector('#btn-texto-grande');
    if (btn) btn.setAttribute('aria-pressed', textoGrande ? 'true' : 'false');
    config.textoGrande = textoGrande;
    requestAnimationFrame(medirMargenes);
  });

  container.querySelector('#opt-camara-preset')?.addEventListener('change', () => {
    camaraPresetActual = container.querySelector('#opt-camara-preset').value || PRESET_DEFECTO;
    config.camaraPreset = camaraPresetActual; // guardado en memoria
    if (escena && escena.setCamaraPreset) escena.setCamaraPreset(camaraPresetActual);
    actualizarPanelCamara();
  });

  container.querySelector('#opt-ritmo').addEventListener('change', () => {
    ritmo = normalizarRitmo(container.querySelector('#opt-ritmo').value);
    config.ritmo = ritmo;
    if (vista) vista.setRitmo(ritmo);
    colaMensajes.setRitmo(ritmo);
    cartelResultado?.setRitmo(ritmo);
  });

  // "Repaso de ronda" reutiliza el historial de cartas recién llenado.
  window._repasoUltimaRonda = () => {
    const rondas = historial.lista();
    const ultima = rondas[rondas.length - 1];
    if (ultima) renderRepasoRondaDesdeHistorial(root, ultima, {}, () => {});
  };

  container.querySelector('#btn-reiniciar').addEventListener('click', () => {
    if (iaTimer) clearTimeout(iaTimer);
    estado = repartir(nuevaPartida({ objetivo: config.objetivo, flor: config.flor }));
    emit('partida_nueva', { objetivo: config.objetivo, flor: config.flor });
    estadoIA = crearEstadoIA();
    memoria = crearMemoriaRival();
    chamuyo = crearEstadoChamuyo();
    historialRonda = [];
    resetVisualesPartida();
    personaje?.alEvento('reparto');
    render();
    programarTurnoIA();
  });

  container.querySelector('#btn-cambiar-rival').addEventListener('click', () => {
    if (iaTimer) clearTimeout(iaTimer);
    detenerAmbiente();
    desmontar();
    setTimeout(() => onCambiarRival(), 20);
  });

  container.querySelector('#btn-vista2d').addEventListener('click', () => {
    desmontar();
    setTimeout(() => {
      if (opciones.onCambiarVista) opciones.onCambiarVista('2d');
      else if (opciones.onFallback) opciones.onFallback('Cambiaste a la vista 2D.');
    }, 20);
  });

  const selectorCalidad = container.querySelector('#opt-calidad-3d');
  selectorCalidad.addEventListener('change', () => {
    config.calidad3d = normalizarCalidad(selectorCalidad.value);
    if (escena) escena.setCalidad(config.calidad3d);
    if (personaje) personaje.setCalidad(config.calidad3d);
    if (vista) vista.setCalidad(config.calidad3d);
    if (efectos) efectos.setCalidad(config.calidad3d);
    if (opciones.onCalidad) opciones.onCalidad(config.calidad3d);
  });

  root.addEventListener('pointerdown', () => {
    desbloquearAudio();
    sonidoTick();
  }, { once: true });

  // --- Ciclo de vida de la escena y el bucle ---
  setupCamaraDebug();
  function medirFPS(ahora) {
    if (document.hidden) {
      inicioVentana = ahora;
      framesVentana = 0;
      return;
    }
    framesVentana++;
    if (ahora - inicioVentana < 1000) return;
    const fps = framesVentana * 1000 / (ahora - inicioVentana);
    framesVentana = 0;
    inicioVentana = ahora;

    if (ahora - inicioEscena < 2600) return;
    if (fps < 24) {
      if (!bajoFpsDesde) bajoFpsDesde = ahora;
      else if (ahora - bajoFpsDesde >= 3000) {
        irAFallback('La vista 3D va lenta en este dispositivo. Volvemos a la vista 2D.');
      }
    } else {
      bajoFpsDesde = 0;
    }
  }

  function bucle(ahora) {
    if (!activo) return;
    const dt = ultimoFrame ? Math.min(70, ahora - ultimoFrame) : 16;
    ultimoFrame = ahora;

    // Pausa del render cuando la pestaña está oculta.
    if (typeof document !== 'undefined' && document.hidden) {
      if (escena.setRenderPausa) escena.setRenderPausa(true);
      raf = requestAnimationFrame(bucle);
      return;
    }
    if (escena.setRenderPausa) escena.setRenderPausa(false);

    escena.actualizar(dt / 1000);
    personaje?.actualizar(dt / 1000);
    if (efectos) efectos.actualizar(dt / 1000);
    if (efectos) efectos.aplicarCamara(escena.camara);
    escena.render();
    vista.actualizar(dt);
    globoRival?.actualizar();
    cartelResultado?.actualizar();
    medirFPS(ahora);
    raf = requestAnimationFrame(bucle);
  }

  // ETAPA 12G: panel de depuración de cámara. Tecla C o ?debug=1.
  function setupCamaraDebug() {
    const panel = container.querySelector('#camara-debug');
    if (!panel) return;
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    debugCamara = params.get('debug') === '1';
    panel.classList.toggle('hidden', !debugCamara);

    const ids = { 'cam-pitch': 'pitch', 'cam-altura': 'altura', 'cam-distancia': 'distancia', 'cam-fov': 'fov' };
    for (const [id, key] of Object.entries(ids)) {
      const el = container.querySelector('#' + id);
      if (!el) continue;
      el.addEventListener('input', () => {
        const v = Number(el.value);
        if (escena && escena.setCamaraOverrides) escena.setCamaraOverrides({ [key]: v });
        actualizarPanelCamara();
      });
    }
    container.querySelector('#btn-camara-copiar')?.addEventListener('click', () => {
      const estado = escena && escena.obtenerCamaraEstado ? escena.obtenerCamaraEstado() : {};
      const texto = JSON.stringify(estado, null, 2);
      try { navigator.clipboard.writeText(texto); } catch (_) {}
      const out = container.querySelector('#cam-valores'); if (out) out.textContent = texto;
    });

    const onKey = (ev) => {
      if (ev.target && /INPUT|SELECT|TEXTAREA|BUTTON/.test(ev.target.tagName)) return;
      if (ev.key === 'c' || ev.key === 'C') {
        debugCamara = !debugCamara;
        panel.classList.toggle('hidden', !debugCamara);
        actualizarPanelCamara();
      }
    };
    window.addEventListener('keydown', onKey);
    actualizarPanelCamara();
  }

  function actualizarPanelCamara() {
    if (!escena || !escena.obtenerCamaraEstado) return;
    const e = escena.obtenerCamaraEstado();
    const set = (id, val) => { const el = container.querySelector(id); if (el) el.value = val; };
    const setV = (id, val) => { const el = container.querySelector(id); if (el) el.textContent = (typeof val === 'number' ? val.toFixed(2) : val); };
    set('#cam-pitch', e.pitch); set('#cam-altura', e.altura); set('#cam-distancia', e.distancia); set('#cam-fov', e.fov);
    setV('#cam-pitch-v', e.pitch); setV('#cam-altura-v', e.altura); setV('#cam-distancia-v', e.distancia); setV('#cam-fov-v', e.fov);
    const out = container.querySelector('#cam-valores');
    if (out) out.textContent = `pitch ${e.pitch.toFixed(1)} · altura ${e.altura.toFixed(2)} · distancia ${e.distancia.toFixed(2)} · FOV ${e.fov.toFixed(1)}`;
  }

  function medirMargenes() {
    if (!escena || !escena.setMargenes) return;
    const rootRect = root.getBoundingClientRect();
    const pickBottom = (sel) => {
      const el = container.querySelector(sel); if (!el) return 0;
      const r = el.getBoundingClientRect(); return r.height ? r.bottom : 0;
    };
    const pickTop = (sel) => {
      const el = container.querySelector(sel); if (!el) return Infinity;
      const r = el.getBoundingClientRect(); return r.height ? r.top : Infinity;
    };
    // restar altura real de marcador + subtítulos (no tapar cara del rival)
    const sup = Math.max(
      pickBottom('.mesa3d-header'),
      pickBottom('#ind-baza'),
      pickBottom('#ind-turno')
    );
    const margenSuperior = Math.max(0, sup - rootRect.top);
    // restar panel inferior + mano HUD (no dependemos de la mano del jugador)
    const infTop = Math.min(
      pickTop('.mesa3d-pie'),
      pickTop('#mano-hud'),
      pickTop('#botones-contextuales'),
      pickTop('#panel-chamuyo'),
      pickTop('#hand-area'),
      pickTop('.mesa3d-mano')
    );
    const margenInferior = Math.max(0, rootRect.bottom - infTop);
    escena.setMargenes(margenSuperior, margenInferior);
    // ETAPA 12G: encuadre automático con bounding box real del rival + mesa + bazas
    if (escena.setCajaEncuadre && escena.THREE) {
      const THREE = escena.THREE;
      let rivalCaja = cajaRival({ z: -1.62, escala: 1 });
      if (personaje && personaje.grupo) {
        try {
          personaje.grupo.updateWorldMatrix(true, true);
          const box = new THREE.Box3().setFromObject(personaje.grupo);
          if (isFinite(box.min.x) && isFinite(box.max.x) && box.max.x > box.min.x) {
            rivalCaja = { min: [box.min.x, box.min.y, box.min.z], max: [box.max.x, box.max.y, box.max.z] };
          }
        } catch (_) {}
      }
      const caja = cajaEncuadreTotal(rivalCaja, cajaMesa(), cajaBazas());
      escena.setCajaEncuadre(caja);
    }
    actualizarPanelCamara();
  }

  function alRedimensionar() {
    if (escena) escena.redimensionar(root.clientWidth, root.clientHeight);
    medirMargenes();
    cartelResultado?.actualizar();
  }

  function alCambiarVisibilidad() {
    if (document.hidden) {
      inicioVentana = performance.now();
      framesVentana = 0;
      bajoFpsDesde = 0;
      if (escena && escena.setRenderPausa) escena.setRenderPausa(true); // pausa render
    } else {
      if (escena && escena.setRenderPausa) escena.setRenderPausa(false);
      inicioVentana = performance.now();
      framesVentana = 0;
    }
  }

  function onContextLost(evento) {
    evento.preventDefault();
    irAFallback('Se perdió el contexto WebGL. Volvemos a la vista 2D.');
  }

  function irAFallback(motivo) {
    if (fallado) return;
    fallado = true;
    desmontar();
    setTimeout(() => {
      if (opciones.onFallback) opciones.onFallback(motivo);
    }, 30);
  }

  async function iniciarEscena() {
    try {
      escena = await crearEscena({
        canvas,
        calidad: calidadInicial,
        reducido,
        escenarioId,
        detalleRival: detalleBodegon,
        transicionEl: container.querySelector('#transicion3d'),
        camaraPreset: camaraPresetActual
      });
      if (!activo) {
        escena.dispose();
        return;
      }
      canvas.addEventListener('webglcontextlost', onContextLost, false);

      vista = await crearVistaCartas({
        THREE: escena.THREE,
        escena: escena.escena,
        calidad: calidadInicial,
        reducido,
        ritmo,
        renderer: escena.renderer,
        estilo: estiloCarta
      });
      if (!activo) {
        vista.dispose();
        escena.dispose();
        return;
      }

      personaje = crearPersonaje3d({
        THREE: escena.THREE,
        escena: escena.escena,
        personajeId: rival.id,
        calidad: calidadInicial,
        reducido
      });
      if (!activo) {
        personaje.dispose();
        personaje = null;
        vista.dispose();
        escena.dispose();
        return;
      }

      // --- Efectos 3D (ETAPA 12D) suscriptores de eventos; no tocan el motor ---
      efectos = crearEfectos3d({
        THREE: escena.THREE,
        escenaObj: escena,
        escena: escena.escena,
        camara: escena.camara,
        calidad: calidadInicial,
        reducido,
        escenarioId
      });
      efectos.conectar();
      efectos.setEscenario(escenarioId);
      emit('escenario_cambiado', { id: escenarioId });
      quitarAclarado = efectos.conectarAclarado(root);

      controles = crearControles3d({
        THREE: escena.THREE,
        camara: escena.camara,
        domElement: canvas,
        obtenerJugables: () => vista.obtenerJugables(),
        obtenerIndice: (objeto) => vista.obtenerIndiceDesdeObjeto(objeto),
        alJugar: (indice, opcionesJugada) => {
          const legales = jugadasLegales(estado, 0);
          const valida = legales.some((j) => j.tipo === 'JUGAR_CARTA' && j.indice === indice);
          if (!valida) return;
          ejecutarAccion({ tipo: 'JUGAR_CARTA', indice }, 0, opcionesJugada);
        },
        alHover: (indice) => vista.setHover(indice),
        alCambiarSeleccion: (indice) => vista.setSeleccion(indice),
        alCartaMesa: (carta, origen) => mostrarCartaAmpliada(carta, origen),
        obtenerCartasMesa: () => (vista ? vista.obtenerCartasMesa() : []),
        obtenerCartaMesa: (objeto) => (vista ? vista.obtenerCartaDesdeObjeto(objeto) : null),
        reducido
      });

      if (observadorResize) observadorResize.disconnect();
      if (typeof ResizeObserver !== 'undefined') {
        observadorResize = new ResizeObserver(alRedimensionar);
        observadorResize.observe(root);
      }
      window.addEventListener('resize', alRedimensionar);
      document.addEventListener('visibilitychange', alCambiarVisibilidad);

      cargaEl.classList.add('hidden');
      inicioEscena = performance.now();
      inicioVentana = inicioEscena;
      ultimoFrame = 0;
      framesVentana = 0;
      bajoFpsDesde = 0;

      render(null, { animar: true });
      requestAnimationFrame(medirMargenes);
      mostrarGlobo('inicio', false);
      raf = requestAnimationFrame(bucle);
      programarTurnoIA();

      if (!silencio) {
        const ambiente = obtenerEscenario(escenarioId).ambiente;
        iniciarAmbiente(ambiente);
      }
    } catch (error) {
      // No tragar el error: hace diagnosticable el fallback 3D.
      try { console.error('[main3d] No pudimos iniciar la vista 3D', error); } catch (_) {}
      if (activo && opciones.onFallback) {
        fallado = true;
        desmontar();
        setTimeout(() => opciones.onFallback('No pudimos iniciar la vista 3D. Volvemos a la vista 2D.'), 30);
      }
    }
  }

  function desmontar() {
    if (!activo) return;
    activo = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    if (iaTimer) clearTimeout(iaTimer);
    iaTimer = null;
    if (globoTimer) clearTimeout(globoTimer);
    globoTimer = null;
    if (finRondaTimer) clearTimeout(finRondaTimer);
    finRondaTimer = null;
    if (puntosLatidoTimer) clearTimeout(puntosLatidoTimer);
    puntosLatidoTimer = null;
    recogiendoMesa = false;
    colaMensajes.dispose();
    if (cartelResultado) { cartelResultado.dispose(); cartelResultado = null; }
    if (globoRival) { globoRival.dispose(); globoRival = null; }
    historial.dispose();
    if (panelCartas) { panelCartas.dispose(); panelCartas = null; }
    if (manoHud) { manoHud.dispose(); manoHud = null; }
    if (observadorResize) observadorResize.disconnect();
    observadorResize = null;
    window.removeEventListener('resize', alRedimensionar);
    document.removeEventListener('visibilitychange', alCambiarVisibilidad);
    if (canvas) canvas.removeEventListener('webglcontextlost', onContextLost);
    if (controles) controles.dispose();
    controles = null;
    if (quitarAclarado) { try { quitarAclarado(); } catch (_) {} quitarAclarado = null; }
    if (efectos) { efectos.dispose(); efectos = null; }
    if (personaje) personaje.dispose();
    personaje = null;
    if (vista) vista.dispose();
    vista = null;
    if (escena) escena.dispose();
    escena = null;
    if (quitarSuscripcionMonedas) quitarSuscripcionMonedas();
    detenerAmbiente();
    if (root && root.parentNode) root.parentNode.removeChild(root);
  }

  setSilencio(silencio);
  actualizarSaldo();
  render();
  iniciarEscena();

  return desmontar;
}
