// Efectos 3D de capa visual (ETAPA 12D). NO toca motor, IA ni economía.
// Reusa `obtenerEfectosNivel`/`suscribirBorrachera` de la etapa 11B.
//
// 1) Borrachera 3D: suscripta a `nivel_cabeza_cambiado`, 8 niveles (0..8),
//    sólo visual y de tiempo. Nunca altera el motor.
//    - balanceo de cámara, cambio de FOV, doble imagen + blur por postproceso
//      con aclarado al mantener, hipo sonoro, temporizador de respuesta.
//    - calidad Baja: sólo balanceo + tinte.
//    - prefers-reduced-motion: sólo tinte.
// 2) Azotar carta: caída con fuerza + cámara tiembla + polvo + golpe en madera.
// 3) Viveza: destello dorado al cachar mentira + monedas 3D que saltan al contador.
// 4) Efectos de escenario como suscriptores de eventos.
// 5) Rendimiento: instancing + reuso de geometrías + pausa; ver `postproceso.js`.

import { on, emit } from '../events.js';
import { obtenerEfectosNivel, suscribirBorrachera } from '../effects/borrachera.js';
import { iniciarTemporizadorApuesta } from '../ui/borracheraOverlay.js';
import { sonidoTick, sonidoCarta, sonidoAullido, sonidoFestejo, estaSilenciado } from '../audio/audio.js';
import { sonidoMonedas, sonidoHipo } from '../audio/audioBodegon.js';
import { POST_EFECTOS_VACIO } from './postproceso.js';

export const NIVELES_BORRACHERA = 8;

