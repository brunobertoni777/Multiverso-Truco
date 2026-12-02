// Cartas 3D: planos finos de doble cara, texturas derivadas del SVG existente
// (dibujarCarta / dibujarDorso), cache de las 40 caras y sistema de tweens propio.
// No contiene reglas ni decisiones: sólo representa el estado que le pasa el motor.

import { PALOS, VALORES } from '../engine/motor.js';
import { dibujarCarta, dibujarDorso } from '../cards/cartasSvg.js';
import { crearRegistroDisposables, obtenerAjustesCalidad } from './escena.js';

const ANCHO_CARTA = 0.24;
const ALTO_CARTA = 0.33;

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

function crearFabricaTexturas(THREE, registro) {
  const cache = new Map();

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
    textura.anisotropy = 4;
    textura.needsUpdate = true;
    registro.agregar(textura);
    cache.set(clave, textura);
    return textura;
  }

  async function precargar(anchoBase) {
    const ancho = Math.max(160, Math.round(anchoBase));
    const alto = Math.round(ancho * 1.4);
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

const POS_MANO_J0 = [
  { x: -0.33, y: 0.807, z: 0.38, rx: 0.5, ry: 0, rz: 0.07 },
  { x: 0, y: 0.81, z: 0.41, rx: 0.48, ry: 0, rz: 0 },
  { x: 0.33, y: 0.807, z: 0.38, rx: 0.5, ry: 0, rz: -0.07 }
];

const POS_MANO_J1 = [
  { x: -0.28, y: 0.81, z: -0.42, rx: Math.PI + 0.45, ry: 0, rz: -0.06 },
  { x: 0, y: 0.814, z: -0.45, rx: Math.PI + 0.44, ry: 0, rz: 0 },
  { x: 0.28, y: 0.81, z: -0.42, rx: Math.PI + 0.45, ry: 0, rz: 0.06 }
];

const POS_DECK = { x: 0.72, y: 0.83, z: -0.3, rx: 0.1, ry: 0.2, rz: 0.05 };

function posicionMesa(quien, baza) {
  return {
    x: quien === 0 ? 0.2 : -0.2,
    y: 0.804,
    z: -0.18 + baza * 0.12,
    rx: 0.18,
    ry: quien === 0 ? 0.03 : -0.03,
    rz: quien === 0 ? 0.03 : -0.03
  };
}

export async function crearVistaCartas({ THREE, escena, calidad = 'alta', reducido = false } = {}) {
  const ajustes = obtenerAjustesCalidad(calidad);
  const registro = crearRegistroDisposables();
  const tweens = crearSistemaTweens();
  const raiz = new THREE.Group();
  raiz.name = 'cartas3d';
  escena.add(raiz);

  const fabrica = crearFabricaTexturas(THREE, registro);
  const dimensiones = await fabrica.precargar(ajustes.anchoTextura);

  const geometriaCuerpo = new THREE.BoxGeometry(ANCHO_CARTA, 0.006, ALTO_CARTA);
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

  function duracion(ms) {
    return reducido ? 0 : ms;
  }

  function programar(fn, ms) {
    if (reducido) {
      fn();
      return null;
    }
    const id = setTimeout(() => {
      temporizadores.delete(id);
      fn();
    }, ms);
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
    planoFrente.position.y = 0.004;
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
    planoDorso.position.y = -0.004;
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
      removida: false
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
      x: base.x - (indice - centro) * 0.055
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
    ordenJ0 = cartas.map(claveCarta);
    cartas.forEach((carta, indice) => {
      const visual = crearCarta(carta, { tipo: 'mano0', indice });
      manoJ0.set(visual.clave, visual);
      const destino = posicionManoJ0(indice, cartas.length);
      moverCarta(visual, destino, {
        duracionMs: animar ? 420 : 0,
        retrasoMs: animar ? indice * 80 : 0,
        arco: animar ? 0.16 : 0
      });
    });
    aplicarJugables();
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
    const lista = [];
    ordenJ0.forEach((clave, indice) => {
      if (!indicesJugables.has(indice)) return;
      const visual = manoJ0.get(clave);
      if (visual && !visual.removida) lista.push({ indice, objeto: visual.grupo });
    });
    return lista;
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
    const deseadas = estado.manos[0].map(claveCarta);
    const pendientes = contexto.pendientes;
    const jugadaClave = contexto.cartaJugada ? claveCarta(contexto.cartaJugada) : null;

    for (const [clave, visual] of [...manoJ0]) {
      if (deseadas.includes(clave)) continue;
      manoJ0.delete(clave);
      if (jugadaClave && clave === jugadaClave && contexto.quienJugada === 0) {
        pendientes.set(clave, visual);
      } else {
        quitarCarta(visual, { fade: true, ms: 260 });
      }
    }

    deseadas.forEach((clave, indice) => {
      if (manoJ0.has(clave)) return;
      const carta = estado.manos[0][indice];
      const visual = crearCarta(carta, { tipo: 'mano0', indice });
      manoJ0.set(clave, visual);
      moverCarta(visual, posicionManoJ0(indice, deseadas.length), {
        duracionMs: 300,
        retrasoMs: indice * 40,
        arco: 0.1
      });
    });

    ordenJ0 = deseadas;
    reacomodarManoJ0();
    aplicarJugables();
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

        const azotar = contexto.azotar && quien === 0 && jugadaClave === clave;
        moverCarta(visual, posicionMesaDe(quien, baza), {
          duracionMs: azotar ? 120 : 340,
          arco: azotar ? 0.04 : 0.14,
          alTerminar: azotar
            ? () => {
                // Pequeño golpe visual; los efectos de viveza llegan en la etapa 12D.
                tweens.agregar({
                  duracion: duracion(130),
                  actualizar(p) {
                    const golpe = Math.sin(p * Math.PI) * 0.12;
                    visual.rotBase.x = 0.2 - golpe;
                    visual.rotBase.z = (quien === 0 ? 0.03 : -0.03) + Math.sin(p * Math.PI * 2) * 0.04;
                  }
                });
              }
            : undefined
        });
      });
    });
  }

  function levantarBaza(indice, estado) {
    const claves = [];
    for (const quien of [0, 1]) {
      const carta = estado.mesa[quien] && estado.mesa[quien][indice];
      if (carta) claves.push({ quien, clave: claveCarta(carta) });
    }
    programar(() => {
      for (const { quien, clave } of claves) {
        const mapa = quien === 0 ? mesaJ0 : mesaJ1;
        const visual = mapa.get(clave);
        if (!visual || visual.removida) continue;
        ocultas.add(`${quien}:${clave}`);
        mapa.delete(clave);
        quitarCarta(visual, { fade: true, ms: 560 });
      }
    }, 240);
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
      if (estado.bazas.length > anterior.bazas.length) {
        levantarBaza(estado.bazas.length - 1, estado);
      }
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
        const escala = 1 + visual.hover * 0.045 + visual.seleccion * 0.025;
        visual.grupo.scale.setScalar(escala);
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
    obtenerIndiceDesdeObjeto,
    setHover,
    setSeleccion,
    setCalidad,
    dispose,
    get texturasCargadas() {
      return fabrica.tamano();
    }
  };
}
