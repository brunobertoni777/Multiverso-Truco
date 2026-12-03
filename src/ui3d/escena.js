// Escena base de la vista 3D: renderer, cámara, mesa, piso y recursos.
// El ambiente de cada rival se construye desde src/ui3d/escenarios3d.js usando
// el registro declarativo de src/data/escenarios3d.js.
// Three.js se carga de forma diferida mediante el importmap del index.html.
// No importa nada de src/engine, src/ai ni de los módulos de economía/efectos.

import { crearEscenarios3d } from './escenarios3d.js';
import { crearPostproceso, limitarResolucion } from './postproceso.js';
import {
  calcularEncuadreCamara,
  calcularEncuadre as calcularEncuadreCamaraAlias,
  CAMARA_ALTURA_TABLA,
  TRANSICION_CAMARA_MS,
  PRESET_DEFECTO,
  obtenerCamaraEscenario
} from './camara.js';

// Reexporta `calcularEncuadre` (compatibilidad 12E) desde camara.js (12G).
export { calcularEncuadre } from './camara.js';
export const CAMARA_ALTURA_TABLA_3D = CAMARA_ALTURA_TABLA;
export const CAMARA_ELEVACION_GRADOS = 30; // ETAPA 12G (antes 56/50-65)

let threePromise = null;

async function cargarThree() {
  if (!threePromise) threePromise = import('three');
  return threePromise;
}

export const CALIDADES_3D = {
  alta: {
    id: 'alta',
    maxPixelRatio: 2,
    antialias: true,
    sombras: true,
    mapaSombras: 2048,
    anchoTextura: 384,
    niebla: true
  },
  media: {
    id: 'media',
    maxPixelRatio: 1.5,
    antialias: true,
    sombras: true,
    mapaSombras: 1024,
    anchoTextura: 288,
    niebla: true
  },
  baja: {
    id: 'baja',
    maxPixelRatio: 1,
    antialias: false,
    sombras: false,
    mapaSombras: 512,
    anchoTextura: 192,
    niebla: false
  }
};

export function normalizarCalidad(calidad) {
  return CALIDADES_3D[calidad] ? calidad : 'alta';
}

export function obtenerAjustesCalidad(calidad) {
  return CALIDADES_3D[normalizarCalidad(calidad)];
}

// Registro común de recursos para liberar geometrías, materiales y texturas.
// Se usa tanto en la escena como en las cartas para evitar fugas de memoria.
export function crearRegistroDisposables() {
  const recursos = new Set();
  return {
    agregar(recurso) {
      if (recurso && typeof recurso.dispose === 'function') recursos.add(recurso);
      return recurso;
    },
    agregarTodos(lista) {
      if (lista) for (const r of lista) this.agregar(r);
      return lista;
    },
    quitar(recurso) {
      recursos.delete(recurso);
      return recurso;
    },
    get tamano() {
      return recursos.size;
    },
    disponer() {
      for (const recurso of recursos) {
        try {
          recurso.dispose();
        } catch (_) {
          // Un recurso ya liberado no debe romper el desmontaje.
        }
      }
      recursos.clear();
    }
  };
}

