// Escena base "Bodegón" para la vista 3D.
// Three.js se carga de forma diferida mediante el importmap del index.html.
// No importa nada de src/engine, src/ai ni de los módulos de economía/efectos.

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

function crearMaterialLienzo(THREE, registro, color, emisivo = 0x000000) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    metalness: 0.04,
    emissive: emisivo,
    emissiveIntensity: emisivo ? 0.55 : 0
  });
  registro.agregar(material);
  return material;
}

function crearCuadro(THREE, registro, { x, y, z, ancho, alto, color }) {
  const grupo = new THREE.Group();
  const marcoGeo = new THREE.BoxGeometry(ancho + 0.08, alto + 0.08, 0.045);
  const marcoMat = crearMaterialLienzo(THREE, registro, 0x8a6508);
  const marco = new THREE.Mesh(marcoGeo, marcoMat);
  registro.agregar(marcoGeo);
  grupo.add(marco);

  const lienzoGeo = new THREE.PlaneGeometry(ancho, alto);
  const lienzoMat = crearMaterialLienzo(THREE, registro, color);
  const lienzo = new THREE.Mesh(lienzoGeo, lienzoMat);
  lienzo.position.z = 0.026;
  registro.agregar(lienzoGeo);
  grupo.add(lienzo);

  grupo.position.set(x, y, z);
  return grupo;
}

function crearBotella(THREE, registro, { x, z, color, alto = 0.34 }) {
  const grupo = new THREE.Group();
  const cuerpoGeo = new THREE.CylinderGeometry(0.045, 0.055, alto, 10);
  const cuerpoMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.28,
    metalness: 0.1,
    emissive: color,
    emissiveIntensity: 0.12,
    transparent: true,
    opacity: 0.92
  });
  const cuerpo = new THREE.Mesh(cuerpoGeo, cuerpoMat);
  cuerpo.position.y = alto / 2;
  registro.agregar(cuerpoGeo);
  registro.agregar(cuerpoMat);
  grupo.add(cuerpo);

  const cuelloGeo = new THREE.CylinderGeometry(0.018, 0.026, 0.11, 8);
  const cuelloMat = new THREE.MeshStandardMaterial({ color: 0x1d120b, roughness: 0.5 });
  const cuello = new THREE.Mesh(cuelloGeo, cuelloMat);
  cuello.position.y = alto + 0.045;
  registro.agregar(cuelloGeo);
  registro.agregar(cuelloMat);
  grupo.add(cuello);

  grupo.position.set(x, 1.08, z);
  return grupo;
}

