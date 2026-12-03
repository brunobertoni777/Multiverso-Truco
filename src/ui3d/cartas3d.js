// Cartas 3D: planos finos de doble cara, texturas derivadas del SVG existente
// (dibujarCarta / dibujarDorso), cache de las 40 caras y sistema de tweens propio.
// No contiene reglas ni decisiones: sólo representa el estado que le pasa el motor.

import { PALOS, VALORES } from '../engine/motor.js';
import { dibujarCarta, dibujarDorso } from '../cards/cartasSvg.js';
import { emit } from '../events.js';
import { crearRegistroDisposables, obtenerAjustesCalidad } from './escena.js';
import { factorRitmo, msCentroRival, msRecoger, escalarMs } from './ritmo3d.js';

const ANCHO_CARTA = 0.42;   // ETAPA 12J: +~75%; 5:7 con ALTO_CARTA
const ALTO_CARTA = 0.588;   // 5:7
const GROSOR_CARTA = 0.003;
const ALTURA_PANO = 0.772;  // altura paño mesa
const ALTURA_APOYO = ALTURA_PANO + GROSOR_CARTA + 0.003; // +3mm; polygonOffset + renderOrder

export function claveCarta(carta) {
  if (!carta) return 'dorso';
  return `${carta.palo}-${carta.valor}`;
}

export function clavesAtlas() {
  const claves = [];
  for (const palo of PALOS) {
    for (const valor of VALORES) claves.push(`${palo}-${valor}`);
  }
  claves.push('dorso');
  return claves;
}

function easingSalida(p) {
  return 1 - Math.pow(1 - p, 3);
}

function easingSuave(p) {
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}

export function crearSistemaTweens() {
  const activos = [];

  function agregar({ duracion = 350, retraso = 0, easing = easingSalida, actualizar, alTerminar } = {}) {
    const tween = {
      tiempo: -Math.max(0, retraso),
      duracion: Math.max(0, duracion),
      easing,
      actualizar,
      alTerminar,
      cancelado: false
    };
    activos.push(tween);
    return {
      cancelar() {
        tween.cancelado = true;
      }
    };
  }

  function update(dt) {
    for (let i = activos.length - 1; i >= 0; i--) {
      const tween = activos[i];
      if (tween.cancelado) {
        activos.splice(i, 1);
        continue;
      }
      tween.tiempo += dt;
      if (tween.tiempo < 0) continue;
      const p = tween.duracion <= 0 ? 1 : Math.min(1, tween.tiempo / tween.duracion);
      if (tween.actualizar) tween.actualizar(tween.easing ? tween.easing(p) : p, p);
      if (p >= 1) {
        activos.splice(i, 1);
        if (tween.alTerminar) tween.alTerminar();
      }
    }
  }

  function limpiar() {
    activos.length = 0;
  }

  return { agregar, update, limpiar, get activos() { return activos.length; } };
}