function crearRng(semilla) {
  let s = (semilla >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function crearTexturaMadera(THREE, registro, { base = '#4a2c17', veta = '#2b1a10', semilla = 7 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  const rnd = crearRng(semilla);
  for (let i = 0; i < 46; i++) {
    const y = rnd() * 256;
    const grosor = 1 + rnd() * 3.2;
    ctx.strokeStyle = veta;
    ctx.globalAlpha = 0.12 + rnd() * 0.28;
    ctx.lineWidth = grosor;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) {
      ctx.lineTo(x, y + Math.sin((x + i * 13) * 0.035) * (2.5 + rnd() * 2));
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const textura = new THREE.CanvasTexture(canvas);
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  registro.agregar(textura);
  return textura;
}

function crearTexturaPano(THREE, registro) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#16462c';
  ctx.fillRect(0, 0, 128, 128);
  const rnd = crearRng(23);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 128;
    const y = rnd() * 128;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 1, 1);
  }
  const textura = new THREE.CanvasTexture(canvas);
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.repeat.set(4, 3);
  textura.colorSpace = THREE.SRGBColorSpace;
  registro.agregar(textura);
  return textura;
}

// ETAPA 12G: cámara movida a `camara.js`. Pitch ~25-35°, encuadre automático.


export async function crearEscena({
  canvas,
  calidad = 'alta',
  reducido = false,
  escenarioId = 'bodegon',
  detalleRival = null,
  transicionEl = null,
  camaraPreset = PRESET_DEFECTO
} = {}) {
  const THREE = await cargarThree();
  const ajustes = obtenerAjustesCalidad(calidad);
  const registro = crearRegistroDisposables();

  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0x150d08);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: ajustes.antialias,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = ajustes.sombras;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(limitarResolucion(window.devicePixelRatio || 1, ajustes.maxPixelRatio));

  // --- Postproceso (ETAPA 12D): reuso de render target + quad; no-op sin WebGL ---
  const postproceso = crearPostproceso({ THREE, renderer, calidad, reducido });
  let postEfectos = {};

  const camara = new THREE.PerspectiveCamera(60, 1, 0.05, 40);

  // --- Texturas procedurales ---
  const texturaMesa = crearTexturaMadera(THREE, registro, { base: '#4a2c17', veta: '#2b1a10', semilla: 7 });
  texturaMesa.repeat.set(1.6, 1.1);
  const texturaPiso = crearTexturaMadera(THREE, registro, { base: '#2b1a10', veta: '#150c07', semilla: 17 });
  texturaPiso.repeat.set(7, 7);
  const texturaPano = crearTexturaPano(THREE, registro);
  const mapaPanoOriginal = texturaPano;

  // --- Piso base (cada escenario dibuja su propio suelo encima) ---
  const pisoGeo = new THREE.PlaneGeometry(18, 18);
  const pisoMat = new THREE.MeshStandardMaterial({ map: texturaPiso, roughness: 0.92, metalness: 0.02 });
  const piso = new THREE.Mesh(pisoGeo, pisoMat);
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = ajustes.sombras;
  escena.add(piso);
  registro.agregar(pisoGeo);
  registro.agregar(pisoMat);

  // --- Mesa de madera con paño verde ---
  const mesaGrupo = new THREE.Group();

  const tablonGeo = new THREE.BoxGeometry(2.95, 0.12, 1.86);
  const tablonMat = new THREE.MeshStandardMaterial({ map: texturaMesa, roughness: 0.72, metalness: 0.04 });
  const tablon = new THREE.Mesh(tablonGeo, tablonMat);
  tablon.position.y = 0.7;
  tablon.castShadow = ajustes.sombras;
  tablon.receiveShadow = ajustes.sombras;
  mesaGrupo.add(tablon);
  registro.agregar(tablonGeo);
  registro.agregar(tablonMat);

  const panoGeo = new THREE.BoxGeometry(2.48, 0.022, 1.42);
  const panoMat = new THREE.MeshStandardMaterial({
    map: texturaPano, roughness: 0.95, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 // no z-fighting con cartas
  });
  const pano = new THREE.Mesh(panoGeo, panoMat);
  pano.position.y = 0.772;
  pano.receiveShadow = ajustes.sombras;
  pano.renderOrder = 0;
  mesaGrupo.add(pano);
  registro.agregar(panoGeo);
  registro.agregar(panoMat);

  const patasGeo = new THREE.BoxGeometry(0.13, 0.7, 0.13);
  const patasMat = new THREE.MeshStandardMaterial({ color: 0x2b1a10, roughness: 0.85 });
  registro.agregar(patasGeo);
  registro.agregar(patasMat);
  for (const x of [-1.28, 1.28]) {
    for (const z of [-0.72, 0.72]) {
      const pata = new THREE.Mesh(patasGeo, patasMat);
      pata.position.set(x, 0.35, z);
      pata.castShadow = ajustes.sombras;
      mesaGrupo.add(pata);
    }
  }
  escena.add(mesaGrupo);

  // --- Ambiente declarativo del escenario (luces, props y partículas) ---
  const escenarios = crearEscenarios3d({
    THREE,
    escena,
    escenarioId,
    detalleRival,
    calidad,
    reducido,
    overlay: transicionEl,
    registro,
    alCambiar: ({ escenario }) => {
      if (!escenario || !escenario.pano) return;
      if (panoMat.color && typeof panoMat.color.setHex === 'function') {
        panoMat.color.setHex(escenario.pano.color);
      }
      // Algunos escenarios usan paño liso; al volver a uno texturado se
      // restaura la textura original en lugar de dejarla perdida.
      panoMat.map = escenario.pano.textura === false ? null : mapaPanoOriginal;
      panoMat.needsUpdate = true;
    }
  });

  // La silueta fija del rival fue reemplazada por el personaje low-poly de
  // src/ui3d/personajes.js. Se mantiene un ancla de respaldo para el globo.
  const posicionRival = new THREE.Vector3(0, 1.92, -1.62);

  // --- Cámara / responsive (ETAPA 12G) ---
  // Vista sentado a la mesa mirando al rival: pitch ~25-35°, encuadre
  // automático (cabeza+torso rival + mesa + zona de bazas) restando HUD.
  let vertical = false;
  let baseX = 0;
  let baseY = 1.55;
  let baseZ = 1.8;
  let tiempo = 0;
  let margenSuperior = 0;
  let margenInferior = 0;
  let encuadreActual = null;
  let escenarioActual = escenarioId || 'bodegon';
  let camaraPresetActual = camaraPreset || PRESET_DEFECTO;
  let cajaEncuadre = null;
  // transición suave 400 ms al cambiar preset / reencuadre
  let camaraActual = null;      // {baseX,baseY,baseZ,fov,lookAt}
  let camaraObjetivo = null;
  let transicionCamara = null;  // {tiempo, dur, desde, hacia}
  const camaraOverrides = {};   // override en vivo (debug/panel)

  function setMargenes(sup, inf) {
    const s = Math.max(0, Math.round(sup || 0));
    const i = Math.max(0, Math.round(inf || 0));
    if (s === margenSuperior && i === margenInferior) return encuadreActual;
    margenSuperior = s;
    margenInferior = i;
    reencuadrar();
    return encuadreActual;
  }

  function reencuadrar() {
    if (!ultimaMedida.ancho || !ultimaMedida.alto) return;
    redimensionar(ultimaMedida.ancho, ultimaMedida.alto, { suave: true });
  }

  const ultimaMedida = { ancho: 0, alto: 0 };

  function calcularObjetivo(w, h) {
    return calcularEncuadreCamara({
      ancho: w,
      alto: h,
      margenSuperior,
      margenInferior,
      preset: camaraPresetActual,
      escenarioId: escenarioActual,
      caja: cajaEncuadre,
      pitch: camaraOverrides.pitch ?? null,
      altura: camaraOverrides.altura ?? null,
      distancia: camaraOverrides.distancia ?? null,
      fov: camaraOverrides.fov ?? null,
      offsetX: camaraOverrides.offsetX ?? null,
      offsetY: camaraOverrides.offsetY ?? null,
      offsetZ: camaraOverrides.offsetZ ?? null,
      reducido
    });
  }

  function snapshotCamara() {
    return {
      baseX, baseY, baseZ, fov: camara.fov,
      lookAt: encuadreActual ? [...encuadreActual.lookAt] : [0, CAMARA_ALTURA_TABLA, 0]
    };
  }

  function aplicarCamara(c) {
    baseX = c.baseX; baseY = c.baseY; baseZ = c.baseZ;
    camara.fov = c.fov;
    camara.position.set(baseX, baseY, baseZ);
    camara.lookAt(c.lookAt[0], c.lookAt[1], c.lookAt[2]);
    camara.updateProjectionMatrix();
  }

  function transicionarCamara(objetivo, ms = TRANSICION_CAMARA_MS) {
    const desde = camaraActual ? { ...camaraActual, lookAt: [...camaraActual.lookAt] } : snapshotCamara();
    camaraObjetivo = objetivo;
    if (reducido || ms <= 0) { camaraActual = objetivo; aplicarCamara(objetivo); transicionCamara = null; return; }
    transicionCamara = { tiempo: 0, dur: ms, desde, hacia: objetivo };
  }

  function redimensionar(ancho, alto, { suave = false } = {}) {
    const w = Math.max(1, ancho || canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, alto || canvas.clientHeight || window.innerHeight);
    ultimaMedida.ancho = w;
    ultimaMedida.alto = h;
    vertical = h > w;
    camara.aspect = w / h;

    const enc = calcularObjetivo(w, h);
    encuadreActual = enc;
    const objetivo = { baseX: enc.baseX, baseY: enc.baseY, baseZ: enc.baseZ, fov: enc.fov, lookAt: [...enc.lookAt] };
    const estabaVacia = !camaraActual;
    if (!suave || estabaVacia || reducido) {
      camaraActual = objetivo; aplicarCamara(objetivo); transicionCamara = null;
    } else {
      transicionarCamara(objetivo, TRANSICION_CAMARA_MS);
    }
    renderer.setSize(w, h, false);
    if (postproceso && typeof postproceso.setSize === 'function') postproceso.setSize(w, h);
  }

  redimensionar(canvas.clientWidth, canvas.clientHeight);

  const centroMira = new THREE.Vector3(0, CAMARA_ALTURA_TABLA, 0);
  function actualizarCamara(dt) {
    if (transicionCamara) {
      transicionCamara.tiempo += dt * 1000;
      const p = Math.min(1, transicionCamara.tiempo / transicionCamara.dur);
      const k = reducido ? 1 : (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
      const a = transicionCamara.desde; const b = transicionCamara.hacia;
      const mezcla = {
        baseX: a.baseX + (b.baseX - a.baseX) * k,
        baseY: a.baseY + (b.baseY - a.baseY) * k,
        baseZ: a.baseZ + (b.baseZ - a.baseZ) * k,
        fov: a.fov + (b.fov - a.fov) * k,
        lookAt: [
          a.lookAt[0] + (b.lookAt[0] - a.lookAt[0]) * k,
          a.lookAt[1] + (b.lookAt[1] - a.lookAt[1]) * k,
          a.lookAt[2] + (b.lookAt[2] - a.lookAt[2]) * k
        ]
      };
      camaraActual = mezcla; aplicarCamara(mezcla);
      if (p >= 1) { transicionCamara = null; camaraActual = b; aplicarCamara(b); }
    } else if (camaraObjetivo && !camaraActual) {
      camaraActual = camaraObjetivo; aplicarCamara(camaraObjetivo);
    }
  }

  function actualizar(dt) {
    tiempo += dt;
    actualizarCamara(dt);
    const respiracion = reducido ? 0 : Math.sin(tiempo * 0.95) * 0.0035; // balanceo mínimo
    const desplazamiento = escenarios ? escenarios.obtenerOffsetCamara() : { x: 0, y: 0, z: 0 };
    const c = camaraActual || { baseX, baseY, baseZ, lookAt: [0, CAMARA_ALTURA_TABLA, 0] };
    camara.position.set(c.baseX + desplazamiento.x, c.baseY + respiracion + desplazamiento.y, c.baseZ + desplazamiento.z);
    const mira = encuadreActual ? encuadreActual.lookAt : [0, CAMARA_ALTURA_TABLA, 0];
    centroMira.set(mira[0], mira[1], mira[2]);
    camara.lookAt(centroMira);
    if (escenarios) escenarios.actualizar(dt);
  }

  // ETAPA 12G APIs
  function setCamaraPreset(preset) {
    camaraPresetActual = (typeof preset === 'string' && preset) ? preset : PRESET_DEFECTO;
    reencuadrar();
    return camaraPresetActual;
  }
  function setCajaEncuadre(caja) { cajaEncuadre = caja || null; reencuadrar(); return cajaEncuadre; }
  function setCamaraOverrides(ov = {}) { Object.assign(camaraOverrides, ov); reencuadrar(); return { ...camaraOverrides }; }
  function limpiarCamaraOverrides() { for (const k of Object.keys(camaraOverrides)) delete camaraOverrides[k]; reencuadrar(); }
  function getCamaraEstado() {
    return {
      pitch: encuadreActual ? encuadreActual.pitch : 30,
      altura: camaraActual ? camaraActual.baseY : baseY,
      distancia: encuadreActual ? encuadreActual.distancia : 1.95,
      fov: camara.fov,
      offsetX: camaraOverrides.offsetX ?? 0,
      offsetY: camaraOverrides.offsetY ?? 0,
      offsetZ: camaraOverrides.offsetZ ?? 0,
      preset: camaraPresetActual,
      escenarioId: escenarioActual,
      transicionMs: TRANSICION_CAMARA_MS
    };
  }

  function proyectarAPantalla(vector, ancho, alto) {
    const v = vector.clone().project(camara);
    return {
      x: (v.x * 0.5 + 0.5) * (ancho || canvas.clientWidth || 1),
      y: (-v.y * 0.5 + 0.5) * (alto || canvas.clientHeight || 1),
      visible: v.z > -1 && v.z < 1
    };
  }

  function setCalidad(nuevaCalidad) {
    const nuevos = obtenerAjustesCalidad(nuevaCalidad);
    renderer.setPixelRatio(limitarResolucion(window.devicePixelRatio || 1, nuevos.maxPixelRatio));
    renderer.shadowMap.enabled = nuevos.sombras;
    renderer.shadowMap.needsUpdate = true;
    if (escenarios) escenarios.setCalidad(nuevos.id);
    if (postproceso) { postproceso.setCalidad(nuevos.id); postproceso.setReducido(reducido); }
    redimensionar(canvas.clientWidth, canvas.clientHeight);
    return nuevos;
  }

  function setEscenario(id, opciones = {}) {
    escenarioActual = id || escenarioActual;
    const res = escenarios ? escenarios.cambiarEscenario(id, opciones) : null;
    reencuadrar(); // cambiar de escenario reencuadra solo, sin saltos bruscos
    return res;
  }

  function setEstadoJugador(estado) {
    if (escenarios) escenarios.setEstadoJugador(estado);
  }

  let renderPausado = false;
  function render() {
    if (renderPausado) return;
    if (postproceso && typeof postproceso.render === 'function') {
      postproceso.render(escena, camara, postEfectos);
      if (postproceso.actualizar) postproceso.actualizar(0.016);
    } else {
      renderer.render(escena, camara);
    }
  }
  function setRenderPausa(v) { renderPausado = Boolean(v); return renderPausado; }

  function disponer() {
    if (postproceso) postproceso.dispose();
    if (escenarios) escenarios.dispose();
    escena.traverse((objeto) => {
      if (objeto.geometry) registro.agregar(objeto.geometry);
      if (objeto.material) {
        const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
        for (const material of materiales) {
          if (!material) continue;
          if (material.map) registro.agregar(material.map);
          if (material.emissiveMap) registro.agregar(material.emissiveMap);
          if (material.normalMap) registro.agregar(material.normalMap);
          registro.agregar(material);
        }
      }
    });
    try {
      renderer.forceContextLoss();
    } catch (_) {
      // Algunos navegadores no exponen forceContextLoss; dispose alcanza.
    }
    renderer.dispose();
    registro.disponer();
  }

  return {
    THREE,
    escena,
    camara,
    renderer,
    ajustes,
    escenarios,
    vertical: () => vertical,
    redimensionar,
    actualizar,
    render,
    proyectarAPantalla,
    setMargenes,
    obtenerEncuadre: () => encuadreActual,
    obtenerPosicionRival: () => posicionRival,
    setCalidad,
    setEscenario,
    setEstadoJugador,
    setRenderPausa,
    setCamaraPreset,
    setCajaEncuadre,
    setCamaraOverrides,
    limpiarCamaraOverrides,
    obtenerCamaraEstado: getCamaraEstado,
    get camaraPreset() { return camaraPresetActual; },
    setPostEfectos(ef) { postEfectos = ef || {}; return postEfectos; },
    setPostCalidad(c) { if (postproceso) postproceso.setCalidad(c); return c; },
    setAclaradoPost(v) { if (postproceso) postproceso.setAclarado(v); return v; },
    get postproceso() { return postproceso; },
    dispose: disponer
  };
}
