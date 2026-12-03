// ETAPA 12G — Corrección de cámara. Sólo capa visual. NO toca motor, IA ni economía.
// Vista "sentado a la mesa, mirando al rival".
//
// - pitch (inclinación hacia abajo) ~25-35° por defecto, NO 50-65°.
// - encuadre automático: bounding box de {cabeza + torso rival + mesa + zona de
//   bazas} + cartas jugadas; ajusta posición, distancia y FOV en área libre
//   (restando altura real de marcador/subtítulos/panel inferior/mano HUD).
// - NO depende de la mano del jugador (vive en el HUD).
// - presets: Equilibrada (default pitch ~30), Cercana al rival (~22 + zoom),
//   Cenital (actual solo si se prefiere).
// - panel de depuración con tecla C o ?debug=1.
// - valores como DATOS en registro de cámaras; default + override por escenario.
// - transición suave 400 ms al cambiar preset; balanceo mínimo + reduced-motion.

export const TRANSICION_CAMARA_MS = 400;
export const CAMARA_PITCH_MIN = 0;
export const CAMARA_PITCH_MAX = 89;
export const PITCH_MIN_OBJETIVO = 25;
export const PITCH_MAX_OBJETIVO = 35;

export const CAMARA_ALTURA_TABLA = 0.78;
export const CAMARA_MARGEN_SEGURO = 12;
export const CAMARA_MARGEN_RIVAL = 0.08; // margen 8% arriba para cabeza/accesorios

// Registro de cámaras como DATOS. `default` + `overrides` por escenario.
export const CAMARAS_3D = Object.freeze({
  // Valores por defecto finales (ver reporte).
  default: Object.freeze({
    pitch: 30,        // grados hacia abajo
    altura: 1.55,     // altura cámara
    distancia: 1.95,  // distancia al punto de mira
    fov: 50,          // FOV
    offsetX: 0,
    offsetY: 0,
    offsetZ: 0
  }),
  overrides: Object.freeze({
    // overrides por escenario (ejemplo; no es obligatorio tocar código)
    cordillera: Object.freeze({ fov: 52 }),
    lusail: Object.freeze({ altura: 1.62, distancia: 2.05 }),
    arco: Object.freeze({ distancia: 2.0 }),
    luna_llena: Object.freeze({ altura: 1.65, distancia: 2.1 }),
    estudio_oscuro: Object.freeze({ fov: 48 }),
    minecraft: Object.freeze({ fov: 52 }),
    setup_momo: Object.freeze({ fov: 52 })
  })
});

export const PRESETS_CAMARA = Object.freeze({
  equilibrada: Object.freeze({
    id: 'equilibrada',
    nombre: 'Equilibrada',
    pitch: 30,
    altura: 1.55,
    distancia: 1.95,
    fov: 50,
    offsetX: 0, offsetY: 0, offsetZ: 0
  }),
  cercana: Object.freeze({
    id: 'cercana',
    nombre: 'Cercana al rival',
    pitch: 22,
    altura: 1.45,
    distancia: 1.55,
    fov: 44,
    offsetX: 0, offsetY: 0.02, offsetZ: 0.05,
    // más zoom en el personaje; el encuadre sigue incluyendo mesa/bazas.
    zoomRival: 1.18
  }),
  cenital: Object.freeze({
    id: 'cenital',
    nombre: 'Cenital',
    pitch: 58,
    altura: 2.55,
    distancia: 1.05,
    fov: 46,
    offsetX: 0, offsetY: 0, offsetZ: 0
  })
});

export const PRESET_DEFECTO = 'equilibrada';

// Caja de encuadre por defecto: cabeza + torso rival + mesa + zona de bazas.
// (cartas jugadas incluidas en zona de bazas).
export const CAJA_ENCUADRE_DEFECTO = Object.freeze({
  min: Object.freeze([-1.25, 0.68, -1.95]),  // incluye orejas/sombrero + rival z
  max: Object.freeze([1.25, 1.78, 0.72])     // mesa frontal + zona bazas
});

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function rad(g) { return (g * Math.PI) / 180; }

function unirCaja(a, b) {
  if (!a) return b; if (!b) return a;
  return {
    min: [Math.min(a.min[0], b.min[0]), Math.min(a.min[1], b.min[1]), Math.min(a.min[2], b.min[2])],
    max: [Math.max(a.max[0], b.max[0]), Math.max(a.max[1], b.max[1]), Math.max(a.max[2], b.max[2])]
  };
}

