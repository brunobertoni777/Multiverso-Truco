// Personajes 3D low-poly construidos sólo con primitivas procedurales.
// No usa modelos externos, texturas de internet ni archivos binarios.
// La lógica es genérica: todo lo que diferencia a un personaje (colores,
// cuerpo, accesorios, animaciones y tell) vive en src/data/personajes3d.js.

import { obtenerPersonaje3D } from '../data/personajes3d.js';
import { dibujarRetratoSvg } from '../data/retratosSvg.js';
import { crearRegistroDisposables } from './escena.js';

export const ANIMACIONES = Object.freeze([
  'respirar',
  'mirarCarta',
  'tirarCarta',
  'cantar',
  'festejar',
  'abatirse',
  'asentir'
]);

// Eventos compartidos con los tells 2D de src/dialogs/dialogos.js.
export const ANIMACION_POR_EVENTO = Object.freeze({
  inicio: 'mirarCarta',
  reparto: 'mirarCarta',
  envido: 'cantar',
  truco: 'cantar',
  quiero: 'asentir',
  no_quiero: 'abatirse',
  carta: 'tirarCarta',
  ganar_ronda: 'festejar',
  perder_ronda: 'abatirse',
  ganar_partida: 'festejar',
  perder_partida: 'abatirse'
});

const DURACIONES = {
  respirar: 1200,
  mirarCarta: 1200,
  tirarCarta: 650,
  cantar: 1100,
  festejar: 1500,
  abatirse: 1600,
  asentir: 800
};

const COLOR_TILT = 0xd94f4f;

export function calcularTinteTilt(colorHex, intensidad = 0.55) {
  const base = Number(colorHex) || 0;
  const k = Math.max(0, Math.min(1, Number(intensidad) || 0));
  const r = (base >> 16) & 255;
  const g = (base >> 8) & 255;
  const b = base & 255;
  const objetivo = { r: 217, g: 79, b: 79 };
  const mezcla = {
    r: Math.round(r + (objetivo.r - r) * k),
    g: Math.round(g + (objetivo.g - g) * k),
    b: Math.round(b + (objetivo.b - b) * k)
  };
  return (mezcla.r << 16) | (mezcla.g << 8) | mezcla.b;
}

export function evaluarTellPersonaje(personaje, evento, mintiendo) {
  const tell = personaje && personaje.tell;
  if (!tell || !mintiendo) return null;
  const eventos = tell.eventos || (tell.evento ? [tell.evento] : []);
  return eventos.includes(evento) ? tell.id : null;
}

function resolverColor(paleta, color) {
  if (typeof color === 'number') return color;
  if (typeof color === 'string' && paleta && typeof paleta[color] === 'number') {
    return paleta[color];
  }
  return 0xcccccc;
}

function claveOpciones(opciones) {
  return Object.keys(opciones || {})
    .sort()
    .map((clave) => `${clave}:${opciones[clave]}`)
    .join('|');
}

