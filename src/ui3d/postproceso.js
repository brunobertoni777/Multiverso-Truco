// Postproceso liviano para 3D (capa visual, sin motor).
// ETAPA 12D: doble imagen + desenfoque + tinte + viñeta usando render targets.
// Sin dependencias externas (no requiere three/examples/jsm). Reutiliza un
// render target + fullscreen quad. Si no hay renderer/WebGL, hace no-op seguro.
// Sin errores en consola ni fugas: `dispose()` libera targets/geo/material/quad.
//
// Principios 11B: sólo visual. No toca motor, IA ni economía. En calidad Baja
// y con prefers-reduced-motion se desactivan doble imagen/blur; en Baja sólo
// balanceo + tinte lo aplica `efectos3d.js`.

export const POST_EFECTOS_VACIO = Object.freeze({
  blurPx: 0,
  dobleVision: false,
  dobleVisionPx: 0,
  tinteCalido: false,
  vinetaSuave: false,
  aclaradoAlMantener: false
});

const VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 resolution;
uniform float blurPx;
uniform float dobleVisionPx;
uniform float tinte;
uniform float vineta;
uniform float tiempo;
varying vec2 vUv;

vec4 muestraBlur(vec2 uv, vec2 px, float r) {
  if (r <= 0.0) return texture2D(tDiffuse, uv);
  vec4 suma = vec4(0.0);
  // 9-tap box blur reutilizando el mismo render target.
  suma += texture2D(tDiffuse, uv + vec2(-1.0, -1.0) * px * r);
  suma += texture2D(tDiffuse, uv + vec2( 0.0, -1.0) * px * r);
  suma += texture2D(tDiffuse, uv + vec2( 1.0, -1.0) * px * r);
  suma += texture2D(tDiffuse, uv + vec2(-1.0,  0.0) * px * r);
  suma += texture2D(tDiffuse, uv);
  suma += texture2D(tDiffuse, uv + vec2( 1.0,  0.0) * px * r);
  suma += texture2D(tDiffuse, uv + vec2(-1.0,  1.0) * px * r);
  suma += texture2D(tDiffuse, uv + vec2( 0.0,  1.0) * px * r);
  suma += texture2D(tDiffuse, uv + vec2( 1.0,  1.0) * px * r);
  return suma / 9.0;
}