// Caja de rival (cabeza + torso + accesorios) con altura real del personaje.
export function cajaRival({ x = 0, y = 0, z = -1.62, escala = 1, altura = 1.85, ancho = 0.42, profundidad = 0.42, accesorio = 0.12 } = {}) {
  const h = altura * escala; const w = ancho * escala; const d = profundidad * escala; const acc = accesorio * escala;
  return {
    min: [x - w - acc, y, z - d - acc],
    max: [x + w + acc, y + h + acc, z + d + acc]   // accesorios arriba: sombrero/capucha/orejas no se cortan
  };
}

// Caja de mesa + zona de bazas + cartas jugadas.
export function cajaMesa({ y = CAMARA_ALTURA_TABLA } = {}) {
  return {
    min: [-1.25, y, -0.72],
    max: [1.25, y + 0.10, 0.72]
  };
}

export function cajaBazas({ y = CAMARA_ALTURA_TABLA } = {}) {
  return {
    // ETAPA 12J: grilla 3x2; zona >=60% ancho; cartas planas +3mm.
    min: [-0.80, y, -0.36],
    max: [0.80, y + 0.06, 0.36]
  };
}

// Une todo lo que debe verse.
export function cajaEncuadreTotal(rival, mesa, bazas) {
  let caja = cajaMesa();
  caja = unirCaja(caja, cajaBazas());
  caja = unirCaja(caja, rival || cajaRival());
  caja = unirCaja(caja, mesa || null);
  caja = unirCaja(caja, bazas || null);
  return caja;
}

export function obtenerPresetCamara(preset = PRESET_DEFECTO) {
  const p = PRESETS_CAMARA[preset] || PRESETS_CAMARA[PRESET_DEFECTO];
  return { ...p };
}

export function obtenerCamaraEscenario(escenarioId = 'bodegon', preset = PRESET_DEFECTO) {
  const base = obtenerPresetCamara(preset);
  const ov = (CAMARAS_3D.overrides[escenarioId] || {});
  return { ...CAMARAS_3D.default, ...base, ...ov };
}

export function obtenerCamaraDefecto(escenarioId = 'bodegon') {
  return { ...CAMARAS_3D.default, ...(CAMARAS_3D.overrides[escenarioId] || {}) };
}

