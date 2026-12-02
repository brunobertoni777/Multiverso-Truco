// Vista de partida 3D. Reutiliza exactamente el motor, la IA, el bus de eventos,
// jugadasLegales y los módulos existentes de audio/economía/diálogos.
// La capa HTML actual queda superpuesta al canvas de Three.js.

import { nuevaPartida, repartir, jugadasLegales, aplicarJugada, FASES } from '../engine/motor.js';
import { obtenerRival } from '../data/rivales.js';
import { decidirJugada, crearEstadoIA, actualizarEstadoIA, obtenerDelay } from '../ai/ia.js';
import { CHAMUYOS, crearMemoriaRival, crearEstadoChamuyo, usarChamuyo } from '../ai/viveza.js';
import { obtenerDialogo, evaluarTell } from '../dialogs/dialogos.js';
import { desbloquearAudio, setSilencio, iniciarAmbiente, detenerAmbiente, sonidoTick } from '../audio/audio.js';
import { on } from '../events.js';
import { crearEconomia } from '../economy/monedas.js';
import { crearEscena, normalizarCalidad } from './escena.js';
import { crearVistaCartas } from './cartas3d.js';
import { crearControles3d } from './controles3d.js';
import { crearPersonaje3d } from './personajes.js';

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

  let estado = repartir(nuevaPartida({ objetivo: config.objetivo, flor: config.flor }));
  let estadoIA = crearEstadoIA();
  let memoria = crearMemoriaRival();
  let chamuyo = crearEstadoChamuyo();
  let historialRonda = [];
  let silencio = !config.sonido;
  let iaTimer = null;
  let globoTimer = null;
  let logAbierto = false;
  let activo = true;
  let fallado = false;

  let escena = null;
  let vista = null;
  let personaje = null;
  let controles = null;
  let raf = null;
  let observadorResize = null;
  let ultimoFrame = 0;
  let framesVentana = 0;
  let inicioVentana = 0;
  let inicioEscena = 0;
  let bajoFpsDesde = 0;

  container.innerHTML = `
    <div id="mesa3d-root" class="mesa3d-root">
      <canvas id="lienzo3d" class="mesa3d-canvas" aria-hidden="true"></canvas>
      <div class="mesa3d-velo" aria-hidden="true"></div>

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
            <div id="ind-turno" class="text-xs text-center text-[#c9a24b]"></div>
            <p class="mesa3d-ayuda text-[10px] sm:text-[11px] text-[#f2e6c9]/60 text-center">
              Tocá una carta · doble clic o mantené para azotar · ← → y Enter
            </p>
            <div id="botones-contextuales" class="flex flex-wrap justify-center gap-2"></div>
            <div id="panel-chamuyo" class="flex flex-wrap justify-center gap-1.5"></div>
          </div>
        </main>

        <aside id="panel-log" class="veta-madera border-2 border-[#c9a24b] rounded-xl p-3 w-64 text-xs hidden lg:block mesa3d-log">
          <h3 class="font-titulo text-sm text-[#c9a24b] mb-2">Historial de ronda</h3>
          <div id="log-apuestas" class="mb-2 text-[#f2e6c9]/90"></div>
          <ul id="log-lista" class="space-y-1 max-h-48 overflow-y-auto"></ul>
        </aside>

        <div id="resumen-accesible" class="sr-only" aria-live="polite"></div>
      </div>

      <div id="globo-ia" class="globo-filete font-filete text-sm mesa3d-globo hidden" role="status" aria-live="polite"></div>
      <div id="carga3d" class="mesa3d-carga">Preparando la mesa…</div>
    </div>
  `;

  const root = container.querySelector('#mesa3d-root');
  const canvas = container.querySelector('#lienzo3d');
  const globoEl = container.querySelector('#globo-ia');
  const avatarEl = container.querySelector('#avatar-ia');
  const cargaEl = container.querySelector('#carga3d');
  const botonesEl = container.querySelector('#botones-contextuales');
  const chamuyoEl = container.querySelector('#panel-chamuyo');
  const saldoEl = container.querySelector('#saldo-monedas');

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

  function mostrarGlobo(evento, tell = false) {
    const texto = obtenerDialogo(rival.id, evento);
    if (globoEl && texto) {
      globoEl.textContent = texto;
      globoEl.classList.remove('hidden');
      globoEl.style.opacity = '1';
      if (globoTimer) clearTimeout(globoTimer);
      globoTimer = setTimeout(() => {
        globoEl.classList.add('hidden');
      }, 3200);
    }
    if (avatarEl) {
      const claseTell = evaluarTell(rival.id, tell);
      avatarEl.className = `text-2xl inline-block ${claseTell}`;
    }
    if (personaje) personaje.alEvento(evento, { mintiendo: tell });
  }

  function actualizarGloboAnclado() {
    if (!escena || !globoEl || globoEl.classList.contains('hidden')) return;
    const ancho = root.clientWidth;
    const alto = root.clientHeight;
    const punto = personaje
      ? personaje.proyectarCabeza(escena.camara, ancho, alto)
      : escena.proyectarAPantalla(escena.obtenerPosicionRival(), ancho, alto);
    globoEl.style.left = `${punto.x}px`;
    globoEl.style.top = `${punto.y}px`;
    globoEl.style.opacity = punto.visible ? '1' : '0';
  }

  function actualizarHUD() {
    const indEstado = container.querySelector('#ind-estado-ia');
    if (indEstado) indEstado.textContent = estadoIA.tilteado > 0 ? '🔥 Tilteado' : rival.estilo;
    if (personaje) personaje.setTilteado(estadoIA.tilteado > 0);

    const pts0 = container.querySelector('#pts-j0');
    const pts1 = container.querySelector('#pts-j1');
    if (pts0) pts0.innerHTML = renderFosforos(estado.puntos[0], estado.config.objetivo);
    if (pts1) pts1.innerHTML = renderFosforos(estado.puntos[1], estado.config.objetivo);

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
      resumen.textContent = `Tu mano: ${mano || 'sin cartas'}. Puntos ${estado.puntos[0]} a ${estado.puntos[1]}.`;
    }

    const logApuestas = container.querySelector('#log-apuestas');
    if (logApuestas) logApuestas.textContent = `Truco nivel ${estado.truco.nivel} · Envido: ${estado.envido.estado}`;
    const logLista = container.querySelector('#log-lista');
    if (logLista) logLista.innerHTML = historialRonda.map((l) => `<li>• ${l}</li>`).join('');
  }

  function renderBotones() {
    if (!botonesEl) return;

    if (estado.fase === FASES.FIN_RONDA) {
      const g = estado.ultimoEvento?.ganador;
      botonesEl.innerHTML = `
        <div class="globo-filete text-sm font-bold">Fin de ronda · Ganó ${g === 0 ? 'Nosotros' : rival.nombre} (+${estado.ultimoEvento?.puntos || 1})</div>
        <button id="btn-sig-ronda" type="button" class="btn-madera text-sm" aria-label="Repartir siguiente ronda">Siguiente ronda</button>
      `;
      botonesEl.querySelector('#btn-sig-ronda').addEventListener('click', () => {
        estado = repartir(estado);
        estadoIA = actualizarEstadoIA(estadoIA, estado.ultimoEvento, 1);
        chamuyo = crearEstadoChamuyo();
        historialRonda = [];
        personaje?.alEvento('reparto');
        render();
        programarTurnoIA();
      });
      return;
    }

    if (estado.fase === FASES.FIN_PARTIDA) {
      const g = estado.ganadorPartida;
      botonesEl.innerHTML = `
        <div class="globo-filete text-base font-bold">${g === 0 ? '¡Ganaste la partida!' : `Ganó ${rival.nombre}`} (${estado.puntos[0]} - ${estado.puntos[1]})</div>
        <button id="btn-revancha" type="button" class="btn-madera text-sm" aria-label="Jugar revancha">Revancha</button>
      `;
      botonesEl.querySelector('#btn-revancha').addEventListener('click', () => {
        if (iaTimer) clearTimeout(iaTimer);
        estado = repartir(nuevaPartida({ objetivo: config.objetivo, flor: config.flor }));
        estadoIA = crearEstadoIA();
        memoria = crearMemoriaRival();
        chamuyo = crearEstadoChamuyo();
        historialRonda = [];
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

  function reaccionarFin() {
    if (!personaje) return;
    if (estado.fase === FASES.FIN_PARTIDA) {
      personaje.alEvento(estado.ganadorPartida === 1 ? 'ganar_partida' : 'perder_partida');
    } else if (estado.fase === FASES.FIN_RONDA) {
      personaje.alEvento(estado.ultimoEvento?.ganador === 1 ? 'ganar_ronda' : 'perder_ronda');
    }
  }

  function ejecutarAccion(jugada, quien = 0, opcionesAnim = {}) {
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

    if (estado.ultimoEvento?.tipo === 'ENVIDO_QUIERO') {
      const [t0, t1] = estado.ultimoEvento.tantos;
      registrarLog(`Envido resuelto [${t0} vs ${t1}]`);
    }

    if (quien === 1) {
      if (jugada.tipo === 'JUGAR_CARTA') personaje?.alEvento('carta');
      if (EV_MAP[jugada.tipo]) {
        mostrarGlobo(EV_MAP[jugada.tipo], Math.random() < 0.4);
      }
    }

    reaccionarFin();

    render(previo, {
      cartaJugada,
      quienJugada: quien,
      azotar: Boolean(opcionesAnim.azotar)
    });
    programarTurnoIA();
  }

  function programarTurnoIA() {
    if (iaTimer) clearTimeout(iaTimer);
    if (!activo) return;
    if (estado.fase === FASES.FIN_RONDA || estado.fase === FASES.FIN_PARTIDA) return;

    const turnoIA = (estado.fase === FASES.TURNO && estado.turno === 1) ||
      (estado.fase === FASES.APUESTA_PENDIENTE && estado.apuestaPendiente?.a === 1);

    if (!turnoIA) return;

    iaTimer = setTimeout(() => {
      iaTimer = null;
      if (!activo) return;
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

    if (vista) {
      vista.sincronizar(estado, {
        ...contexto,
        anterior: previo
      });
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
  });

  container.querySelector('#btn-reiniciar').addEventListener('click', () => {
    if (iaTimer) clearTimeout(iaTimer);
    estado = repartir(nuevaPartida({ objetivo: config.objetivo, flor: config.flor }));
    estadoIA = crearEstadoIA();
    memoria = crearMemoriaRival();
    chamuyo = crearEstadoChamuyo();
    historialRonda = [];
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
    if (opciones.onCalidad) opciones.onCalidad(config.calidad3d);
  });

  root.addEventListener('pointerdown', () => {
    desbloquearAudio();
    sonidoTick();
  }, { once: true });

  // --- Ciclo de vida de la escena y el bucle ---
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
    escena.actualizar(dt / 1000);
    personaje?.actualizar(dt / 1000);
    escena.render();
    vista.actualizar(dt);
    actualizarGloboAnclado();
    medirFPS(ahora);
    raf = requestAnimationFrame(bucle);
  }

  function alRedimensionar() {
    if (escena) escena.redimensionar(root.clientWidth, root.clientHeight);
  }

  function alCambiarVisibilidad() {
    if (document.hidden) {
      inicioVentana = performance.now();
      framesVentana = 0;
      bajoFpsDesde = 0;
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
        reducido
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
        reducido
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
      mostrarGlobo('inicio', false);
      raf = requestAnimationFrame(bucle);
      programarTurnoIA();

      if (!silencio) iniciarAmbiente('bodegon');
    } catch (_) {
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
    if (observadorResize) observadorResize.disconnect();
    observadorResize = null;
    window.removeEventListener('resize', alRedimensionar);
    document.removeEventListener('visibilitychange', alCambiarVisibilidad);
    if (canvas) canvas.removeEventListener('webglcontextlost', onContextLost);
    if (controles) controles.dispose();
    controles = null;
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