export async function crearEscena({ canvas, calidad = 'alta', reducido = false } = {}) {
  const THREE = await cargarThree();
  const ajustes = obtenerAjustesCalidad(calidad);
  const registro = crearRegistroDisposables();

  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0x150d08);
  if (ajustes.niebla) escena.fog = new THREE.Fog(0x150d08, 3.6, 8.5);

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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ajustes.maxPixelRatio));

  const camara = new THREE.PerspectiveCamera(60, 1, 0.05, 40);

  // --- Luces: dos luces en total, solo el spot proyecta sombras. ---
  const ambiental = new THREE.HemisphereLight(0xffe0b6, 0x2a160c, 1.12);
  escena.add(ambiental);

  const calida = new THREE.SpotLight(0xffb066, 24, 10, 0.72, 0.6, 1.5);
  calida.position.set(-0.85, 2.2, -0.6);
  calida.target.position.set(0, 0.72, 0);
  calida.castShadow = ajustes.sombras;
  calida.shadow.mapSize.set(ajustes.mapaSombras, ajustes.mapaSombras);
  calida.shadow.bias = -0.0008;
  calida.shadow.camera.near = 0.9;
  calida.shadow.camera.far = 6;
  escena.add(calida);
  escena.add(calida.target);

  // --- Texturas procedurales ---
  const texturaMesa = crearTexturaMadera(THREE, registro, { base: '#4a2c17', veta: '#2b1a10', semilla: 7 });
  texturaMesa.repeat.set(1.6, 1.1);
  const texturaPiso = crearTexturaMadera(THREE, registro, { base: '#2b1a10', veta: '#150c07', semilla: 17 });
  texturaPiso.repeat.set(7, 7);
  const texturaPano = crearTexturaPano(THREE, registro);

  // --- Piso, paredes y barra ---
  const pisoGeo = new THREE.PlaneGeometry(18, 18);
  const pisoMat = new THREE.MeshStandardMaterial({ map: texturaPiso, roughness: 0.92, metalness: 0.02 });
  const piso = new THREE.Mesh(pisoGeo, pisoMat);
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = ajustes.sombras;
  escena.add(piso);
  registro.agregar(pisoGeo);
  registro.agregar(pisoMat);

  const paredGeo = new THREE.BoxGeometry(9, 3.4, 0.14);
  const paredMat = new THREE.MeshStandardMaterial({ color: 0x2a1b12, roughness: 0.96 });
  const pared = new THREE.Mesh(paredGeo, paredMat);
  pared.position.set(0, 1.7, -2.9);
  pared.receiveShadow = ajustes.sombras;
  escena.add(pared);
  registro.agregar(paredGeo);
  registro.agregar(paredMat);

  const paredLatGeo = new THREE.BoxGeometry(0.14, 3.4, 7);
  const paredLatMat = new THREE.MeshStandardMaterial({ color: 0x24160e, roughness: 0.97 });
  const paredLat = new THREE.Mesh(paredLatGeo, paredLatMat);
  paredLat.position.set(-3.1, 1.7, -0.5);
  escena.add(paredLat);
  registro.agregar(paredLatGeo);
  registro.agregar(paredLatMat);

  // Barra al fondo, a la izquierda.
  const barraGrupo = new THREE.Group();
  const barraFrenteGeo = new THREE.BoxGeometry(2.3, 1.02, 0.56);
  const barraFrenteMat = new THREE.MeshStandardMaterial({ map: texturaMesa, color: 0x8d5a32, roughness: 0.82 });
  const barraFrente = new THREE.Mesh(barraFrenteGeo, barraFrenteMat);
  barraFrente.position.set(0, 0.51, 0);
  barraFrente.castShadow = ajustes.sombras;
  barraFrente.receiveShadow = ajustes.sombras;
  barraGrupo.add(barraFrente);
  registro.agregar(barraFrenteGeo);
  registro.agregar(barraFrenteMat);

  const barraTapaGeo = new THREE.BoxGeometry(2.55, 0.08, 0.72);
  const barraTapaMat = new THREE.MeshStandardMaterial({ color: 0x5a361d, roughness: 0.6, metalness: 0.05 });
  const barraTapa = new THREE.Mesh(barraTapaGeo, barraTapaMat);
  barraTapa.position.set(0, 1.06, 0);
  barraTapa.castShadow = ajustes.sombras;
  barraGrupo.add(barraTapa);
  registro.agregar(barraTapaGeo);
  registro.agregar(barraTapaMat);

  for (let i = 0; i < 5; i++) {
    barraGrupo.add(crearBotella(THREE, registro, {
      x: -0.72 + i * 0.36,
      z: -0.05 + (i % 2) * 0.12,
      color: [0x2f5233, 0x7a1f2b, 0x8a6508, 0x1e3a5f, 0x3f2a18][i],
      alto: 0.26 + (i % 3) * 0.05
    }));
  }
  barraGrupo.position.set(-1.55, 0, -2.1);
  escena.add(barraGrupo);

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
  const panoMat = new THREE.MeshStandardMaterial({ map: texturaPano, roughness: 0.95, metalness: 0 });
  const pano = new THREE.Mesh(panoGeo, panoMat);
  pano.position.y = 0.772;
  pano.receiveShadow = ajustes.sombras;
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

  // --- Cuadros en la pared ---
  escena.add(crearCuadro(THREE, registro, { x: -1.15, y: 1.78, z: -2.81, ancho: 0.52, alto: 0.38, color: 0x1e3a5f }));
  escena.add(crearCuadro(THREE, registro, { x: -0.42, y: 1.74, z: -2.81, ancho: 0.38, alto: 0.5, color: 0x7a1f2b }));
  escena.add(crearCuadro(THREE, registro, { x: 0.5, y: 1.8, z: -2.81, ancho: 0.62, alto: 0.34, color: 0x2f5233 }));

  // --- Lámpara colgante ---
  const lampara = new THREE.Group();
  const cableGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6);
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: 0.8 });
  const cable = new THREE.Mesh(cableGeo, cableMat);
  cable.position.y = 2.56;
  lampara.add(cable);
  registro.agregar(cableGeo);
  registro.agregar(cableMat);

  const pantallaGeo = new THREE.ConeGeometry(0.26, 0.24, 28, 1, true);
  const pantallaMat = new THREE.MeshStandardMaterial({
    color: 0x3a2a16,
    roughness: 0.55,
    metalness: 0.25,
    side: THREE.DoubleSide,
    emissive: 0xff8a3c,
    emissiveIntensity: 0.32
  });
  const pantalla = new THREE.Mesh(pantallaGeo, pantallaMat);
  pantalla.position.y = 1.88;
  lampara.add(pantalla);
  registro.agregar(pantallaGeo);
  registro.agregar(pantallaMat);

  const bombillaGeo = new THREE.SphereGeometry(0.062, 16, 12);
  const bombillaMat = new THREE.MeshStandardMaterial({
    color: 0xffe6b8,
    emissive: 0xffc36b,
    emissiveIntensity: 3.2,
    roughness: 0.35
  });
  const bombilla = new THREE.Mesh(bombillaGeo, bombillaMat);
  bombilla.position.y = 1.8;
  lampara.add(bombilla);
  registro.agregar(bombillaGeo);
  registro.agregar(bombillaMat);
  lampara.position.set(-1.18, 0, -1.35);
  escena.add(lampara);

  // --- Silueta del rival (ancla de los globos de diálogo) ---
  const rivalGrupo = new THREE.Group();
  const torsoGeo = new THREE.CylinderGeometry(0.2, 0.32, 0.62, 12);
  const rivalMat = new THREE.MeshStandardMaterial({ color: 0x24160e, roughness: 0.9 });
  const torso = new THREE.Mesh(torsoGeo, rivalMat);
  torso.position.y = 1.08;
  torso.castShadow = ajustes.sombras;
  rivalGrupo.add(torso);
  registro.agregar(torsoGeo);
  registro.agregar(rivalMat);

  const cabezaGeo = new THREE.SphereGeometry(0.145, 18, 14);
  const cabezaMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.88 });
  const cabeza = new THREE.Mesh(cabezaGeo, cabezaMat);
  cabeza.position.y = 1.52;
  cabeza.castShadow = ajustes.sombras;
  rivalGrupo.add(cabeza);
  registro.agregar(cabezaGeo);
  registro.agregar(cabezaMat);

  const sombreroGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.07, 16);
  const alaGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.022, 18);
  const sombreroMat = new THREE.MeshStandardMaterial({ color: 0x1a0f08, roughness: 0.72 });
  const sombrero = new THREE.Mesh(sombreroGeo, sombreroMat);
  sombrero.position.y = 1.68;
  const ala = new THREE.Mesh(alaGeo, sombreroMat);
  ala.position.y = 1.64;
  rivalGrupo.add(sombrero);
  rivalGrupo.add(ala);
  registro.agregar(sombreroGeo);
  registro.agregar(alaGeo);
  registro.agregar(sombreroMat);

  rivalGrupo.position.set(0, 0, -1.62);
  escena.add(rivalGrupo);

  // Posición del ancla del globo: sobre la cabeza del rival.
  const posicionRival = new THREE.Vector3(0, 1.92, -1.62);

  // --- Cámara / responsive ---
  let vertical = false;
  let baseY = 1.17;
  let tiempo = 0;

  function redimensionar(ancho, alto) {
    const w = Math.max(1, ancho || canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, alto || canvas.clientHeight || window.innerHeight);
    vertical = h > w;
    camara.aspect = w / h;
    camara.fov = vertical ? 72 : 60;

    if (vertical) {
      baseY = 1.26;
      camara.position.set(0, baseY, 1.9);
      camara.lookAt(0, 0.8, 0);
    } else {
      baseY = 1.2;
      camara.position.set(0, baseY, 1.45);
      camara.lookAt(0, 0.82, -0.25);
    }
    camara.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  redimensionar(canvas.clientWidth, canvas.clientHeight);

  function actualizar(dt) {
    tiempo += dt;
    if (!reducido) {
      const respiracion = Math.sin(tiempo * 0.95) * 0.0045;
      camara.position.y = baseY + respiracion;
    } else {
      camara.position.y = baseY;
    }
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, nuevos.maxPixelRatio));
    renderer.shadowMap.enabled = nuevos.sombras;
    calida.castShadow = nuevos.sombras;
    if (calida.shadow.mapSize.x !== nuevos.mapaSombras) {
      calida.shadow.mapSize.set(nuevos.mapaSombras, nuevos.mapaSombras);
      if (calida.shadow.map) {
        calida.shadow.map.dispose();
        calida.shadow.map = null;
      }
    }
    renderer.shadowMap.needsUpdate = true;
    redimensionar(canvas.clientWidth, canvas.clientHeight);
    return nuevos;
  }

  function render() {
    renderer.render(escena, camara);
  }

  function disponer() {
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
    if (calida.shadow && calida.shadow.map) calida.shadow.map.dispose();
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
    vertical: () => vertical,
    redimensionar,
    actualizar,
    render,
    proyectarAPantalla,
    obtenerPosicionRival: () => posicionRival,
    setCalidad,
    dispose: disponer
  };
}