// Cálculo puro de encuadre. No requiere THREE.
export function calcularEncuadreCamara({
  ancho = 1,
  alto = 1,
  margenSuperior = 0,
  margenInferior = 0,
  margenX = CAMARA_MARGEN_SEGURO,
  preset = PRESET_DEFECTO,
  escenarioId = 'bodegon',
  caja = null,
  pitch = null,
  altura = null,
  distancia = null,
  fov = null,
  offsetX = null,
  offsetY = null,
  offsetZ = null,
  reducido = false
} = {}) {
  const w = Math.max(1, ancho);
  const h = Math.max(1, alto);
  const sup = Math.max(0, margenSuperior);
  const inf = Math.max(0, margenInferior);
  const mx = Math.max(0, margenX);

  const cam = obtenerCamaraEscenario(escenarioId, preset);

  let pitchFinal = pitch ?? cam.pitch;
  // En móvil vertical, un poco más cenital para caber todo, pero dentro 25-35
  // para presets equilibrada/cercana; cenital explícito puede subir.
  const vertical = h > w;
  if (preset !== 'cenital') pitchFinal = clamp(pitchFinal, PITCH_MIN_OBJETIVO, PITCH_MAX_OBJETIVO);
  pitchFinal = clamp(pitchFinal, CAMARA_PITCH_MIN, CAMARA_PITCH_MAX);

  let alturaFinal = altura ?? cam.altura;
  let distanciaFinal = distancia ?? cam.distancia;
  let fovFinal = fov ?? cam.fov;
  const offsetXFinal = offsetX ?? cam.offsetX ?? 0;
  const offsetYFinal = offsetY ?? cam.offsetY ?? 0;
  const offsetZFinal = offsetZ ?? cam.offsetZ ?? 0;

  const cajaTotal = caja || cajaEncuadreTotal();
  const min = cajaTotal.min; const max = cajaTotal.max;
  const centro = [
    (min[0] + max[0]) / 2 + offsetXFinal,
    (min[1] + max[1]) / 2 + offsetYFinal,
    (min[2] + max[2]) / 2 + offsetZFinal
  ];
  // punto de mira ponderado: rival arriba-centro + mesa abajo-centro.
  // El tercio superior-central rival, tercio inferior-central mesa.
  const lookAtY = clamp((min[1] + max[1]) / 2, CAMARA_ALTURA_TABLA + 0.1, CAMARA_ALTURA_TABLA + 0.65);
  const lookAt = [centro[0], lookAtY + offsetYFinal, (min[2] + max[2]) / 2 + 0.18 + offsetZFinal];

  // Área libre restando HUD reales.
  const margenRivalPx = Math.round(h * CAMARA_MARGEN_RIVAL);
  const areaX = Math.max(40, w - 2 * mx);
  const areaY = Math.max(48, h - sup - inf - 2 * CAMARA_MARGEN_SEGURO - margenRivalPx);
  const areaRatio = areaX / areaY;

  // bounding box -> ajustar distancia y FOV para que entre completo.
  const bw = Math.max(0.1, max[0] - min[0]);
  const bh = Math.max(0.1, max[1] - min[1]);
  const bd = Math.max(0.1, max[2] - min[2]);
  const radio = Math.sqrt(bw * bw + bh * bh + bd * bd) / 2;

  const fovRad = rad(clamp(fovFinal, 20, 100));
  const safeV = Math.max(0.05, areaY / h);
  // distancia para encuadrar verticalmente + no tapar por ancho
  const fitDistV = radio / Math.max(0.05, Math.tan(fovRad / 2) * safeV);
  const fitDistH = radio / Math.max(0.05, Math.tan(fovRad / 2) * safeV * areaRatio);
  const fitDist = Math.max(fitDistV, fitDistH);

  // Combinar preset con auto-fit sin permitir saltar a valores absurdos.
  let distanciaAuto = clamp(fitDist, distanciaFinal * 0.85, distanciaFinal * 1.9);
  // "Cercana al rival": más zoom en el personaje.
  if (preset === 'cercana') distanciaAuto *= 0.92;
  distanciaFinal = distancia ?? clamp(distanciaAuto, 0.9, 3.4);

  // Si el ancho no alcanza, subir un poco el FOV para no cortar accesorios.
  if (vertical) fovFinal = clamp(fovFinal + 4, 20, 72);
  if (areaRatio < 0.75) fovFinal = clamp(fovFinal + 3, 20, 72);

  // Posición cámara: `altura` + distancia + pitch + offset.
  const pitchRad = rad(pitchFinal);
  const baseX = lookAt[0] + offsetXFinal;
  const baseY = alturaFinal + offsetYFinal;
  const baseZ = lookAt[2] + Math.cos(pitchRad) * distanciaFinal + offsetZFinal;
  // Asegurar que `altura` produzca el pitch pedido respecto del punto de mira.
  // Si `altura` no se pasó explícito, derivar baseY del pitch+distancia.
  const baseYDerivada = lookAt[1] + Math.sin(pitchRad) * distanciaFinal + offsetYFinal;
  const baseYFinal = (altura === null || altura === undefined) ? baseYDerivada : baseY;

  return {
    pitch: pitchFinal,
    altura: baseYFinal,
    distancia: distanciaFinal,
    fov: clamp(fovFinal, 20, 100),
    offsetX: offsetXFinal,
    offsetY: offsetYFinal,
    offsetZ: offsetZFinal,
    baseX,
    baseY: baseYFinal,
    baseZ,
    lookAt,
    vertical,
    margenSuperior: sup,
    margenInferior: inf,
    areaSegura: { x: mx, y: sup + CAMARA_MARGEN_SEGURO + margenRivalPx, ancho: areaX, alto: areaY, margenRivalPx },
    caja: cajaTotal,
    preset,
    escenarioId,
    transicionMs: TRANSICION_CAMARA_MS,
    reducido
  };
}

// Compatibilidad con la API 12E `calcularEncuadre`. `margen*` + auto; pitch 30.
export function calcularEncuadre(opciones = {}) {
  const r = calcularEncuadreCamara(opciones);
  return {
    ...r,
    elevacionGrados: r.pitch,  // antes 50-65; ahora ~25-35
    alturaSegura: r.areaSegura.alto,
    zoom: r.distancia,
    margenSuperior: r.margenSuperior,
    margenInferior: r.margenInferior,
    ancho: Math.max(1, opciones.ancho || 1),
    alto: Math.max(1, opciones.alto || 1)
  };
}