function crearFabrica(THREE, registro, calidad) {
  const geometrias = new Map();
  const materiales = new Map();

  function geometria(forma, params = []) {
    const clave = `${forma}:${JSON.stringify(params)}`;
    if (geometrias.has(clave)) return geometrias.get(clave);

    let geo;
    switch (forma) {
      case 'esfera':
        geo = new THREE.SphereGeometry(params[0], params[1] ?? 10, params[2] ?? 8);
        break;
      case 'capsula':
        geo = new THREE.CapsuleGeometry(params[0], params[1], params[2] ?? 4, params[3] ?? 8);
        break;
      case 'caja':
        geo = new THREE.BoxGeometry(params[0], params[1], params[2]);
        break;
      case 'cilindro':
        geo = new THREE.CylinderGeometry(
          params[0], params[1], params[2], params[3] ?? 10, 1, Boolean(params[4]),
          params[5] ?? 0, params[6] ?? Math.PI * 2
        );
        break;
      case 'cono':
        geo = new THREE.ConeGeometry(
          params[0], params[1], params[2] ?? 10, 1, Boolean(params[3]),
          params[4] ?? 0, params[5] ?? Math.PI * 2
        );
        break;
      case 'toro':
        geo = new THREE.TorusGeometry(
          params[0], params[1], params[2] ?? 6, params[3] ?? 12, params[4] ?? Math.PI * 2
        );
        break;
      case 'plano':
        geo = new THREE.PlaneGeometry(params[0], params[1]);
        break;
      default:
        geo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
        break;
    }
    registro.agregar(geo);
    geometrias.set(clave, geo);
    return geo;
  }

  function material(color, opciones = {}) {
    const clave = `${color}:${claveOpciones(opciones)}`;
    if (materiales.has(clave)) return materiales.get(clave);

    const base = {
      color,
      roughness: 0.84,
      metalness: 0.03,
      flatShading: true
    };
    if (opciones.metal) {
      base.roughness = 0.34;
      base.metalness = 0.55;
    }
    if (opciones.emisivo) {
      base.emissive = color;
      base.emissiveIntensity = opciones.emisivoIntensidad ?? 1.5;
      base.roughness = 0.4;
      base.metalness = 0.02;
    }
    if (opciones.transparente) {
      base.transparent = true;
      base.opacity = opciones.opacidad ?? 0.55;
      base.depthWrite = false;
    }
    const mat = new THREE.MeshStandardMaterial(base);
    registro.agregar(mat);
    materiales.set(clave, mat);
    return mat;
  }

  function materialSilueta() {
    if (materiales.has('silueta')) return materiales.get('silueta');
    const mat = new THREE.MeshStandardMaterial({
      color: 0x18202a,
      roughness: 0.95,
      metalness: 0,
      flatShading: true,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      emissive: 0x0d1a24,
      emissiveIntensity: 0.55
    });
    registro.agregar(mat);
    materiales.set('silueta', mat);
    return mat;
  }

  return {
    geometria,
    material,
    materialSilueta,
    sombras: calidad !== 'baja'
  };
}