// --- audio auxiliar (golpe en madera) sin tocar src/audio ---
let _ctxAudio = null;
function ctxAudio() {
  if (estaSilenciado()) return null;
  if (typeof window === 'undefined') return null;
  if (!_ctxAudio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) _ctxAudio = new AC();
  }
  if (_ctxAudio && _ctxAudio.state === 'suspended') _ctxAudio.resume().catch(() => {});
  return _ctxAudio;
}
export function sonidoGolpeMadera(fuerza = 1) {
  const c = ctxAudio();
  if (!c) return;
  const t = c.currentTime;
  // golpe seco en madera: click + thud
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(180 * fuerza, t);
  osc.frequency.exponentialRampToValueAtTime(60, t + 0.06);
  g.gain.setValueAtTime(0.10, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  osc.connect(g).connect(c.destination);
  osc.start(t); osc.stop(t + 0.1);
  // componente de ruido/madera
  const dur = 0.08;
  const noise = c.createBufferSource();
  const buffer = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
  noise.buffer = buffer;
  const ng = c.createGain(); ng.gain.setValueAtTime(0.06 * fuerza, t); ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
  noise.connect(ng).connect(c.destination); noise.start(t); noise.stop(t + dur);
}

function prefiereMovimientoReducido() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function crearEfectos3d({
  THREE,
  escena = null,            // escena THREE.Scene
  escenaObj = null,         // objeto devuelto por crearEscena
  camara = null,
  calidad = 'alta',
  reducido = null,
  escenarioId = 'bodegon'
} = {}) {
  if (!THREE) throw new Error('crearEfectos3d requiere THREE');

  const reducidoActual = reducido === null ? prefiereMovimientoReducido() : Boolean(reducido);
  const scene3d = escena || (escenaObj && escenaObj.escena) || null;
  const camaraObj = camara || (escenaObj && escenaObj.camara) || null;

  let calidadActual = calidad || 'alta';
  let reducidoFlag = reducidoActual;
  let nivel = 0;
  let efectos = obtenerEfectosNivel(0, { reducedMotion: reducidoFlag });
  let aclarado = false;                 // "aclarado al mantener"
  let escenarioActual = escenarioId;
  let estadoJugador = { puntosJugador: 0, puntosRival: 0, objetivo: 30, ganando: false };
  let hipoTimer = null;
  let respuestaTimer = null;
  let dispuesto = false;
  let tiempo = 0;
  let shake = { x: 0, y: 0, z: 0, t: 0, dur: 0, magnitud: 0 };
  let renderPausado = false;

  const escuchas = [];
  const temporizadores = new Set();

  // --- recursos reutilizados ---
  let dustPoints = null;
  let dustGeo = null;
  let dustMat = null;
  let dustPos = null;
  let dustVel = null;
  let dustCount = 0;
  let dustT = 0;

  let coins = null;             // THREE.InstancedMesh
  let coinGeo = null;
  let coinMat = null;
  let coinData = [];            // {p,v,t,dur,activo}
  const MAX_MONEDAS = 24;
  const _m4 = THREE.Matrix4 ? new THREE.Matrix4() : null;
  const _v3 = THREE.Vector3 ? new THREE.Vector3() : null;
  const _q = THREE.Quaternion ? new THREE.Quaternion() : null;
  const _e = THREE.Euler ? new THREE.Euler() : null;
  const _scale = THREE.Vector3 ? new THREE.Vector3(1, 1, 1) : null;

  // destellos dorados (sprites reutilizables)
  const flashes = [];

  function esBaja() { return calidadActual === 'baja'; }
  function esReducido() { return reducidoFlag; }

  function calidadPost() { return esBaja() ? 'baja' : calidadActual; }

  function aplicarPostproceso() {
    const obj = escenaObj;
    if (!obj || typeof obj.setPostEfectos !== 'function') return;
    const post = construirPostEfectos();
    obj.setPostEfectos(post);
  }

  function construirPostEfectos() {
    if (esReducido()) {
      // sólo tinte
      return { ...POST_EFECTOS_VACIO, tinteCalido: efectos.tinteCalido, vinetaSuave: false, nivel };
    }
    if (esBaja()) {
      // calidad Baja: sólo balanceo + tinte (post sin doble imagen/blur)
      return { ...POST_EFECTOS_VACIO, tinteCalido: efectos.tinteCalido, vinetaSuave: false, nivel };
    }
    const base = {
      nivel,
      tinteCalido: efectos.tinteCalido,
      vinetaSuave: efectos.vinetaSuave,
      dobleVision: efectos.dobleVision,
      dobleVisionPx: efectos.dobleVisionPx,
      blurPx: efectos.blurPx,
      aclaradoAlMantener: aclarado
    };
    if (aclarado) {
      return { ...base, blurPx: 0, dobleVision: false, dobleVisionPx: 0, aclaradoAlMantener: true };
    }
    return base;
  }

  function setNivel(n, anterior = null) {
    nivel = Math.max(0, Math.min(NIVELES_BORRACHERA, Number(n) || 0));
    efectos = obtenerEfectosNivel(nivel, { reducedMotion: esReducido() });
    aplicarPostproceso();
    // hipo sonoro
    if (efectos.hipoSonoro && !esBaja() && !esReducido()) {
      iniciarHipo();
    } else {
      detenerHipo();
    }
    // temporizador de respuesta (sólo visual/tiempo; no aplica jugada por sí mismo)
    if (efectos.temporizadorSeg > 0 && !esReducido()) iniciarTemporizadorRespuesta(efectos.temporizadorSeg);
    else detenerTemporizadorRespuesta();
    emit('borrachera3d', { nivel, efectos: { ...efectos }, anterior });
    return efectos;
  }

  function iniciarHipo() {
    if (hipoTimer) return;
    const tick = () => { if (!dispuesto && !estaSilenciado()) sonidoHipo(); };
    tick();
    const id = setInterval(tick, 1400 + Math.random() * 600);
    hipoTimer = id; temporizadores.add(id);
  }
  function detenerHipo() { if (hipoTimer) { clearInterval(hipoTimer); temporizadores.delete(hipoTimer); hipoTimer = null; } }

  function iniciarTemporizadorRespuesta(segundos) {
    detenerTemporizadorRespuesta();
    if (!segundos || segundos <= 0) return;
    respuestaTimer = iniciarTemporizadorApuesta(
      segundos,
      () => { emit('borrachera_temporizador_vence', { nivel }); },
      (restante) => { emit('borrachera_temporizador_tick', { restante, nivel }); }
    );
  }
  function detenerTemporizadorRespuesta() { if (respuestaTimer) { try { respuestaTimer(); } catch (_) {} respuestaTimer = null; } }

  function setCalidad(c) {
    calidadActual = c || calidadActual;
    if (escenaObj && typeof escenaObj.setCalidad === 'function') escenaObj.setCalidad(calidadActual);
    if (escenaObj && escenaObj.setPostCalidad) escenaObj.setPostCalidad(calidadPost());
    // recalcular efectos con calidad
    efectos = obtenerEfectosNivel(nivel, { reducedMotion: esReducido() });
    aplicarPostproceso();
    return calidadActual;
  }

  function setReducido(v) {
    reducidoFlag = Boolean(v);
    efectos = obtenerEfectosNivel(nivel, { reducedMotion: reducidoFlag });
    aplicarPostproceso();
  }

  function setAclarado(v) {
    aclarado = Boolean(v);
    if (escenaObj && typeof escenaObj.setAclaradoPost === 'function') escenaObj.setAclaradoPost(aclarado);
    aplicarPostproceso();
    return aclarado;
  }

  // --- AZOTAR CARTA ---
  function azotar(opts = {}) {
    const fuerza = Number(opts.fuerza) || 1;
    shake = { x: 0, y: 0, z: 0, t: 0, dur: esReducido() ? 0 : 220, magnitud: esBaja() ? 0.018 * fuerza : 0.035 * fuerza };
    spawnPolvo(opts.pos || [0, 0.82, 0], esBaja() ? 8 : 16, fuerza);
    if (!estaSilenciado()) { sonidoGolpeMadera(fuerza); sonidoCarta(); }
    emit('efecto_azotar', { ...opts, fuerza });
    return shake;
  }

  // --- VIVEZA ---
  function destelloDorado(opts = {}) {
    if (scene3d && THREE.Sprite && THREE.SpriteMaterial) {
      const mat = new THREE.SpriteMaterial({ color: 0xffd56a, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
      const sprite = new THREE.Sprite(mat);
      const p = opts.pos || [0, 1.0, -1.2];
      sprite.position.set(p[0], p[1], p[2]);
      sprite.scale.set(0.35, 0.35, 0.35);
      sprite.renderOrder = 999;
      scene3d.add(sprite);
      flashes.push({ sprite, mat, t: 0, dur: esReducido() ? 120 : 420 });
    }
    // leve temblor + destello
    shake = { x: 0, y: 0, z: 0, t: 0, dur: esReducido() ? 0 : 160, magnitud: 0.012 };
    emit('destello_dorado', opts);
    return true;
  }

  function cacharMentira(opts = {}) { return destelloDorado({ ...opts, tipo: 'mentira' }); }

  function monedasAlContador(cantidad = 1, opts = {}) {
    if (cantidad <= 0) return;
    const n = Math.min(MAX_MONEDAS, Math.max(1, Math.round(cantidad)));
    for (let i = 0; i < n; i++) {
      coinData.push({
        p: [(Math.random() - 0.5) * 0.2, 0.85, (Math.random() - 0.5) * 0.2 + 0.2],
        v: [(Math.random() - 0.5) * 0.8, 1.6 + Math.random() * 0.6, -0.6 + Math.random() * 0.3],
        t: 0, dur: esReducido() ? 200 : 650, activo: true, rot: Math.random() * Math.PI
      });
    }
    actualizarMonedasMatriz();
    if (!estaSilenciado()) sonidoMonedas();
    emit('monedas3d', { cantidad: n, ...opts });
  }

  function asegurarMonedas() {
    if (coins || !scene3d || !THREE.InstancedMesh) return;
    coinGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.015, 14);
    coinMat = new THREE.MeshStandardMaterial({ color: 0xffd56a, metalness: 0.7, roughness: 0.32, emissive: 0x5a420a, emissiveIntensity: 0.25 });
    coins = new THREE.InstancedMesh(coinGeo, coinMat, MAX_MONEDAS);
    coins.name = 'monedas3d';
    coins.count = 0;
    coins.frustumCulled = false;
    scene3d.add(coins);
  }

  function actualizarMonedasMatriz() {
    asegurarMonedas();
    if (!coins) return;
    let idx = 0;
    for (const c of coinData) {
      if (!c.activo) continue;
      if (idx >= MAX_MONEDAS) break;
      if (_m4 && _v3 && _q && _scale) {
        _v3.set(c.p[0], c.p[1], c.p[2]);
        if (_e) _e.set(c.rot, c.t * 8, 0);
        if (_q && _e) _q.setFromEuler(_e);
        _scale.set(1, 1, 1);
        _m4.compose(_v3, _q, _scale);
        coins.setMatrixAt(idx, _m4);
      }
      idx++;
    }
    coins.count = idx;
    if (coins.instanceMatrix) coins.instanceMatrix.needsUpdate = true;
  }

  // target world para "contador" (#saldo-monedas) con fallback
  function targetContador() {
    if (typeof document !== 'undefined' && camaraObj && THREE.Vector3) {
      const el = document.querySelector('#saldo-monedas');
      if (el) {
        const r = el.getBoundingClientRect();
        const root = document.querySelector('#mesa3d-root');
        const w = (root && root.clientWidth) || window.innerWidth || 1;
        const h = (root && root.clientHeight) || window.innerHeight || 1;
        const ndcX = ((r.left + r.width / 2) / w) * 2 - 1;
        const ndcY = -(((r.top + r.height / 2) / h) * 2 - 1);
        const v = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camaraObj);
        return [v.x, v.y, v.z];
      }
    }
    return [1.45, 1.35, -1.6];
  }

  // --- EFECTOS DE ESCENARIO (suscriptores de eventos) ---
  function esEscenario(id) { return escenarioActual === id; }

  function rafagaNieve(opts = {}) {
    if (!scene3d || escenarioActual !== 'cordillera') { /* permitir igual */ }
    const n = esBaja() ? 12 : (opts.cantidad || 60);
    spawnPolvo(opts.pos || [0, 2.2, -2.5], n, 1, { color: 0xffffff, tamano: 0.03, area: 4, subir: false });
    emit('nieve_rafaga', opts);
  }

  function parpadeoLuzMala(opts = {}) {
    emit('luz_mala_pulso', { ...opts, escenario: escenarioActual });
    // El runtime de escenarios 12C anima `luzFantasma`; aquí emitimos pulso visual.
  }

  function aullidoLobizon(opts = {}) {
    emit('lobizon_aullar', opts);
    if (!estaSilenciado() && !esReducido()) sonidoAullido();
  }

  function lunaLobizon(opts = {}) {
    emit('luna_activada', opts);
    if (!estaSilenciado()) sonidoFestejo();
  }

  function setEscenario(id) { escenarioActual = id || escenarioActual; }

  function setEstadoJugador(nuevo = {}) {
    const prevJ = estadoJugador.puntosJugador || 0;
    const prevR = estadoJugador.puntosRival || 0;
    estadoJugador = { ...estadoJugador, ...nuevo };
    // Lobizón al llegar a 25 puntos
    if (esEscenario('luna_llena')) {
      const j = estadoJugador.puntosJugador || 0; const r = estadoJugador.puntosRival || 0;
      if ((j >= 25 && prevJ < 25) || (r >= 25 && prevR < 25)) {
        aullidoLobizon({ puntosJugador: j, puntosRival: r });
        lunaLobizon({ puntosJugador: j, puntosRival: r });
      }
    }
    // Luz Mala cuando va ganando
    if (esEscenario('pampa_nocturna') && estadoJugador.ganando) parpadeoLuzMala();
  }

  // --- polvo / nieve con Points + reuso de geometría ---
  function spawnPolvo(pos, count, fuerza = 1, opts = {}) {
    if (!scene3d || !THREE.Points || !THREE.BufferGeometry) return;
    if (esReducido()) count = Math.min(count, 4);
    const n = Math.max(1, count);
    if (!dustPoints) {
      dustCount = 256;
      dustGeo = new THREE.BufferGeometry();
      dustPos = new Float32Array(dustCount * 3);
      dustVel = new Float32Array(dustCount * 3);
      const attr = THREE.Float32BufferAttribute ? new THREE.Float32BufferAttribute(dustPos, 3) : new THREE.BufferAttribute(dustPos, 3);
      dustGeo.setAttribute('position', attr);
      dustMat = new THREE.PointsMaterial({ color: opts.color || 0xbfa98c, size: opts.tamano || 0.018, transparent: true, opacity: 0.55, depthWrite: false });
      dustPoints = new THREE.Points(dustGeo, dustMat);
      dustPoints.name = 'efecto_polvo';
      dustPoints.frustumCulled = false;
      scene3d.add(dustPoints);
    }
    let added = 0;
    for (let i = 0; i < dustCount && added < n; i++) {
      const ix = i * 3;
      // reusa slots "muertos" (y<-10)
      if (dustPos[ix + 1] !== -1000) {
        // buscar slot reusable: si no, sobrescribir cíclico
      }
      dustPos[ix] = pos[0] + (Math.random() - 0.5) * 0.12;
      dustPos[ix + 1] = pos[1] + Math.random() * 0.04;
      dustPos[ix + 2] = pos[2] + (Math.random() - 0.5) * 0.12;
      dustVel[ix] = (Math.random() - 0.5) * 0.8 * fuerza;
      dustVel[ix + 1] = (0.4 + Math.random() * 0.8) * fuerza * (opts.subir === false ? -0.2 : 1);
      dustVel[ix + 2] = (Math.random() - 0.5) * 0.8 * fuerza;
      added++;
    }
    dustT = 0;
    const attr = dustGeo.attributes.position; if (attr) attr.needsUpdate = true;
  }

  function actualizarPolvo(dt) {
    if (!dustPoints || !dustPos) return;
    dustT += dt;
    for (let i = 0; i < dustCount; i++) {
      const ix = i * 3;
      if (dustPos[ix + 1] <= -1000) continue;
      dustPos[ix] += dustVel[ix] * dt;
      dustPos[ix + 1] += dustVel[ix + 1] * dt - 1.2 * dt * dt;
      dustPos[ix + 2] += dustVel[ix + 2] * dt;
      dustVel[ix + 1] -= 1.8 * dt;
      // se apaga
      if (dustT > 0.5) dustVel[ix] *= 0.94, dustVel[ix + 2] *= 0.94;
    }
    const attr = dustGeo.attributes.position; if (attr) attr.needsUpdate = true;
    if (dustMat) dustMat.opacity = Math.max(0, 0.55 * (1 - dustT / 0.7));
  }

  // --- cámara / balanceo / FOV ---
  function escalaBorrachera() {
    if (esReducido() || esBaja()) {
      // Baja: sólo balanceo + tinte; reducido: sólo tinte
      return esReducido() ? { balanceo: 0, fov: 0 } : { balanceo: efectos.oscilacionMesaDeg, fov: 0 };
    }
    return { balanceo: efectos.oscilacionMesaDeg, fov: fovBorrachera() };
  }

  function fovBorrachera() {
    if (esReducido() || esBaja()) return 0;
    // FOV + balanceo crecen con nivel
    return Math.min(8, nivel * 0.8);
  }

  function actualizar(dt) {
    if (dispuesto) return;
    const paso = Math.max(0, Math.min(0.1, dt || 0));
    tiempo += paso;

    // balanceo de cámara sinusoidal según nivel
    const balanceo = escalaBorrachera().balanceo;
    if (!esReducido() && balanceo > 0) {
      shake.x = Math.sin(tiempo * 1.7) * balanceo * 0.01;
      shake.y = Math.cos(tiempo * 1.3) * balanceo * 0.006;
      shake.z = Math.sin(tiempo * 0.9) * balanceo * 0.008;
    } else if (shake.dur <= 0) {
      // mantener balanceo separado del shake de azotar
    }

    // shake temporal de azotar
    if (shake.dur > 0) {
      shake.t += paso * 1000;
      const k = 1 - shake.t / shake.dur;
      if (k <= 0) { shake.dur = 0; }
      else {
        const m = shake.magnitud * k;
        shake.x = (Math.random() * 2 - 1) * m;
        shake.y = (Math.random() * 2 - 1) * m;
        shake.z = (Math.random() * 2 - 1) * m * 0.5;
      }
    }

    // FOV dinámico
    if (camaraObj && !esReducido()) {
      const objetivoFov = (camaraObj.fov || 60) + fovBorrachera() * (aclarado ? 0.3 : 1);
      // no acumular; se aplica en aplicarCamara
    }

    actualizarPolvo(paso);
    actualizarMonedas(paso);
    actualizarFlashes(paso);
  }

  function actualizarMonedas(dt) {
    if (!coins) return;
    const objetivo = targetContador();
    for (const c of coinData) {
      if (!c.activo) continue;
      c.t += dt;
      const k = Math.min(1, c.t / c.dur);
      // física simple + atracción al contador
      c.v[1] -= 2.0 * dt;
      c.p[0] += c.v[0] * dt; c.p[1] += c.v[1] * dt; c.p[2] += c.v[2] * dt;
      // atraer al final hacia el contador
      if (k > 0.25) {
        c.p[0] += (objetivo[0] - c.p[0]) * dt * 3;
        c.p[1] += (objetivo[1] - c.p[1]) * dt * 3;
        c.p[2] += (objetivo[2] - c.p[2]) * dt * 3;
      }
      c.rot += dt * 10;
      if (k >= 1) c.activo = false;
    }
    coinData = coinData.filter((c) => c.activo || c.t < c.dur + 1);
    actualizarMonedasMatriz();
  }

  function actualizarFlashes(dt) {
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i]; f.t += dt * 1000;
      const k = f.t / f.dur;
      if (f.mat) f.mat.opacity = Math.max(0, 0.95 * (1 - k));
      if (f.sprite) { const s = 0.35 + 0.45 * Math.sin(Math.min(1, k) * Math.PI); f.sprite.scale.set(s, s, s); }
      if (k >= 1) {
        if (f.sprite && f.sprite.parent) f.sprite.parent.remove(f.sprite);
        if (f.mat && f.mat.dispose) f.mat.dispose();
        flashes.splice(i, 1);
      }
    }
  }

  // aplica balanceo + FOV sin destruir la posición base de escena
  let _fovBase = null;
  function aplicarCamara(cam = camaraObj) {
    if (!cam) return;
    if (_fovBase === null) _fovBase = cam.fov || 60;
    const off = shake;
    cam.position.x += off.x || 0;
    cam.position.y += off.y || 0;
    cam.position.z += off.z || 0;
    const fovExtra = escalaBorrachera().fov * (aclarado ? 0.3 : 1);
    cam.fov = _fovBase + fovExtra;
    if (cam.updateProjectionMatrix) cam.updateProjectionMatrix();
  }

  function conectar() {
    // Borrachera (11B) sin duplicar principios
    escuchas.push(on('nivel_cabeza_cambiado', ({ nivel: n, anterior }) => setNivel(n, anterior)));
    escuchas.push(suscribirBorrachera((e) => {
      nivel = Math.max(0, Math.min(NIVELES_BORRACHERA, e.nivel || 0));
      efectos = e; aplicarPostproceso();
    }));

    // Azotar
    escuchas.push(on('carta_azotada', (p) => azotar({ pos: p.pos || [0, 0.82, 0], fuerza: p.fuerza || 1, ...p })));
    escuchas.push(on('azotar_carta', (p) => azotar(p || {})));

    // Viveza: destello dorado al cachar mentira
    escuchas.push(on('cachar_mentira', (p) => cacharMentira(p || {})));
    escuchas.push(on('cacharMentira', (p) => cacharMentira(p || {})));
    escuchas.push(on('mentira_detectada', (p) => cacharMentira(p || {})));
    escuchas.push(on('mintiendo', (p) => { /* no castiga; visual llama a cachar */ }));

    // Monedas 3D al ganar
    escuchas.push(on('monedas_cambiadas', ({ delta }) => { if (delta > 0) monedasAlContador(delta); }));
    escuchas.push(on('gano_monedas', ({ cantidad }) => monedasAlContador(cantidad || 1)));

    // Escenarios como suscriptores de eventos
    escuchas.push(on('escenario_cambiado', ({ id }) => setEscenario(id)));
    escenaObj && escenaObj.escenarios ? null : null;
    escuchas.push(on('rafaga_nieve', (p) => rafagaNieve(p || {})));
    escuchas.push(on('nieve', (p) => rafagaNieve(p || {})));
    escuchas.push(on('luz_mala_parpadeo', (p) => parpadeoLuzMala(p || {})));
    escuchas.push(on('lobizon_aullido', (p) => aullidoLobizon(p || {})));
    escuchas.push(on('luna_lobizon', (p) => lunaLobizon(p || {})));
    escuchas.push(on('puntos_cambiados', (p) => setEstadoJugador(p || {})));
    escuchas.push(on('motor:reparto', () => { /* nueva ronda */ }));
    escuchas.push(on('ronda_terminada', () => { }));

    // pausa render al ocultar pestaña
    if (typeof document !== 'undefined') {
      const onVis = () => { renderPausado = Boolean(document.hidden); };
      document.addEventListener('visibilitychange', onVis);
      escuchas.push(() => document.removeEventListener('visibilitychange', onVis));
      onVis();
    }

    aplicarPostproceso();
    return () => dispose();
  }

  // aclarado al mantener (hold)
  function conectarAclarado(objetivo) {
    if (!objetivo || !objetivo.addEventListener) return () => {};
    const down = () => setAclarado(true);
    const up = () => setAclarado(false);
    objetivo.addEventListener('pointerdown', down);
    objetivo.addEventListener('pointerup', up);
    objetivo.addEventListener('pointercancel', up);
    objetivo.addEventListener('pointerleave', up);
    return () => {
      objetivo.removeEventListener('pointerdown', down);
      objetivo.removeEventListener('pointerup', up);
      objetivo.removeEventListener('pointercancel', up);
      objetivo.removeEventListener('pointerleave', up);
    };
  }

  function dispose() {
    if (dispuesto) return;
    dispuesto = true;
    for (const q of escuchas) { try { q(); } catch (_) {} }
    escuchas.length = 0;
    detenerHipo(); detenerTemporizadorRespuesta();
    for (const id of temporizadores) { clearInterval(id); clearTimeout(id); }
    temporizadores.clear();
    // polvo
    try { if (dustPoints && dustPoints.parent) dustPoints.parent.remove(dustPoints); } catch (_) {}
    try { if (dustGeo && dustGeo.dispose) dustGeo.dispose(); } catch (_) {}
    try { if (dustMat && dustMat.dispose) dustMat.dispose(); } catch (_) {}
    dustPoints = null; dustGeo = null; dustMat = null; dustPos = null; dustVel = null;
    // monedas
    try { if (coins && coins.parent) coins.parent.remove(coins); } catch (_) {}
    try { if (coinGeo && coinGeo.dispose) coinGeo.dispose(); } catch (_) {}
    try { if (coinMat && coinMat.dispose) coinMat.dispose(); } catch (_) {}
    coins = null; coinGeo = null; coinMat = null; coinData = [];
    // flashes
    for (const f of flashes) {
      try { if (f.sprite && f.sprite.parent) f.sprite.parent.remove(f.sprite); } catch (_) {}
      try { if (f.mat && f.mat.dispose) f.mat.dispose(); } catch (_) {}
    }
    flashes.length = 0;
    if (escenaObj && typeof escenaObj.setPostEfectos === 'function') escenaObj.setPostEfectos({ ...POST_EFECTOS_VACIO });
  }

  return {
    conectar,
    conectarAclarado,
    setNivel,
    setCalidad,
    setReducido,
    setAclarado,
    setEscenario,
    setEstadoJugador,
    azotar,
    destelloDorado,
    cacharMentira,
    monedasAlContador,
    rafagaNieve,
    parpadeoLuzMala,
    aullidoLobizon,
    lunaLobizon,
    actualizar,
    aplicarCamara,
    dispose,
    get nivel() { return nivel; },
    get efectos() { return { ...efectos }; },
    get postEfectos() { return construirPostEfectos(); },
    get aclarado() { return aclarado; },
    get calidad() { return calidadActual; },
    get reducido() { return reducidoFlag; },
    get renderPausado() { return renderPausado; },
    get dispuesto() { return dispuesto; },
    get shake() { return { ...shake }; }
  };
}

export { obtenerEfectosNivel };