function svgADataUri(svg, ancho, alto) {
  const conTamano = svg.replace(
    '<svg ',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" `
  );
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(conTamano)}`;
}

function cargarImagen(src) {
  return new Promise((resolver, rechazar) => {
    const img = new Image();
    img.onload = () => resolver(img);
    img.onerror = () => rechazar(new Error('No se pudo rasterizar el SVG de la carta'));
    img.decoding = 'async';
    img.src = src;
  });
}

function crearFabricaTexturas(THREE, registro, renderer = null, estilo = 'toon') {
  const cache = new Map();
  const retro = estilo === 'retro' || estilo === 'retro-oscuro';
  const maxAniso = renderer && renderer.capabilities && typeof renderer.capabilities.getMaxAnisotropy === 'function'
    ? renderer.capabilities.getMaxAnisotropy() : 16;

  function dibujarEnCanvas(svg, ancho, alto, fondo) {
    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = alto;
    const ctx = canvas.getContext('2d');
    if (fondo) {
      ctx.fillStyle = fondo;
      ctx.fillRect(0, 0, ancho, alto);
    }
    return { canvas, ctx };
  }

  async function crearTextura(svg, ancho, alto, clave, fondo) {
    if (cache.has(clave)) return cache.get(clave);
    const { canvas, ctx } = dibujarEnCanvas(svg, ancho, alto, fondo);
    try {
      const img = await cargarImagen(svgADataUri(svg, ancho, alto));
      ctx.drawImage(img, 0, 0, ancho, alto);
    } catch (_) {
      ctx.fillStyle = fondo || '#f6ecd4';
      ctx.fillRect(0, 0, ancho, alto);
      ctx.strokeStyle = '#c9a24b';
      ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, ancho - 6, alto - 6);
    }
    const textura = new THREE.CanvasTexture(canvas);
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.anisotropy = maxAniso;                       // anisotropía máxima del dispositivo
    if (retro) {
      textura.magFilter = THREE.NearestFilter;           // Retro oscuro: NearestFilter
      textura.minFilter = THREE.NearestFilter;
      textura.generateMipmaps = false;
    } else {
      textura.magFilter = THREE.LinearFilter;            // Toon limpio: LinearMipmapLinearFilter
      textura.minFilter = THREE.LinearMipmapLinearFilter;
      textura.generateMipmaps = true;
    }
    textura.needsUpdate = true;
    registro.agregar(textura);
    cache.set(clave, textura);
    return textura;
  }

  async function precargar(anchoBase) {
    // ETAPA 12J: textura de cara 512x768; no 64x96 para 3D Toon.
    const ancho = 512;
    const alto = 768;
    const tareas = [];
    for (const palo of PALOS) {
      for (const valor of VALORES) {
        tareas.push(crearTextura(dibujarCarta(palo, valor), ancho, alto, `cara:${ancho}:${palo}-${valor}`, '#f6ecd4'));
      }
    }
    tareas.push(crearTextura(dibujarDorso(), ancho, alto, `dorso:${ancho}`, '#7a1f2b'));
    await Promise.all(tareas);
    return { ancho, alto };
  }

  function obtenerCara(palo, valor, ancho) {
    const clave = `cara:${Math.max(160, Math.round(ancho))}:${palo}-${valor}`;
    return cache.get(clave) || [...cache.entries()].find(([k]) => k.includes(`:${palo}-${valor}`))?.[1] || null;
  }

  function obtenerDorso(ancho) {
    const clave = `dorso:${Math.max(160, Math.round(ancho))}`;
    return cache.get(clave) || [...cache.entries()].find(([k]) => k.startsWith('dorso:'))?.[1] || null;
  }

  return { precargar, obtenerCara, obtenerDorso, tamano: () => cache.size };
}

// Mano del jugador más arriba sobre la mesa y con más separación entre cartas.
const POS_MANO_J0 = [
  { x: -0.42, y: 0.812, z: 0.45, rx: 0.5, ry: 0, rz: 0.06 },
  { x: 0, y: 0.815, z: 0.47, rx: 0.48, ry: 0, rz: 0 },
  { x: 0.42, y: 0.812, z: 0.45, rx: 0.5, ry: 0, rz: -0.06 }
];

const SEPARACION_MANO_J0 = 0.085;

const POS_MANO_J1 = [
  { x: -0.28, y: 0.81, z: -0.42, rx: Math.PI + 0.45, ry: 0, rz: -0.06 },
  { x: 0, y: 0.814, z: -0.45, rx: Math.PI + 0.44, ry: 0, rz: 0 },
  { x: 0.28, y: 0.81, z: -0.42, rx: Math.PI + 0.45, ry: 0, rz: 0.06 }
];

const POS_DECK = { x: 0.72, y: 0.83, z: -0.3, rx: 0.1, ry: 0.2, rz: 0.05 };

// Zona de bazas: tres columnas (baza 1, 2, 3). En cada columna la carta del
// jugador (sur) y la del rival (norte) quedan enfrentadas. No se recogen al
// cerrar cada baza; permanecen hasta el final de la ronda.
// ETAPA 12J: grilla 3 columnas (baza1,2,3) x 2 filas (rival arriba, jugador abajo).
// Posiciones FIJAS, sin superposición, separación >=15% del ancho de carta. Planas.
const ANCHO_COLUMNA = ANCHO_CARTA * 1.30; // gap ~30%; zona >=60% ancho mesa
const Z_FILA = ALTO_CARTA * 0.55 + 0.03;  // filas separadas; sin solapar
const MESA_JUEGO_MIN_RATIO = 0.6;         // zona de juego >=60% ancho mesa
function posicionMesa(quien, baza) {
  const col = Math.max(0, Math.min(2, (baza || 0))) - 1; // baza idx 0,1,2 -> -1,0,1
  const x = col * ANCHO_COLUMNA;
  // rival arriba (z-), jugador abajo (z+); planas sobre la mesa sin inclinación.
  return {
    x,
    y: ALTURA_APOYO,
    z: quien === 0 ? Z_FILA : -Z_FILA,
    rx: 0, ry: 0, rz: 0
  };
}

function aplicarMarca(visual) {
  const em = visual.emisivo || 0;
  const op = visual.atenuada ? 0.74 : 1;
  for (const m of visual.materiales || []) {
    if (m.emissive && typeof m.emissive.setHex === 'function') {
      m.emissive.setHex(em);
      m.emissiveIntensity = em ? 0.55 : 0;
    }
    if ('opacity' in m) {
      m.opacity = visual.removida ? m.opacity : op;
      if (em || visual.atenuada || visual.parda) m.transparent = true;
    }
  }
}

export async function crearVistaCartas({ THREE, escena, calidad = 'alta', reducido = false, ritmo = 'normal', renderer = null, estilo = 'toon' } = {}) {
  const ajustes = obtenerAjustesCalidad(calidad);
  const registro = crearRegistroDisposables();
  const tweens = crearSistemaTweens();
  const raiz = new THREE.Group();
  raiz.name = 'cartas3d';
  escena.add(raiz);
  let ritmoActual = ritmo;

  const fabrica = crearFabricaTexturas(THREE, registro, renderer, estilo);
  const dimensiones = await fabrica.precargar(ajustes.anchoTextura);

  const geometriaCuerpo = new THREE.BoxGeometry(ANCHO_CARTA, GROSOR_CARTA * 2, ALTO_CARTA);
  const geometriaPlano = new THREE.PlaneGeometry(ANCHO_CARTA, ALTO_CARTA);
  registro.agregar(geometriaCuerpo);
  registro.agregar(geometriaPlano);

  const manoJ0 = new Map();
  const manoJ1 = new Map();
  const mesaJ0 = new Map();
  const mesaJ1 = new Map();
  const ocultas = new Set();
  const temporizadores = new Set();

  let ordenJ0 = [];
  let indicesJugables = new Set();
  let indiceHover = -1;
  let indiceSeleccion = -1;
  let anterior = null;
  let hoverActual = 0;
  let timerCentroRival = null;

  function duracion(ms) {
    return reducido ? 0 : Math.round(ms * factorRitmo(ritmoActual));
  }

  function setRitmo(nuevo) { ritmoActual = nuevo; }

  function programar(fn, ms) {
    if (reducido) {
      fn();
      return null;
    }
    const id = setTimeout(() => {
      temporizadores.delete(id);
      fn();
    }, Math.round(ms * factorRitmo(ritmoActual)));
    temporizadores.add(id);
    return id;
  }

  function crearMallaCarta(cara, dorso) {
    const grupo = new THREE.Group();

    const materialCuerpo = new THREE.MeshStandardMaterial({
      color: 0xe8d8b5,
      roughness: 0.82,
      metalness: 0.02
    });
    const cuerpo = new THREE.Mesh(geometriaCuerpo, materialCuerpo);
    cuerpo.castShadow = true;
    cuerpo.renderOrder = 9;
    grupo.add(cuerpo);
    registro.agregar(materialCuerpo);

    const materialCara = new THREE.MeshStandardMaterial({
      map: cara,
      roughness: 0.74,
      metalness: 0.02,
      transparent: true,
      opacity: 1
    });
    const planoFrente = new THREE.Mesh(geometriaPlano, materialCara);
    planoFrente.rotation.x = -Math.PI / 2;
    planoFrente.position.y = GROSOR_CARTA - 0.0005; // +3mm; no se hunde ni se corta
    planoFrente.renderOrder = 11;                  // renderOrder mayor que el paño
    materialCara.polygonOffset = true; materialCara.polygonOffsetFactor = -1; materialCara.polygonOffsetUnits = -1;
    materialCara.depthWrite = true;
    grupo.add(planoFrente);
    registro.agregar(materialCara);

    const materialDorso = new THREE.MeshStandardMaterial({
      map: dorso,
      roughness: 0.8,
      metalness: 0.02,
      transparent: true,
      opacity: 1
    });
    const planoDorso = new THREE.Mesh(geometriaPlano, materialDorso);
    planoDorso.rotation.x = Math.PI / 2;
    planoDorso.position.y = -(GROSOR_CARTA - 0.0005);
    planoDorso.renderOrder = 9;
    grupo.add(planoDorso);
    registro.agregar(materialDorso);

    return { grupo, materiales: [materialCuerpo, materialCara, materialDorso] };
  }

  function crearCarta(carta, { tipo, indice = -1, oculta = false } = {}) {
    const clave = oculta ? 'dorso' : claveCarta(carta);
    const cara = oculta ? null : fabrica.obtenerCara(carta.palo, carta.valor, dimensiones.ancho);
    const dorso = fabrica.obtenerDorso(dimensiones.ancho);
    const { grupo, materiales } = crearMallaCarta(cara, dorso);

    grupo.position.set(POS_DECK.x, POS_DECK.y, POS_DECK.z);
    grupo.rotation.set(POS_DECK.rx, POS_DECK.ry, POS_DECK.rz);
    grupo.userData.carta3d = { clave, tipo, indice };
    grupo.userData.indiceJugador = indice;
    grupo.renderOrder = 10; // renderOrder mayor que paño
    raiz.add(grupo);

    const visual = {
      clave,
      carta,
      grupo,
      materiales,
      tipo,
      indice,
      posBase: grupo.position.clone(),
      rotBase: { x: grupo.rotation.x, y: grupo.rotation.y, z: grupo.rotation.z },
      hover: 0,
      hoverObjetivo: 0,
      seleccion: 0,
      seleccionObjetivo: 0,
      tween: null,
      removida: false,
      escalaExtra: 0,
      centroRival: false,
      emisivo: 0,
      atenuada: false,
      parda: false
    };
    return visual;
  }

  function moverCarta(visual, destino, { duracionMs = 350, retrasoMs = 0, arco = 0, alTerminar } = {}) {
    if (visual.tween) visual.tween.cancelar();
    const desdePos = visual.posBase.clone();
    const desdeRot = { ...visual.rotBase };
    const destinoPos = new THREE.Vector3(destino.x, destino.y, destino.z);
    const destinoRot = {
      x: destino.rx ?? desdeRot.x,
      y: destino.ry ?? desdeRot.y,
      z: destino.rz ?? desdeRot.z
    };

    visual.tween = tweens.agregar({
      duracion: duracion(duracionMs),
      retraso: reducido ? 0 : retrasoMs,
      easing: easingSuave,
      actualizar(p) {
        visual.posBase.lerpVectors(desdePos, destinoPos, p);
        visual.posBase.y += Math.sin(p * Math.PI) * arco;
        visual.rotBase.x = desdeRot.x + (destinoRot.x - desdeRot.x) * p;
        visual.rotBase.y = desdeRot.y + (destinoRot.y - desdeRot.y) * p;
        visual.rotBase.z = desdeRot.z + (destinoRot.z - desdeRot.z) * p;
      },
      alTerminar
    });
    return visual.tween;
  }

  function destruirCarta(visual) {
    if (!visual || visual.destruida) return;
    visual.destruida = true;
    for (const material of visual.materiales) {
      if (registro.quitar) registro.quitar(material);
      material.dispose();
    }
    visual.materiales.length = 0;
  }

  function quitarCarta(visual, { fade = false, ms = 0 } = {}) {
    if (!visual || visual.removida) return;
    if (visual.tween) visual.tween.cancelar();
    visual.removida = true;
    const retirar = () => {
      if (visual.grupo.parent === raiz) raiz.remove(visual.grupo);
      destruirCarta(visual);
    };
    if (!fade || reducido) {
      retirar();
      return;
    }
    for (const material of visual.materiales) {
      material.transparent = true;
      material.opacity = 1;
    }
    const desde = visual.grupo.position.clone();
    const desdeRot = visual.grupo.rotation.clone();
    tweens.agregar({
      duracion: duracion(ms || 520),
      easing: easingSalida,
      actualizar(p) {
        visual.grupo.position.set(desde.x, desde.y + p * 0.45, desde.z);
        visual.grupo.rotation.set(desdeRot.x, desdeRot.y, desdeRot.z + p * 0.5);
        for (const material of visual.materiales) material.opacity = 1 - p;
      },
      alTerminar() {
        retirar();
        for (const material of visual.materiales) {
          material.opacity = 1;
        }
      }
    });
  }

  function limpiarTodo() {
    tweens.limpiar();
    for (const id of temporizadores) clearTimeout(id);
    temporizadores.clear();
    const visuales = [...manoJ0.values(), ...manoJ1.values(), ...mesaJ0.values(), ...mesaJ1.values()];
    for (const visual of visuales) {
      if (visual.grupo.parent === raiz) raiz.remove(visual.grupo);
      destruirCarta(visual);
    }
    manoJ0.clear();
    manoJ1.clear();
    mesaJ0.clear();
    mesaJ1.clear();
    ocultas.clear();
    ordenJ0 = [];
    indiceHover = -1;
    indiceSeleccion = -1;
    anterior = null;
  }

  function posicionManoJ0(indice, total) {
    const base = POS_MANO_J0[Math.min(indice, 2)] || POS_MANO_J0[1];
    const centro = (total - 1) / 2;
    return {
      ...base,
      x: base.x - (indice - centro) * SEPARACION_MANO_J0
    };
  }

  function posicionManoJ1(indice, total) {
    const base = POS_MANO_J1[Math.min(indice, 2)] || POS_MANO_J1[1];
    const centro = (total - 1) / 2;
    return {
      ...base,
      x: base.x - (indice - centro) * 0.045
    };
  }

  function crearManoJ0(cartas, { animar = true } = {}) {
    // ETAPA 12J: la mano del jugador vive en el HUD HTML; no se crean cartas 3D.
    ordenJ0 = []; // no hay manoJ0 3D
  }

  function crearManoJ1(cantidad, { animar = true } = {}) {
    const previas = [...manoJ1.values()];
    for (const visual of previas) {
      manoJ1.delete(visual.clave);
      quitarCarta(visual);
    }
    for (let i = 0; i < cantidad; i++) {
      const visual = crearCarta(null, { tipo: 'mano1', indice: i, oculta: true });
      const clave = `oculta:${i}:${claveCarta(null)}`;
      visual.clave = clave;
      manoJ1.set(clave, visual);
      const destino = posicionManoJ1(i, cantidad);
      moverCarta(visual, destino, {
        duracionMs: animar ? 400 : 0,
        retrasoMs: animar ? 60 + i * 75 : 0,
        arco: animar ? 0.15 : 0
      });
    }
  }

  function reacomodarManoJ0() {
    ordenJ0.forEach((clave, indice) => {
      const visual = manoJ0.get(clave);
      if (!visual) return;
      visual.indice = indice;
      visual.grupo.userData.indiceJugador = indice;
      moverCarta(visual, posicionManoJ0(indice, ordenJ0.length), { duracionMs: 280 });
    });
  }

  function aplicarJugables() {
    for (const [, visual] of manoJ0) {
      const indice = visual.indice;
      visual.hoverObjetivo = indice === indiceHover && indicesJugables.has(indice) ? 1 : 0;
      visual.seleccionObjetivo = indice === indiceSeleccion && indicesJugables.has(indice) ? 1 : 0;
    }
  }

  function establecerJugables(indices) {
    indicesJugables = new Set(indices || []);
    if (!indicesJugables.has(indiceHover)) indiceHover = -1;
    if (!indicesJugables.has(indiceSeleccion)) indiceSeleccion = -1;
    aplicarJugables();
  }

  function setHover(indice) {
    const nuevo = indicesJugables.has(indice) ? indice : -1;
    if (nuevo === indiceHover) return;
    indiceHover = nuevo;
    aplicarJugables();
  }

  function setSeleccion(indice) {
    const nuevo = indicesJugables.has(indice) ? indice : -1;
    if (nuevo === indiceSeleccion) return;
    indiceSeleccion = nuevo;
    aplicarJugables();
  }

  function obtenerJugables() {
    // ETAPA 12J: no hay cartas de mano 3D; jugadas desde HUD HTML.
    return [];
  }

  // ETAPA 12J: ampliar carta de la mesa (no mano). Devuelve {carta, objeto} o null.
  function obtenerCartaDesdeObjeto(objeto) {
    let actual = objeto;
    while (actual) {
      const info = actual.userData && actual.userData.carta3d;
      if (info && (info.tipo === 'mesa0' || info.tipo === 'mesa1')) {
        const mapa = info.tipo === 'mesa0' ? mesaJ0 : mesaJ1;
        const visual = mapa.get(info.clave);
        return visual ? { carta: visual.carta, objeto: actual, quien: info.tipo === 'mesa0' ? 0 : 1 } : null;
      }
      actual = actual.parent;
    }
    return null;
  }
  function obtenerCartasMesa() {
    const out = [];
    for (const mapa of [mesaJ0, mesaJ1]) for (const v of mapa.values()) if (!v.removida) out.push(v.grupo);
    return out;
  }

  function obtenerIndiceDesdeObjeto(objeto) {
    let actual = objeto;
    while (actual) {
      if (actual.userData && typeof actual.userData.indiceJugador === 'number' && actual.userData.carta3d?.tipo === 'mano0') {
        return actual.userData.indiceJugador;
      }
      actual = actual.parent;
    }
    return -1;
  }

  function sincronizarManoJ0(estado, contexto) {
    // ETAPA 12J: no hay mano 3D del jugador; sólo la carta en la mesa al jugarla.
    // `sincronizarMesa` crea la carta jugada; no duplicar ni reacomodar manoJ0.
  }

  function sincronizarManoJ1(estado, contexto) {
    const cantidad = estado.manos[1].length;
    if (manoJ1.size === cantidad) {
      let i = 0;
      for (const visual of manoJ1.values()) {
        visual.indice = i;
        moverCarta(visual, posicionManoJ1(i, cantidad), { duracionMs: 260 });
        i++;
      }
      return;
    }
    crearManoJ1(cantidad, { animar: contexto.animar !== false });
  }

  function posicionMesaDe(quien, baza) {
    const p = posicionMesa(quien, baza);
    return p;
  }

  function sincronizarMesa(estado, contexto) {
    const pendientes = contexto.pendientes;
    const jugadaClave = contexto.cartaJugada ? claveCarta(contexto.cartaJugada) : null;

    [0, 1].forEach((quien) => {
      const mapa = quien === 0 ? mesaJ0 : mesaJ1;
      const cartas = estado.mesa[quien] || [];
      const deseadas = cartas.map(claveCarta);
      const deseadasSet = new Set(deseadas);

      for (const [clave, visual] of [...mapa]) {
        if (!deseadasSet.has(clave) && !ocultas.has(`${quien}:${clave}`)) {
          mapa.delete(clave);
          quitarCarta(visual);
        }
      }

      deseadas.forEach((clave, baza) => {
        if (ocultas.has(`${quien}:${clave}`)) return;
        if (mapa.has(clave)) {
          const visual = mapa.get(clave);
          if (visual.grupo.parent === raiz) {
            moverCarta(visual, posicionMesaDe(quien, baza), { duracionMs: 280 });
          }
          return;
        }

        let visual = pendientes.get(clave);
        if (!visual) {
          visual = crearCarta(cartas[baza], { tipo: `mesa${quien}`, indice: baza });
          const origen = quien === 0 ? posicionManoJ0(baza, 3) : posicionManoJ1(baza, 3);
          visual.posBase.set(origen.x, origen.y, origen.z);
          visual.rotBase = { x: origen.rx, y: origen.ry, z: origen.rz };
          pendientes.set(clave, visual);
        }
        pendientes.delete(clave);
        mapa.set(clave, visual);
        visual.tipo = `mesa${quien}`;
        visual.grupo.userData.carta3d.tipo = visual.tipo;

        const destino = posicionMesaDe(quien, baza);
        const azotar = contexto.azotar && quien === 0 && jugadaClave === clave;
        const ms = escalarMs(azotar ? 120 : 340, ritmoActual);
        if (azotar) {
          // ETAPA 12D: emite para efectos3d (cámara tiembla + polvo + golpe en madera).
          emit('carta_azotada', { quien, carta: visual.carta || null, clave, baza, pos: [visual.posBase.x, visual.posBase.y, visual.posBase.z], fuerza: 1 });
        }
        const alTerminar = azotar
          ? () => {
              tweens.agregar({
                duracion: duracion(130),
                actualizar(p) {
                  const golpe = Math.sin(p * Math.PI) * 0.12;
                  visual.rotBase.x = -golpe;            // temblor momentáneo; reposo plano rx=0
                  visual.rotBase.z = Math.sin(p * Math.PI * 2) * 0.04;
                }
              });
            }
          : undefined;

        // ETAPA 12J: posición FIJA en grilla 3x2; sin superposición ni centro temporal.
        moverCarta(visual, destino, {
          duracionMs: ms,
          arco: 0,
          alTerminar
        });
      });
    });
  }

  // Marca la ganadora/perdedora de cada baza. Ganadora: resplandor dorado.
  // Perdedora: atenuada levemente. Parda: símbolo y sin atenuar.
  function marcarBazas(estado) {
    const bazas = estado.bazas || [];
    for (const mapa of [mesaJ0, mesaJ1]) {
      for (const visual of mapa.values()) { resetMarca(visual); }
    }
    bazas.forEach((res, idx) => {
      const j0 = encontrarMesa(mesaJ0, idx);
      const j1 = encontrarMesa(mesaJ1, idx);
      const parda = res === 'parda';
      const ganador = parda ? null : res;
      if (j0) setMarca(j0, { emisivo: parda ? 0xb8b8b8 : (ganador === 0 ? 0xffd56a : 0), atenuada: !parda && ganador !== 0, parda });
      if (j1) setMarca(j1, { emisivo: parda ? 0xb8b8b8 : (ganador === 1 ? 0xffd56a : 0), atenuada: !parda && ganador !== 1, parda });
    });
  }

  function encontrarMesa(mapa, idx) {
    for (const visual of mapa.values()) {
      if (visual.indice === idx) return visual;
    }
    return null;
  }

  function resetMarca(visual) { setMarca(visual, { emisivo: 0, atenuada: false, parda: false }); }
  function setMarca(visual, marca) {
    visual.emisivo = marca.emisivo || 0;
    visual.atenuada = Boolean(marca.atenuada);
    visual.parda = Boolean(marca.parda);
    visual.grupo.userData.parda = visual.parda;
    visual.grupo.userData.ganadorBaza = visual.emisivo === 0xffd56a;
  }

  // Al terminar la ronda se recogen las cartas con animación (no al cerrar cada baza).
  function recolectarMesa({ ms } = {}) {
    const duracionMs = ms ?? msRecoger(ritmoActual);
    const objetivos = [...mesaJ0.values(), ...mesaJ1.values()].filter((v) => !v.removida);
    for (const visual of objetivos) {
      const mapa = mesaJ0.has(visual.clave) ? mesaJ0 : mesaJ1;
      const desde = visual.grupo.position.clone();
      const quien = mapa === mesaJ0 ? 0 : 1;
      const destinoCentro = { x: 0.72, y: 0.83 + 0.2, z: -0.3 };
      mapa.delete(visual.clave);
      visual.removida = true;
      tweens.agregar({
        duracion: reducido ? 0 : duracionMs,
        easing: easingSalida,
        actualizar(p) {
          visual.grupo.position.set(
            desde.x + (destinoCentro.x - desde.x) * p,
            desde.y + (destinoCentro.y - desde.y) * p + Math.sin(p * Math.PI) * 0.18,
            desde.z + (destinoCentro.z - desde.z) * p
          );
          for (const m of visual.materiales) m.opacity = 1 - p;
        },
        alTerminar() {
          if (visual.grupo.parent === raiz) raiz.remove(visual.grupo);
          destruirCarta(visual);
        }
      });
      // silenciar no-unused
      void quien;
    }
    ocultas.clear();
  }

  function sincronizar(estado, contexto = {}) {
    const nuevaRonda = !anterior || estado.ronda !== anterior.ronda;
    const contextoCompleto = {
      ...contexto,
      pendientes: new Map(),
      animar: contexto.animar !== false
    };

    if (nuevaRonda) {
      limpiarTodo();
      crearManoJ0(estado.manos[0], { animar: contextoCompleto.animar });
      crearManoJ1(estado.manos[1].length, { animar: contextoCompleto.animar });
    } else {
      sincronizarManoJ0(estado, contextoCompleto);
      sincronizarManoJ1(estado, contextoCompleto);
      sincronizarMesa(estado, contextoCompleto);
      // Las cartas NO se recogen al cerrar cada baza; permanecen hasta el final
      // de la ronda. La ganadora de cada baza se marca con resplandor dorado y
      // la perdedora se atenúa; una parda se marca con símbolo.
      marcarBazas(estado);
    }

    anterior = {
      ronda: estado.ronda,
      manos: estado.manos.map((mano) => mano.map(claveCarta)),
      mesa: estado.mesa.map((mano) => mano.map(claveCarta)),
      bazas: estado.bazas.slice()
    };
  }

  function actualizar(dt) {
    tweens.update(dt);
    const factor = Math.min(1, Math.max(0, dt / 120));
    for (const mapa of [manoJ0, manoJ1, mesaJ0, mesaJ1]) {
      for (const visual of mapa.values()) {
        if (visual.removida) continue;
        visual.hover += (visual.hoverObjetivo - visual.hover) * Math.min(1, factor * 2.6);
        visual.seleccion += (visual.seleccionObjetivo - visual.seleccion) * Math.min(1, factor * 2.6);
        const elevacion = visual.hover * 0.055;
        visual.grupo.position.set(visual.posBase.x, visual.posBase.y + elevacion, visual.posBase.z);
        visual.grupo.rotation.set(visual.rotBase.x, visual.rotBase.y, visual.rotBase.z);
        const centroExtra = visual.centroRival ? 0.35 : 0;
        const escala = 1 + visual.hover * 0.045 + visual.seleccion * 0.025 + (visual.escalaExtra || 0) + centroExtra;
        visual.grupo.scale.setScalar(escala);
        aplicarMarca(visual);
      }
    }
    // Micro-respiración del paño reflejada apenas en las cartas de la mano.
    if (!reducido && manoJ0.size > 0) {
      hoverActual += dt * 0.001;
      const brillo = Math.sin(hoverActual) * 0.002;
      for (const visual of manoJ0.values()) {
        if (!visual.removida) visual.grupo.position.y += brillo;
      }
    }
  }

  function setCalidad(_nuevaCalidad) {
    // Las texturas ya generadas se mantienen; el pixel ratio y sombras los maneja escena.
  }

  function dispose() {
    limpiarTodo();
    for (const id of temporizadores) clearTimeout(id);
    temporizadores.clear();
    if (raiz.parent === escena) escena.remove(raiz);
    registro.disponer();
  }

  return {
    raiz,
    sincronizar,
    actualizar,
    establecerJugables,
    obtenerJugables,
    obtenerCartaDesdeObjeto,
    obtenerCartasMesa,
    obtenerIndiceDesdeObjeto,
    setHover,
    setSeleccion,
    setCalidad,
    setRitmo,
    recolectarMesa,
    dispose,
    get texturasCargadas() {
      return fabrica.tamano();
    }
  };
}