void main() {
  vec2 px = 1.0 / resolution;
  vec4 base = muestraBlur(vUv, px, blurPx);
  if (dobleVisionPx > 0.0) {
    vec4 izq = muestraBlur(vUv + vec2(dobleVisionPx * px.x, 0.0), px, blurPx);
    vec4 der = muestraBlur(vUv - vec2(dobleVisionPx * px.x, 0.0), px, blurPx);
    base = mix(base, (izq + der) * 0.5, 0.55);
  }
  vec3 color = base.rgb;
  if (tinte > 0.5) {
    color = color * vec3(1.04, 0.985, 0.88) + vec3(0.018, 0.006, 0.0);
  }
  if (vineta > 0.5) {
    float d = distance(vUv, vec2(0.5));
    color *= smoothstep(1.05, 0.42, d);
  }
  gl_FragColor = vec4(color, base.a);
}
`;

function esCelular() {
  if (typeof navigator === 'undefined' || !navigator) return false;
  const ua = navigator.userAgent || '';
  const touch = (navigator.maxTouchPoints || 0) > 0;
  return /Mobi|Android|iPhone|iPad|iPod|Celular/i.test(ua) || (touch && /Mobile/i.test(ua));
}

export function limitarResolucion(devicePixelRatio, maxPixelRatio = 2, celular = esCelular()) {
  const dpr = Math.max(0.5, devicePixelRatio || 1);
  const max = celular ? Math.min(maxPixelRatio, 1) : maxPixelRatio; // límite en celular
  return Math.min(dpr, max);
}

export function crearPostproceso({ THREE, renderer, calidad = 'alta', reducido = false } = {}) {
  let rt = null;
  let quadScene = null;
  let quadCamara = null;
  let material = null;
  let geometriaQuad = null;
  let dispuesto = false;
  let calidadActual = calidad || 'alta';
  let reducidoActual = Boolean(reducido);
  let aclarado = false;
  let ancho = 1;
  let alto = 1;
  let efectos = { ...POST_EFECTOS_VACIO };
  let tiempo = 0;

  const tieneRenderer = Boolean(renderer && renderer.render && THREE && THREE.WebGLRenderTarget);

  if (tieneRenderer) {
    const tipo = THREE.UnsignedByteType !== undefined ? THREE.UnsignedByteType : undefined;
    rt = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.LinearFilter !== undefined ? THREE.LinearFilter : undefined,
      magFilter: THREE.LinearFilter !== undefined ? THREE.LinearFilter : undefined,
      format: THREE.RGBAFormat !== undefined ? THREE.RGBAFormat : undefined,
      type: tipo,
      depthBuffer: true,
      stencilBuffer: false
    });
    material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: rt.texture },
        resolution: { value: new THREE.Vector2(1, 1) },
        blurPx: { value: 0 },
        dobleVisionPx: { value: 0 },
        tinte: { value: 0 },
        vineta: { value: 0 },
        tiempo: { value: 0 }
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false
    });
    geometriaQuad = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometriaQuad, material);
    quadScene = new THREE.Scene();
    quadScene.add(mesh);
    quadCamara = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    setSize(1, 1);
  }

  function setSize(w, h) {
    ancho = Math.max(1, Math.round(w || 1));
    alto = Math.max(1, Math.round(h || 1));
    if (rt && rt.setSize) rt.setSize(ancho, alto);
    if (material) material.uniforms.resolution.value.set(ancho, alto);
  }

  function baja() { return calidadActual === 'baja'; }
  function reducidoMovimiento() { return reducidoActual; }

  function calcular(entrada = {}) {
    // Siempre se parte de 11B; se adapta a calidad/reduced-motion.
    const nivel = Math.max(0, Math.min(8, Number(entrada.nivel) || 0));
    const base = {
      nivel,
      blurPx: Number(entrada.blurPx) || 0,
      dobleVision: Boolean(entrada.dobleVision),
      dobleVisionPx: Number(entrada.dobleVisionPx) || 0,
      tinteCalido: Boolean(entrada.tinteCalido) || nivel >= 1,
      vinetaSuave: Boolean(entrada.vinetaSuave) || nivel >= 1
    };
    let salida = { ...POST_EFECTOS_VACIO, ...base };
    if (reducidoMovimiento()) {
      // prefers-reduced-motion: sólo tinte.
      return { ...POST_EFECTOS_VACIO, tinteCalido: base.tinteCalido, vinetaSuave: false, nivel };
    }
    if (baja()) {
      // Calidad Baja: sólo balanceo + tinte lo aplica efectos3d; aquí no
      // doble imagen/blur. Se conserva tinte.
      return { ...POST_EFECTOS_VACIO, tinteCalido: base.tinteCalido, vinetaSuave: false, nivel };
    }
    if (aclarado || entrada.aclaradoAlMantener) {
      // aclarado al mantener: se limpia blur/doble imagen temporalmente.
      return { ...salida, blurPx: 0, dobleVision: false, dobleVisionPx: 0, aclaradoAlMantener: true };
    }
    return salida;
  }

  function setEfectos(entrada = {}) {
    efectos = calcular(entrada);
    return efectos;
  }

  function setAclarado(v) { aclarado = Boolean(v); return aclarado; }
  function setCalidad(c) { calidadActual = c || calidadActual; return calidadActual; }
  function setReducido(v) { reducidoActual = Boolean(v); }
  function getEfectos() { return { ...efectos }; }

  function render(scene, camara, entrada = {}) {
    if (dispuesto) return;
    const e = entrada && Object.keys(entrada).length ? calcular({ ...efectos, ...entrada }) : efectos;
    const necesita = !baja() && !reducidoMovimiento() && !aclarado &&
      (e.blurPx > 0 || e.dobleVision || e.dobleVisionPx > 0);
    const aplicaTinte = !reducidoMovimiento() ? e.tinteCalido : e.tinteCalido;
    const aplicaVineta = !reducidoMovimiento() && e.vinetaSuave && !baja();

    if (!tieneRenderer || !rt || !material || (!necesita && !aplicaTinte && !aplicaVineta)) {
      // Sin postproceso: render directo. En reduced-motion/baja sólo tinte lo
      // aplica el `tinte` en `efectos3d`, pero aquí sin quad no hay nada.
      renderer.render(scene, camara);
      return;
    }

    // Si sólo tinte/vineta, igual usamos el quad.
    const tam = renderer.getSize(new THREE.Vector2());
    setSize(tam.x, tam.y);

    const prevTarget = renderer.getRenderTarget ? renderer.getRenderTarget() : null;
    const prevAutoClear = renderer.autoClear;
    renderer.setRenderTarget(rt);
    renderer.autoClear = true;
    renderer.render(scene, camara);

    renderer.setRenderTarget(prevTarget || null);
    renderer.autoClear = prevAutoClear !== undefined ? prevAutoClear : true;
    // render a pantalla
    if (renderer.clear) renderer.clear();

    material.uniforms.tDiffuse.value = rt.texture;
    material.uniforms.blurPx.value = necesita ? (e.blurPx || 0) : 0;
    material.uniforms.dobleVisionPx.value = (necesita && e.dobleVision) ? (e.dobleVisionPx || 0) : 0;
    material.uniforms.tinte.value = aplicaTinte ? 1 : 0;
    material.uniforms.vineta.value = aplicaVineta ? 1 : 0;
    material.uniforms.tiempo.value = tiempo;
    renderer.render(quadScene, quadCamara);
  }

  function actualizar(dt) { tiempo += Math.max(0, dt || 0); }

  function dispose() {
    if (dispuesto) return;
    dispuesto = true;
    try { if (rt && rt.dispose) rt.dispose(); } catch (_) {}
    try { if (material && material.dispose) material.dispose(); } catch (_) {}
    try { if (geometriaQuad && geometriaQuad.dispose) geometriaQuad.dispose(); } catch (_) {}
    if (quadScene && quadScene.children) quadScene.children.length = 0;
    rt = null; material = null; geometriaQuad = null; quadScene = null; quadCamara = null;
  }

  return {
    render,
    setSize,
    setEfectos,
    setAclarado,
    setCalidad,
    setReducido,
    getEfectos,
    actualizar,
    dispose,
    calcularEfectos: calcular,
    get activo() { return tieneRenderer; },
    get dispuesto() { return dispuesto; },
    get ancho() { return ancho; },
    get alto() { return alto; }
  };
}

export { esCelular };