export function crearPersonaje3d({
  THREE,
  escena,
  personajeId,
  personaje: datosPersonaje,
  calidad = 'alta',
  reducido = false,
  posicion = { x: 0, y: 0, z: -1.62 }
} = {}) {
  if (!THREE) throw new Error('crearPersonaje3d necesita THREE');
  const datos = datosPersonaje || obtenerPersonaje3D(personajeId);
  if (!datos) throw new Error(`No existe el personaje 3D: ${personajeId}`);

  const registro = crearRegistroDisposables();
  const fabrica = crearFabrica(THREE, registro, calidad);
  const paleta = datos.paleta || {};
  const configCuerpo = {
    altura: 1,
    ancho: 1,
    cabeza: 1,
    nariz: 1,
    hombros: 1,
    panza: 0,
    flotante: false,
    silueta: false,
    pelo: true,
    piernas: true,
    ...(datos.cuerpo || {})
  };
  const configAnim = {
    respiracion: 1,
    mirada: 1,
    canto: 1,
    festejo: 1,
    abatimiento: 1,
    tell: 1,
    ...(datos.animaciones || {})
  };

  const grupo = new THREE.Group();
  grupo.name = `personaje3d:${datos.id}`;
  grupo.position.set(posicion.x || 0, posicion.y || 0, posicion.z || 0);
  grupo.scale.setScalar(datos.escala || 1);
  grupo.userData.personaje3d = datos.id;

  // Luz de relleno propia: el rival está detrás del foco de la mesa y, sin
  // esto, la ropa oscura se pierde contra el fondo del bodegón.
  if (!reducido && calidad !== 'baja') {
    const luzRelleno = new THREE.PointLight(0xffd9ae, 2.6, 3.4, 2);
    luzRelleno.position.set(0.6, 1.6, 0.9);
    grupo.add(luzRelleno);
  }

  const cuerpo = new THREE.Group();
  cuerpo.name = 'cuerpoPersonaje';
  cuerpo.position.set(0, 0.78, 0);
  grupo.add(cuerpo);

  // Retrato SVG ilustrado proyectado en plano 3D (standee)
  if (typeof document !== 'undefined' && THREE.PlaneGeometry && THREE.CanvasTexture) {
    cuerpo.children.forEach((ch) => { ch.visible = false; });
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 320;
    const ctx2d = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    const img = new Image();
    img.onload = () => {
      if (ctx2d) ctx2d.drawImage(img, 0, 0, 256, 320);
      tex.needsUpdate = true;
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(dibujarRetratoSvg(datos.id));
    const geoStandee = new THREE.PlaneGeometry(0.68, 0.85);
    const matStandee = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
    const meshStandee = new THREE.Mesh(geoStandee, matStandee);
    meshStandee.position.set(0, 0.44, 0.05);
    cuerpo.add(meshStandee);
  }

  const materialPiel = fabrica.material(resolverColor(paleta, 'piel'), { piel: true });
  const materialPelo = fabrica.material(resolverColor(paleta, 'pelo'));
  const materialRopa = fabrica.material(resolverColor(paleta, 'ropa'));
  const materialRopa2 = fabrica.material(resolverColor(paleta, 'ropa2'));
  const materialPantalon = fabrica.material(resolverColor(paleta, 'pantalon'));
  const materialZapatos = fabrica.material(resolverColor(paleta, 'zapatos'));
  const materialOjos = fabrica.material(resolverColor(paleta, 'ojos'));
  const materialBoca = fabrica.material(resolverColor(paleta, 'boca'));
  const materialClaro = fabrica.material(resolverColor(paleta, 'claro'));
  const materialOscuro = fabrica.material(resolverColor(paleta, 'oscuro'));
  const materialSilueta = fabrica.materialSilueta();

  function materialDe(color, opciones = {}) {
    if (opciones.silueta) return materialSilueta;
    if (color === 'piel' && !opciones.emisivo && !opciones.transparente && !opciones.metal) {
      return materialPiel;
    }
    return fabrica.material(resolverColor(paleta, color), opciones);
  }

  function crearMalla(forma, params, color, opciones = {}) {
    const mat = materialDe(color, opciones);
    const malla = new THREE.Mesh(fabrica.geometria(forma, params), mat);
    malla.castShadow = fabrica.sombras;
    malla.receiveShadow = false;
    return malla;
  }

  // --- Torso, cuello y piernas ---
  const altura = configCuerpo.altura;
  const ancho = configCuerpo.ancho;
  const torso = crearMalla(
    'cilindro',
    [0.2 * ancho, 0.25 * ancho, 0.5 * altura, 10],
    configCuerpo.silueta ? 'oscuro' : 'ropa',
    { silueta: configCuerpo.silueta }
  );
  torso.position.y = 0.25 * altura;
  cuerpo.add(torso);

  if (configCuerpo.panza > 0) {
    const panza = crearMalla(
      'esfera',
      [0.16 * ancho, 10, 8],
      configCuerpo.silueta ? 'oscuro' : 'ropa',
      { silueta: configCuerpo.silueta }
    );
    panza.position.set(0, 0.17, 0.04);
    panza.scale.set(1.25, 0.9, 0.9);
    cuerpo.add(panza);
  }

  const caderas = crearMalla(
    'cilindro',
    [0.22 * ancho, 0.22 * ancho, 0.12, 10],
    configCuerpo.silueta ? 'oscuro' : 'pantalon',
    { silueta: configCuerpo.silueta }
  );
  caderas.position.y = 0.02;
  cuerpo.add(caderas);

  const cuello = crearMalla(
    'cilindro',
    [0.055, 0.07, 0.09, 8],
    configCuerpo.silueta ? 'oscuro' : 'piel',
    { silueta: configCuerpo.silueta }
  );
  cuello.position.y = 0.53;
  cuerpo.add(cuello);

  if (configCuerpo.piernas) {
    for (const lado of [-1, 1]) {
      const pierna = crearMalla(
        'cilindro',
        [0.055, 0.06, 0.64, 8],
        configCuerpo.silueta ? 'oscuro' : 'pantalon',
        { silueta: configCuerpo.silueta }
      );
      pierna.position.set(lado * 0.1, 0.34, 0);
      grupo.add(pierna);

      const zapato = crearMalla(
        'caja',
        [0.12, 0.06, 0.2],
        configCuerpo.silueta ? 'oscuro' : 'zapatos',
        { silueta: configCuerpo.silueta }
      );
      zapato.position.set(lado * 0.1, 0.04, 0.06);
      grupo.add(zapato);
    }
  }

  // --- Cabeza ---
  const cabezaPivot = new THREE.Group();
  cabezaPivot.position.set(0, 0.58, 0);
  cuerpo.add(cabezaPivot);

  const cabeza = crearMalla(
    'esfera',
    [0.17 * configCuerpo.cabeza, 12, 10],
    configCuerpo.silueta ? 'oscuro' : 'piel',
    { silueta: configCuerpo.silueta }
  );
  cabeza.position.set(0, 0.16, 0);
  cabeza.scale.set(1, 1.06, 0.96);
  cabezaPivot.add(cabeza);

  if (!configCuerpo.silueta) {
    for (const lado of [-1, 1]) {
      const oreja = crearMalla('esfera', [0.045, 8, 6], 'piel');
      oreja.position.set(lado * 0.16, 0.16, 0);
      oreja.scale.set(0.55, 1, 0.75);
      cabezaPivot.add(oreja);
    }

    if (configCuerpo.pelo) {
      const pelo = crearMalla('esfera', [0.176 * configCuerpo.cabeza, 10, 8], 'pelo');
      pelo.position.set(0, 0.275, -0.005);
      pelo.scale.set(1.02, 0.55, 1.02);
      cabezaPivot.add(pelo);
    }
  }

  function crearOjo(x) {
    const ojo = new THREE.Group();
    ojo.position.set(x, 0.185, 0.145);
    cabezaPivot.add(ojo);

    const blanco = crearMalla('esfera', [0.038, 8, 6], 'claro');
    blanco.scale.set(1, 0.9, 0.55);
    ojo.add(blanco);

    const pupila = crearMalla('esfera', [0.017, 8, 6], 'ojos');
    pupila.position.set(0, 0, 0.026);
    ojo.add(pupila);

    const brillo = crearMalla('esfera', [0.006, 6, 4], 'claro');
    brillo.position.set(-0.006, 0.006, 0.04);
    ojo.add(brillo);

    return { grupo: ojo, blanco, pupila, brillo };
  }

  const ojoIzq = crearOjo(-0.065);
  const ojoDer = crearOjo(0.065);

  if (!configCuerpo.silueta) {
    const cejaIzq = crearMalla('caja', [0.06, 0.014, 0.02], 'pelo');
    cejaIzq.position.set(-0.065, 0.245, 0.155);
    cejaIzq.rotation.z = 0.08;
    cabezaPivot.add(cejaIzq);
    const cejaDer = crearMalla('caja', [0.06, 0.014, 0.02], 'pelo');
    cejaDer.position.set(0.065, 0.245, 0.155);
    cejaDer.rotation.z = -0.08;
    cabezaPivot.add(cejaDer);

    const nariz = crearMalla('esfera', [0.035 * configCuerpo.nariz, 8, 6], 'piel');
    nariz.position.set(0, 0.13, 0.18);
    nariz.scale.set(0.85, 0.8, 1.15);
    cabezaPivot.add(nariz);
  }

  const boca = crearMalla('caja', [0.07, 0.018, 0.02], configCuerpo.silueta ? 'oscuro' : 'boca', {
    silueta: configCuerpo.silueta
  });
  boca.position.set(0, 0.065, 0.165);
  cabezaPivot.add(boca);

  // Ancla del globo HTML: por encima de la cabeza y de los sombreros.
  const anclaCabeza = new THREE.Group();
  anclaCabeza.position.set(0, configCuerpo.ancla ?? 0.56, 0);
  cabezaPivot.add(anclaCabeza);

  // --- Brazos animables ---
  function crearBrazo(lado) {
    const signo = lado === 'izq' ? -1 : 1;
    const pivot = new THREE.Group();
    pivot.position.set(signo * 0.25 * ancho * configCuerpo.hombros, 0.45, 0);
    pivot.rotation.z = signo * 0.12;
    cuerpo.add(pivot);

    const manga = crearMalla(
      'capsula',
      [0.045, 0.2, 4, 8],
      configCuerpo.silueta ? 'oscuro' : 'ropa',
      { silueta: configCuerpo.silueta }
    );
    manga.position.y = -0.14;
    pivot.add(manga);

    const mano = new THREE.Group();
    mano.position.y = -0.28;
    pivot.add(mano);

    const palma = crearMalla(
      'esfera',
      [0.052, 8, 6],
      configCuerpo.silueta ? 'oscuro' : 'piel',
      { silueta: configCuerpo.silueta }
    );
    mano.add(palma);

    return { pivot, mano, manga, palma, signo };
  }

  const brazoIzq = crearBrazo('izq');
  const brazoDer = crearBrazo('der');

  const padres = {
    raiz: grupo,
    cuerpo,
    torso: cuerpo,
    cabeza: cabezaPivot,
    brazoIzq: brazoIzq.pivot,
    brazoDer: brazoDer.pivot,
    manoIzq: brazoIzq.mano,
    manoDer: brazoDer.mano
  };

  const objetosAnimables = [];
  const partesAnimables = [];
  const partesPorId = new Map();
  const materialesLuz = [];
  const luces = [];

  function crearParte(pieza, accesorioId) {
    const opciones = {
      metal: Boolean(pieza.metal),
      emisivo: Boolean(pieza.emisivo),
      emisivoIntensidad: pieza.emisivoIntensidad,
      transparente: Boolean(pieza.transparente),
      opacidad: pieza.opacidad
    };
    const malla = crearMalla(pieza.forma, pieza.params, pieza.color, opciones);
    malla.name = pieza.id || `${accesorioId}:${pieza.forma}`;
    malla.position.set(...pieza.pos);
    malla.rotation.set(...pieza.rot);
    malla.scale.set(...pieza.escala);
    malla.userData.parte = pieza.id || accesorioId;

    const base = {
      objeto: malla,
      pos: malla.position.clone(),
      rot: { x: malla.rotation.x, y: malla.rotation.y, z: malla.rotation.z },
      escala: malla.scale.clone()
    };
    partesAnimables.push(base);
    if (pieza.id) partesPorId.set(pieza.id, base);

    if (pieza.emisivo && malla.material) {
      materialesLuz.push({
        material: malla.material,
        intensidad: malla.material.emissiveIntensity ?? 1.5
      });
    }

    if (pieza.luz) {
      const luz = new THREE.PointLight(
        pieza.luz.color ?? 0x9fffe0,
        pieza.luz.intensidad ?? 1.5,
        pieza.luz.distancia ?? 3,
        pieza.luz.decay ?? 2
      );
      luz.position.set(0, 0, 0);
      malla.add(luz);
      luces.push({ luz, intensidad: luz.intensity });
    }

    return malla;
  }

  for (const acc of datos.accesorios || []) {
    const padre = padres[acc.padre] || cabezaPivot;
    const grupoAccesorio = new THREE.Group();
    grupoAccesorio.name = acc.id;
    grupoAccesorio.userData.accesorio = acc.id;
    padre.add(grupoAccesorio);

    const baseGrupo = {
      objeto: grupoAccesorio,
      pos: grupoAccesorio.position.clone(),
      rot: { x: 0, y: 0, z: 0 },
      escala: grupoAccesorio.scale.clone()
    };
    objetosAnimables.push(baseGrupo);
    partesPorId.set(acc.id, baseGrupo);

    for (const pieza of acc.partes || []) {
      grupoAccesorio.add(crearParte(pieza, acc.id));
    }
  }

  // --- Estado de animación ---
  const clips = [];
  let tiempo = 0;
  let tilteado = false;
  let dispuesto = false;
  let ultimaAnimacion = null;
  let ultimoTell = null;
  const basePiel = resolverColor(paleta, 'piel');

  function disparar(tipo, opciones = {}) {
    if (!tipo) return null;
    const tell = datos.tell && tipo === datos.tell.id ? datos.tell : null;
    const duracionMs = opciones.duracion ?? (tell ? tell.duracion : DURACIONES[tipo]) ?? 800;
    const clip = {
      tipo,
      tiempo: 0,
      duracion: Math.max(0.06, duracionMs / 1000),
      intensidad: opciones.intensidad ?? (tell ? tell.intensidad : 1) ?? 1,
      tell
    };
    clips.push(clip);
    if (clips.length > 6) clips.shift();
    ultimaAnimacion = tipo;
    if (tell) ultimoTell = tipo;
    return clip;
  }

  function dispararTell(tellId) {
    const tell = datos.tell;
    if (!tell) return null;
    if (tellId && tellId !== tell.id) return null;
    disparar(tell.id, { duracion: tell.duracion, intensidad: tell.intensidad, tell });
    return tell.id;
  }

  function alEvento(evento, opciones = {}) {
    const animacion = ANIMACION_POR_EVENTO[evento] || null;
    if (animacion) disparar(animacion, { intensidad: opciones.intensidad });
    const tell = evaluarTellPersonaje(datos, evento, Boolean(opciones.mintiendo));
    if (tell) disparar(tell, { tell: datos.tell });
    return { animacion, tell };
  }

  function setTilteado(activo) {
    tilteado = Boolean(activo);
    return tilteado;
  }

  function resetPose() {
    cuerpo.position.set(0, 0.78, 0);
    cuerpo.rotation.set(0, 0, 0);
    cuerpo.scale.set(1, 1, 1);
    cabezaPivot.position.set(0, 0.58, 0);
    cabezaPivot.rotation.set(0, 0, 0);
    brazoIzq.pivot.rotation.set(0, 0, -0.12);
    brazoDer.pivot.rotation.set(0, 0, 0.12);
    ojoIzq.grupo.scale.set(1, 1, 1);
    ojoDer.grupo.scale.set(1, 1, 1);
    ojoIzq.pupila.position.set(0, 0, 0.026);
    ojoDer.pupila.position.set(0, 0, 0.026);
    ojoIzq.pupila.scale.set(1, 1, 1);
    ojoDer.pupila.scale.set(1, 1, 1);
    boca.scale.set(1, 1, 1);
    materialPiel.color.setHex(basePiel);

    for (const parte of partesAnimables) {
      parte.objeto.position.copy(parte.pos);
      parte.objeto.rotation.set(parte.rot.x, parte.rot.y, parte.rot.z);
      parte.objeto.scale.copy(parte.escala);
    }
    for (const objeto of objetosAnimables) {
      objeto.objeto.position.copy(objeto.pos);
      objeto.objeto.rotation.set(objeto.rot.x, objeto.rot.y, objeto.rot.z);
      objeto.objeto.scale.copy(objeto.escala);
    }
    for (const item of materialesLuz) {
      item.material.emissiveIntensity = item.intensidad;
    }
    for (const item of luces) {
      item.luz.intensity = item.intensidad;
    }
  }

  function buscarParte(id) {
    return partesPorId.get(id) || null;
  }

  function aplicarClip(clip) {
    const p = Math.min(1, Math.max(0, clip.tiempo / clip.duracion));
    const envolvente = Math.sin(Math.PI * p);
    const intensidad = clip.intensidad || 1;

    switch (clip.tipo) {
      case 'respirar':
        break;
      case 'mirarCarta': {
        const w = envolvente * intensidad;
        cabezaPivot.rotation.x += 0.3 * w * configAnim.mirada;
        cabezaPivot.rotation.y -= 0.08 * w;
        break;
      }
      case 'tirarCarta': {
        const w = envolvente * intensidad;
        brazoDer.pivot.rotation.x += -1.75 * w;
        brazoDer.pivot.rotation.z += 0.28 * w;
        cuerpo.rotation.x += 0.08 * w;
        cabezaPivot.rotation.x += 0.12 * w;
        break;
      }
      case 'cantar': {
        const w = envolvente * intensidad * configAnim.canto;
        cuerpo.position.y += 0.035 * Math.sin(Math.PI * p) * intensidad;
        cabezaPivot.rotation.x += -0.18 * w;
        boca.scale.y += 0.9 * w;
        brazoDer.pivot.rotation.x += -0.85 * w;
        brazoDer.pivot.rotation.z += 0.35 * w;
        brazoIzq.pivot.rotation.z += -0.25 * w;
        break;
      }
      case 'festejar': {
        const w = envolvente * intensidad * configAnim.festejo;
        cuerpo.position.y += Math.abs(Math.sin(p * Math.PI * 2)) * 0.09 * intensidad;
        brazoIzq.pivot.rotation.z += -2.35 * w;
        brazoDer.pivot.rotation.z += 2.35 * w;
        brazoIzq.pivot.rotation.x += -0.2 * w;
        brazoDer.pivot.rotation.x += -0.2 * w;
        cabezaPivot.rotation.x += -0.16 * w;
        boca.scale.y += 0.8 * w;
        break;
      }
      case 'abatirse': {
        const w = envolvente * intensidad * configAnim.abatimiento;
        cuerpo.rotation.x += 0.3 * w;
        cuerpo.position.y -= 0.055 * w;
        cabezaPivot.rotation.x += 0.34 * w;
        brazoIzq.pivot.rotation.x += 0.22 * w;
        brazoDer.pivot.rotation.x += 0.22 * w;
        break;
      }
      case 'asentir': {
        const w = Math.sin(p * Math.PI * 2) * intensidad;
        cabezaPivot.rotation.x += 0.2 * w;
        cuerpo.position.y += 0.012 * Math.abs(w);
        break;
      }
      default:
        aplicarTell(clip, p, envolvente, intensidad);
        break;
    }
  }

  function aplicarTell(clip, p, envolvente, intensidad) {
    const tell = clip.tell || (datos.tell && clip.tipo === datos.tell.id ? datos.tell : null);
    if (!tell) {
      cabezaPivot.rotation.x += 0.12 * envolvente * intensidad;
      return;
    }

    switch (tell.tipo) {
      case 'parpadeo': {
        const cierre = Math.abs(Math.sin(p * Math.PI * 8));
        const escala = Math.max(0.08, 1 - cierre * 0.92);
        ojoIzq.grupo.scale.y *= escala;
        ojoDer.grupo.scale.y *= escala;
        cabezaPivot.rotation.z += Math.sin(p * Math.PI * 4) * 0.025 * intensidad;
        break;
      }
      case 'objeto': {
        const w = envolvente * intensidad;
        const brazo = tell.mano === 'izquierda' ? brazoIzq : brazoDer;
        brazo.pivot.rotation.x += -1.05 * w;
        brazo.pivot.rotation.z += brazo.signo * -0.22 * w;
        cabezaPivot.rotation.x += 0.16 * w;
        cabezaPivot.rotation.y += brazo.signo * 0.08 * w;
        const objeto = buscarParte(tell.objeto);
        if (objeto) {
          objeto.objeto.rotation.z += Math.sin(p * Math.PI * 4) * 0.16 * w;
          objeto.objeto.position.y += Math.sin(p * Math.PI * 3) * 0.012 * w;
        }
        break;
      }
      case 'cabeza': {
        const w = envolvente * intensidad;
        const giro = tell.giro || [0, 0.35, 0];
        cabezaPivot.rotation.x += giro[0] * w;
        cabezaPivot.rotation.y += giro[1] * w;
        cabezaPivot.rotation.z += giro[2] * w;
        if (tell.escalaOjos) {
          const escala = 1 + (tell.escalaOjos - 1) * w;
          ojoIzq.pupila.scale.setScalar(escala);
          ojoDer.pupila.scale.setScalar(escala);
        }
        if (Math.abs(giro[1]) > 0.25) {
          ojoIzq.pupila.position.x = 0.008 * w;
          ojoDer.pupila.position.x = 0.008 * w;
        }
        break;
      }
      case 'baile': {
        const w = envolvente * intensidad;
        cuerpo.rotation.z += Math.sin(p * Math.PI * 4) * 0.09 * w;
        cuerpo.position.x += Math.sin(p * Math.PI * 4) * 0.025 * w;
        brazoIzq.pivot.rotation.z += -0.5 * w;
        brazoDer.pivot.rotation.z += 0.5 * w;
        cabezaPivot.rotation.z += Math.sin(p * Math.PI * 4) * 0.05 * w;
        break;
      }
      case 'luz': {
        const parpadeo = 0.25 + Math.abs(Math.sin(p * Math.PI * 7)) * 1.75;
        for (const item of materialesLuz) {
          item.material.emissiveIntensity = item.intensidad * parpadeo;
        }
        for (const item of luces) {
          item.luz.intensity = item.intensidad * parpadeo;
        }
        cuerpo.rotation.z += Math.sin(p * Math.PI * 5) * 0.04 * envolvente * intensidad;
        break;
      }
      case 'orejas': {
        const w = envolvente * intensidad;
        const izq = buscarParte('oreja_izq');
        const der = buscarParte('oreja_der');
        if (izq) izq.objeto.rotation.z += Math.sin(p * Math.PI * 7) * 0.4 * w;
        if (der) der.objeto.rotation.z -= Math.sin(p * Math.PI * 7) * 0.4 * w;
        cabezaPivot.rotation.x += -0.1 * w;
        break;
      }
      default:
        cabezaPivot.rotation.x += 0.12 * envolvente * intensidad;
        break;
    }
  }

  function actualizar(dt) {
    if (dispuesto) return;
    const delta = Math.min(0.1, Math.max(0, Number(dt) || 0));
    tiempo += delta;

    for (let i = clips.length - 1; i >= 0; i--) {
      const clip = clips[i];
      clip.tiempo += delta;
      if (clip.tiempo >= clip.duracion) clips.splice(i, 1);
    }

    resetPose();

    const factorResp = reducido ? 0 : configAnim.respiracion;
    const respiracion = Math.sin(tiempo * 2.15) * 0.012 * factorResp;
    cuerpo.scale.y = 1 + respiracion;
    cuerpo.position.y += respiracion * 0.5;

    if (!reducido) {
      cabezaPivot.rotation.y += Math.sin(tiempo * 0.8) * 0.055 * configAnim.mirada;
      cabezaPivot.rotation.x += Math.sin(tiempo * 1.05) * 0.022 * configAnim.mirada;
    }

    if (configCuerpo.flotante) {
      cuerpo.position.y += 0.06 + Math.sin(tiempo * 1.3) * 0.04;
    }

    if (tilteado) {
      materialPiel.color.setHex(calcularTinteTilt(basePiel, 0.55));
      cuerpo.position.x += Math.sin(tiempo * 24) * 0.008;
      cuerpo.position.y -= 0.025;
      cuerpo.rotation.x += 0.12;
      cabezaPivot.rotation.x += 0.16;
      cabezaPivot.rotation.z += 0.035;
      brazoIzq.pivot.rotation.z += -0.09;
      brazoDer.pivot.rotation.z += 0.09;
    }

    for (const clip of clips) aplicarClip(clip);
  }

  const vectorAncla = new THREE.Vector3();

  function obtenerAnclaCabeza() {
    anclaCabeza.getWorldPosition(vectorAncla);
    return vectorAncla;
  }

  function proyectarCabeza(camara, ancho, alto) {
    if (!camara) return { x: 0, y: 0, visible: false };
    const v = obtenerAnclaCabeza().project(camara);
    return {
      x: (v.x * 0.5 + 0.5) * (ancho || 1),
      y: (-v.y * 0.5 + 0.5) * (alto || 1),
      visible: v.z > -1 && v.z < 1
    };
  }

  function setCalidad(nuevaCalidad) {
    const sombras = nuevaCalidad !== 'baja';
    grupo.traverse((objeto) => {
      if (objeto.isMesh) objeto.castShadow = sombras;
    });
  }

  function dispose() {
    if (dispuesto) return;
    dispuesto = true;
    clips.length = 0;
    if (grupo.parent) grupo.parent.remove(grupo);
    grupo.traverse((objeto) => {
      if (objeto.geometry) registro.agregar(objeto.geometry);
      if (objeto.material) {
        const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
        for (const material of materiales) {
          if (!material) continue;
          if (material.map) registro.agregar(material.map);
          if (material.emissiveMap) registro.agregar(material.emissiveMap);
          registro.agregar(material);
        }
      }
    });
    registro.disponer();
  }

  if (escena) escena.add(grupo);

  return {
    grupo,
    personaje: datos,
    alEvento,
    disparar,
    dispararTell,
    setTilteado,
    actualizar,
    obtenerAnclaCabeza,
    proyectarCabeza,
    setCalidad,
    dispose,
    get estado() {
      return {
        id: datos.id,
        tilteado,
        colorPiel: materialPiel.color.getHex(),
        postura: {
          cuerpo: cuerpo.rotation.x,
          cabeza: cabezaPivot.rotation.x
        },
        desplazamiento: {
          x: cuerpo.position.x,
          y: cuerpo.position.y
        },
        animacion: ultimaAnimacion,
        tell: ultimoTell,
        clips: clips.map((clip) => clip.tipo),
        partes: partesAnimables.length,
        recursos: registro.tamano,
        dispuesto
      };
    }
  };
}

export function crearVistaPersonajes(opciones = {}) {
  return crearPersonaje3d(opciones);
}
